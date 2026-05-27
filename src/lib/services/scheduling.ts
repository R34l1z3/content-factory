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

    await this.repository.updateDraftStatus(draft.id, "Publishing");
    const captions = JSON.parse(draft.captionsJson) as PlatformCaption[];

    const attempts = await Promise.all(
      platforms.map(async (platform) => {
        const caption = captions.find((item) => item.platform === platform);
        if (!caption) throw new Error(`Missing caption for ${platform}`);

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
      })
    );

    const finalStatus = attempts.every((attempt) => attempt.status === "Published") ? "Published" : "NeedsAttention";
    await this.repository.updateDraftStatus(draft.id, finalStatus);
    return attempts;
  }
}
