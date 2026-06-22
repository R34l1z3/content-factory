import { describe, expect, it } from "vitest";
import { assertCanPublish, canSchedule, nextStatusAfterApproval } from "@/lib/domain/stateMachine";

describe("content draft state machine", () => {
  it("blocks publishing until a draft is approved or scheduled", () => {
    expect(() => assertCanPublish("NeedsReview")).toThrow("Draft must be approved before publishing");
    expect(() => assertCanPublish("Rejected")).toThrow("Draft must be approved before publishing");
  });

  it("allows approved and scheduled drafts to move toward publishing", () => {
    expect(() => assertCanPublish("Approved")).not.toThrow();
    expect(() => assertCanPublish("Scheduled")).not.toThrow();
  });

  it("only schedules approved drafts", () => {
    expect(canSchedule("NeedsReview")).toBe(false);
    expect(canSchedule("Approved")).toBe(true);
  });

  it("records approval as the Approved status", () => {
    expect(nextStatusAfterApproval("NeedsReview")).toBe("Approved");
    expect(() => nextStatusAfterApproval("Generating")).toThrow("Only drafts needing review can be approved");
  });
});
