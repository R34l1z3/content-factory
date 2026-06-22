import { prisma } from "@/lib/db";
import type {
  DraftStatus,
  GeneratedDraftPayload,
  Platform,
  PlatformCaption,
  PublishAttemptStatus,
  ReviewDecision
} from "@/lib/domain/types";

export class ContentRepository {
  getBusinessProfile(id: string) {
    return prisma.businessProfile.findUniqueOrThrow({ where: { id } });
  }

  getContentFormat(id: string) {
    return prisma.contentFormat.findUniqueOrThrow({ where: { id } });
  }

  listBusinessProfiles() {
    return prisma.businessProfile.findMany({ orderBy: { updatedAt: "desc" } });
  }

  listContentFormats() {
    return prisma.contentFormat.findMany({ orderBy: { name: "asc" } });
  }

  listDrafts() {
    return prisma.contentDraft.findMany({
      include: { businessProfile: true, contentFormat: true, scheduledPosts: true, publishAttempts: true },
      orderBy: { updatedAt: "desc" }
    });
  }

  createDraft(input: {
    workspaceId: string;
    businessProfileId: string;
    contentFormatId: string;
    payload: GeneratedDraftPayload;
  }) {
    return prisma.contentDraft.create({
      data: {
        workspaceId: input.workspaceId,
        businessProfileId: input.businessProfileId,
        contentFormatId: input.contentFormatId,
        status: "NeedsReview",
        idea: input.payload.idea,
        script: input.payload.script,
        shotPlanJson: JSON.stringify(input.payload.shotPlan),
        visualPrompt: input.payload.visualPrompt,
        voiceoverText: input.payload.voiceoverText,
        subtitleText: input.payload.subtitleText,
        videoUrl: input.payload.videoUrl,
        thumbnailUrl: input.payload.thumbnailUrl,
        captionsJson: JSON.stringify(input.payload.captions)
      }
    });
  }

  getDraft(id: string) {
    return prisma.contentDraft.findUniqueOrThrow({ where: { id } });
  }

  updateDraftStatus(id: string, status: DraftStatus) {
    return prisma.contentDraft.update({ where: { id }, data: { status } });
  }

  transitionDraftStatus(id: string, from: DraftStatus[], to: DraftStatus) {
    return prisma.contentDraft.updateMany({ where: { id, status: { in: from } }, data: { status: to } });
  }

  updateDraftMetadata(id: string, captions: PlatformCaption[]) {
    return prisma.contentDraft.update({ where: { id }, data: { captionsJson: JSON.stringify(captions) } });
  }

  createReviewDecision(input: { draftId: string; decision: ReviewDecision; note: string }) {
    return prisma.reviewDecision.create({ data: input });
  }

  createScheduledPost(input: { workspaceId: string; draftId: string; platforms: Platform[]; scheduledAt: Date }) {
    return prisma.scheduledPost.create({
      data: {
        workspaceId: input.workspaceId,
        draftId: input.draftId,
        platforms: input.platforms.join(","),
        scheduledAt: input.scheduledAt,
        status: "Scheduled"
      }
    });
  }

  getLatestScheduledPostForDraft(draftId: string) {
    return prisma.scheduledPost.findFirstOrThrow({
      where: { draftId },
      orderBy: { createdAt: "desc" }
    });
  }

  updateScheduledPostsForDraft(draftId: string, status: "Published" | "NeedsAttention") {
    return prisma.scheduledPost.updateMany({ where: { draftId }, data: { status } });
  }

  createPublishAttempt(input: {
    draftId: string;
    platform: Platform;
    status: PublishAttemptStatus;
    externalPostId: string;
    errorMessage: string;
  }) {
    return prisma.publishAttempt.create({ data: input });
  }
}
