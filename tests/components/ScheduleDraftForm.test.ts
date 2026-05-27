import { describe, expect, it } from "vitest";
import { toScheduledAtIso } from "@/components/ScheduleDraftForm";

describe("ScheduleDraftForm", () => {
  it("converts datetime-local values to UTC ISO before submit", () => {
    expect(toScheduledAtIso("2026-06-01T10:30")).toBe(new Date("2026-06-01T10:30").toISOString());
  });
});
