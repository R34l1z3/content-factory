import { nextStatusAfterApproval, nextStatusAfterRejection } from "@/lib/domain/stateMachine";
import type { DraftStatus } from "@/lib/domain/types";
import type { ReviewInput } from "@/lib/domain/validation";
import { ContentRepository } from "@/lib/repositories/contentRepository";

export class ReviewService {
  constructor(private readonly repository: ContentRepository) {}

  async approve(input: ReviewInput) {
    const draft = await this.repository.getDraft(input.draftId);
    const status = nextStatusAfterApproval(draft.status as DraftStatus);

    await this.repository.createReviewDecision({ draftId: draft.id, decision: "Approved", note: input.note });
    return this.repository.updateDraftStatus(draft.id, status);
  }

  async reject(input: ReviewInput) {
    const draft = await this.repository.getDraft(input.draftId);
    const status = nextStatusAfterRejection(draft.status as DraftStatus);

    await this.repository.createReviewDecision({ draftId: draft.id, decision: "Rejected", note: input.note });
    return this.repository.updateDraftStatus(draft.id, status);
  }
}
