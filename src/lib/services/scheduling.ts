import { assertCanPublish, canSchedule } from "@/lib/domain/stateMachine";
import type { DraftStatus, Platform, PlatformCaption } from "@/lib/domain/types";
import type { ScheduleInput } from "@/lib/domain/validation";
import type { PublishingConnector } from "@/lib/providers/publishing";
import { ContentRepository } from "@/lib/repositories/contentRepository";

export class SchedulingService {
  constructor(
    private readonly repository: ContentRepository,
    private readonly publishingConnector: PublishingConnector
  ) {}

  async schedule(input: ScheduleInput) {
    const draft = await this.repository.getDraft(input.draftId);

    if (!canSchedule(draft.status as DraftStatus)) {
      throw new Error("Only approved drafts can be scheduled");
    }

    const scheduled = await this.repository.createScheduledPost({
      workspaceId: draft.workspaceId,
      draftId: draft.id,
      platforms: input.platforms,
      scheduledAt: new Date(input.scheduledAt)
    });

    await this.repository.updateDraftStatus(draft.id, "Scheduled");
    return scheduled;
  }

  async publishNow(draftId: string, platforms: Platform[]) {
    const draft = await this.repository.getDraft(draftId);
    assertCanPublish(draft.status as DraftStatus);

    const requestedPlatforms = [...platforms];
    const captions = JSON.parse(draft.captionsJson) as PlatformCaption[];
    const captionsByPlatform = new Map(captions.map((caption) => [caption.platform, caption]));
    const missingCaptions = requestedPlatforms.filter((platform) => !captionsByPlatform.has(platform));

    if (missingCaptions.length > 0) {
      const attempts = await Promise.all(
        missingCaptions.map((platform) =>
          this.repository.createPublishAttempt({
            draftId: draft.id,
            platform,
            status: "Failed",
            externalPostId: "",
            errorMessage: `Missing caption for ${platform}`
          })
        )
      );

      await this.repository.updateDraftStatus(draft.id, "NeedsAttention");
      await this.repository.updateScheduledPostsForDraft(draft.id, "NeedsAttention");
      return attempts;
    }

    await this.repository.updateDraftStatus(draft.id, "Publishing");

    const attempts = await Promise.all(
      requestedPlatforms.map(async (platform) => {
        const caption = captionsByPlatform.get(platform)!;
        try {
          const result = await this.publishingConnector.publish({
            draftId: draft.id,
            platform,
            videoUrl: draft.videoUrl,
            title: caption.title,
            description: caption.description,
            hashtags: caption.hashtags
          });

          return this.repository.createPublishAttempt({
            draftId: draft.id,
            platform,
            status: result.status,
            externalPostId: result.externalPostId,
            errorMessage: result.errorMessage
          });
        } catch (error) {
          return this.repository.createPublishAttempt({
            draftId: draft.id,
            platform,
            status: "Failed",
            externalPostId: "",
            errorMessage: getErrorMessage(error)
          });
        }
      })
    );

    const finalStatus = attempts.every((attempt) => attempt.status === "Published") ? "Published" : "NeedsAttention";
    await this.repository.updateDraftStatus(draft.id, finalStatus);
    await this.repository.updateScheduledPostsForDraft(draft.id, finalStatus);
    return attempts;
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
