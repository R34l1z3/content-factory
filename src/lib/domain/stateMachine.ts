import type { DraftStatus } from "./types";

export function canSchedule(status: DraftStatus): boolean {
  return status === "Approved";
}

export function assertCanPublish(status: DraftStatus): void {
  if (status !== "Approved" && status !== "Scheduled") {
    throw new Error("Draft must be approved before publishing");
  }
}

export function nextStatusAfterApproval(status: DraftStatus): DraftStatus {
  if (status !== "NeedsReview") {
    throw new Error("Only drafts needing review can be approved");
  }

  return "Approved";
}

export function nextStatusAfterRejection(status: DraftStatus): DraftStatus {
  if (status !== "NeedsReview" && status !== "Approved") {
    throw new Error("Only reviewable drafts can be rejected");
  }

  return "Rejected";
}
