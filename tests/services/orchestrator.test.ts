import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { ContentRepository } from "@/lib/repositories/contentRepository";
import { seedTestWorkspace } from "@/lib/repositories/testFactory";
import { ContentOrchestrator } from "@/lib/services/orchestrator";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";

describe("content orchestrator", () => {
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

  it("creates a generated draft that requires review", async () => {
    const seed = await seedTestWorkspace();
    const orchestrator = new ContentOrchestrator(new ContentRepository(), fakeGenerationProvider);

    const draft = await orchestrator.generateDraft({
      businessProfileId: seed.profile.id,
      contentFormatId: seed.format.id
    });

    expect(draft.status).toBe("NeedsReview");
    expect(draft.idea).toContain(seed.profile.name);
    expect(JSON.parse(draft.captionsJson)).toHaveLength(3);
  });

  it("rejects a business profile and content format from different workspaces", async () => {
    const seed = await seedTestWorkspace();
    const otherWorkspace = await prisma.workspace.create({
      data: { name: "Other Workspace" }
    });
    const otherFormat = await prisma.contentFormat.create({
      data: {
        workspaceId: otherWorkspace.id,
        name: "Launch teaser",
        description: "Announce a new product",
        hookStyle: "Start with a bold claim",
        durationRange: "15-30 seconds",
        ctaStyle: "Join the waitlist",
        platforms: "Instagram,TikTok"
      }
    });
    const orchestrator = new ContentOrchestrator(new ContentRepository(), fakeGenerationProvider);

    await expect(
      orchestrator.generateDraft({
        businessProfileId: seed.profile.id,
        contentFormatId: otherFormat.id
      })
    ).rejects.toThrow("Business profile and content format must belong to the same workspace");
  });
});
