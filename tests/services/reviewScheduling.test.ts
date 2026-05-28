import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";
import { fakePublishingConnector } from "@/lib/providers/fakePublishing";
import type { PublishRequest, PublishingConnector } from "@/lib/providers/publishing";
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

  async function approveDraft() {
    const { draft, repository } = await createDraft();
    const review = new ReviewService(repository);
    await review.approve({ draftId: draft.id, note: "Ready to post" });
    return { draft, repository };
  }

  function futureScheduledAt() {
    return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  }

  it("blocks scheduling before approval", async () => {
    const { draft, repository } = await createDraft();
    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    await expect(
      scheduling.schedule({
        draftId: draft.id,
        platforms: ["Instagram"],
        scheduledAt: futureScheduledAt()
      })
    ).rejects.toThrow("Only approved drafts can be scheduled");

    await expect(prisma.scheduledPost.count()).resolves.toBe(0);
    await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
      status: "NeedsReview"
    });
  });

  it("blocks scheduling in the past", async () => {
    const { draft, repository } = await approveDraft();
    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    await expect(
      scheduling.schedule({
        draftId: draft.id,
        platforms: ["Instagram"],
        scheduledAt: "2000-01-01T10:00:00.000Z"
      })
    ).rejects.toThrow("Scheduled date must be in the future");

    await expect(prisma.scheduledPost.count({ where: { draftId: draft.id } })).resolves.toBe(0);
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
      scheduledAt: futureScheduledAt()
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

  it("records a failed attempt and recovers when a requested platform is missing a caption", async () => {
    const { draft, repository } = await approveDraft();
    const captions = JSON.parse(draft.captionsJson).filter(
      (caption: { platform: string }) => caption.platform !== "YouTube"
    );
    await repository.updateDraftMetadata(draft.id, captions);

    const publish = vi.fn((request: PublishRequest) => fakePublishingConnector.publish(request));
    const connector: PublishingConnector = { publish };
    const scheduling = new SchedulingService(repository, connector);

    const attempts = await scheduling.publishNow(draft.id, ["YouTube"]);

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      platform: "YouTube",
      status: "Failed",
      externalPostId: "",
      errorMessage: "Missing caption for YouTube"
    });
    await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
      status: "NeedsAttention"
    });
    await expect(prisma.publishAttempt.count({ where: { draftId: draft.id, status: "Failed" } })).resolves.toBe(1);
    expect(publish).not.toHaveBeenCalled();
  });

  it("records a failed attempt and recovers when a connector throws", async () => {
    const { draft, repository } = await approveDraft();
    const scheduling = new SchedulingService(repository, {
      async publish() {
        throw new Error("Connector timed out");
      }
    });

    const attempts = await scheduling.publishNow(draft.id, ["Instagram"]);

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      platform: "Instagram",
      status: "Failed",
      externalPostId: "",
      errorMessage: "Connector timed out"
    });
    await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
      status: "NeedsAttention"
    });
  });

  it("marks the draft NeedsAttention when connector results are mixed", async () => {
    const { draft, repository } = await approveDraft();
    const scheduling = new SchedulingService(repository, {
      async publish(request) {
        if (request.platform === "TikTok") {
          return {
            platform: request.platform,
            status: "Failed",
            externalPostId: "",
            errorMessage: "Rejected by platform"
          };
        }

        return fakePublishingConnector.publish(request);
      }
    });

    const attempts = await scheduling.publishNow(draft.id, ["Instagram", "TikTok"]);

    expect(attempts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ platform: "Instagram", status: "Published" }),
        expect.objectContaining({ platform: "TikTok", status: "Failed", errorMessage: "Rejected by platform" })
      ])
    );
    await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
      status: "NeedsAttention"
    });
  });

  it("marks scheduled posts as Published after a successful publish", async () => {
    const { draft, repository } = await approveDraft();
    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    await scheduling.schedule({
      draftId: draft.id,
      platforms: ["Instagram"],
      scheduledAt: futureScheduledAt()
    });

    await scheduling.publishNow(draft.id, ["Instagram"]);

    await expect(prisma.scheduledPost.findFirstOrThrow({ where: { draftId: draft.id } })).resolves.toMatchObject({
      status: "Published"
    });
  });

  it("publishes only the platforms selected on the scheduled post", async () => {
    const { draft, repository } = await approveDraft();
    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    await scheduling.schedule({
      draftId: draft.id,
      platforms: ["Instagram"],
      scheduledAt: futureScheduledAt()
    });

    const attempts = await scheduling.publishScheduledNow(draft.id);

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ platform: "Instagram", status: "Published" });
    await expect(prisma.publishAttempt.count({ where: { draftId: draft.id, platform: "TikTok" } })).resolves.toBe(0);
    await expect(prisma.publishAttempt.count({ where: { draftId: draft.id, platform: "YouTube" } })).resolves.toBe(0);
  });

  it("prevents duplicate concurrent publish attempts", async () => {
    const { draft, repository } = await approveDraft();
    let releasePublish!: () => void;
    const releasePublishPromise = new Promise<void>((resolve) => {
      releasePublish = resolve;
    });
    const connector: PublishingConnector = {
      async publish(request) {
        await releasePublishPromise;
        return fakePublishingConnector.publish(request);
      }
    };
    const scheduling = new SchedulingService(repository, connector);

    await scheduling.schedule({
      draftId: draft.id,
      platforms: ["Instagram"],
      scheduledAt: futureScheduledAt()
    });

    const firstPublish = scheduling.publishNow(draft.id, ["Instagram"]);
    const secondPublish = scheduling.publishNow(draft.id, ["Instagram"]);
    releasePublish();

    const results = await Promise.allSettled([firstPublish, secondPublish]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    await expect(prisma.publishAttempt.count({ where: { draftId: draft.id, platform: "Instagram" } })).resolves.toBe(1);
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
