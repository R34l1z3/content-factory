import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";
import { fakePublishingConnector } from "@/lib/providers/fakePublishing";
import { ContentRepository } from "@/lib/repositories/contentRepository";
import { seedTestWorkspace } from "@/lib/repositories/testFactory";
import { ContentOrchestrator } from "@/lib/services/orchestrator";
import { ReviewService } from "@/lib/services/review";
import { SchedulingService } from "@/lib/services/scheduling";

describe("review and scheduling workflow", () => {
  beforeEach(async () => {
    await prisma.publishAttempt.deleteMany();
    await prisma.scheduledPost.deleteMany();
    await prisma.reviewDecision.deleteMany();
    await prisma.generationJob.deleteMany();
    await prisma.contentDraft.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.contentFormat.deleteMany();
    await prisma.workspace.deleteMany();
  });

  async function createDraft() {
    const seed = await seedTestWorkspace();
    const repository = new ContentRepository();
    const orchestrator = new ContentOrchestrator(repository, fakeGenerationProvider);

    const draft = await orchestrator.generateDraft({
      businessProfileId: seed.profile.id,
      contentFormatId: seed.format.id
    });

    return { draft, repository };
  }

  it("blocks scheduling before approval", async () => {
    const { draft, repository } = await createDraft();
    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    await expect(
      scheduling.schedule({
        draftId: draft.id,
        platforms: ["Instagram"],
        scheduledAt: "2026-06-01T10:00:00.000Z"
      })
    ).rejects.toThrow("Only approved drafts can be scheduled");

    await expect(prisma.scheduledPost.count()).resolves.toBe(0);
    await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
      status: "NeedsReview"
    });
  });

  it("approves, schedules, and fake-publishes a draft", async () => {
    const { draft, repository } = await createDraft();
    const review = new ReviewService(repository);
    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    const approvedDraft = await review.approve({ draftId: draft.id, note: "Ready to post" });
    expect(approvedDraft.status).toBe("Approved");

    const scheduled = await scheduling.schedule({
      draftId: draft.id,
      platforms: ["Instagram", "TikTok"],
      scheduledAt: "2026-06-01T10:00:00.000Z"
    });
    expect(scheduled).toMatchObject({
      draftId: draft.id,
      platforms: "Instagram,TikTok",
      status: "Scheduled"
    });

    const attempts = await scheduling.publishNow(draft.id, ["Instagram", "TikTok"]);
    expect(attempts).toHaveLength(2);
    expect(attempts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          platform: "Instagram",
          status: "Published",
          externalPostId: `fake-instagram-${draft.id}`,
          errorMessage: ""
        }),
        expect.objectContaining({
          platform: "TikTok",
          status: "Published",
          externalPostId: `fake-tiktok-${draft.id}`,
          errorMessage: ""
        })
      ])
    );

    await expect(prisma.reviewDecision.count({ where: { draftId: draft.id, decision: "Approved" } })).resolves.toBe(1);
    await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
      status: "Published"
    });
  });

  it("reject changes NeedsReview draft to Rejected", async () => {
    const { draft, repository } = await createDraft();
    const review = new ReviewService(repository);

    const rejectedDraft = await review.reject({ draftId: draft.id, note: "Needs a sharper CTA" });

    expect(rejectedDraft.status).toBe("Rejected");
    await expect(prisma.reviewDecision.findFirstOrThrow({ where: { draftId: draft.id } })).resolves.toMatchObject({
      decision: "Rejected",
      note: "Needs a sharper CTA"
    });
  });

  it.each([
    ["NeedsReview", false],
    ["Rejected", true]
  ] as const)("publishNow should not publish a %s draft", async (_status, shouldRejectFirst) => {
    const { draft, repository } = await createDraft();
    const review = new ReviewService(repository);
    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    if (shouldRejectFirst) {
      await review.reject({ draftId: draft.id, note: "Not ready" });
    }

    await expect(scheduling.publishNow(draft.id, ["Instagram"])).rejects.toThrow("Draft must be approved before publishing");
    await expect(prisma.publishAttempt.count({ where: { draftId: draft.id } })).resolves.toBe(0);
  });
});
