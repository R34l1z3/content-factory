import { describe, expect, it } from "vitest";
import { businessProfileInputSchema, scheduleInputSchema } from "@/lib/domain/validation";

describe("input validation", () => {
  it("requires the business profile fields used by the agent", () => {
    const result = businessProfileInputSchema.safeParse({ name: "Only a name" });
    expect(result.success).toBe(false);
  });

  it("accepts a complete business profile", () => {
    const result = businessProfileInputSchema.safeParse({
      name: "Urban Fit Studio",
      description: "Boutique fitness studio",
      industry: "Fitness",
      targetAudience: "Busy professionals",
      geography: "Moscow",
      language: "English",
      products: "Classes and coaching",
      toneOfVoice: "Direct and helpful",
      visualStyle: "Bright, kinetic, clean",
      callToAction: "Book a trial class",
      restrictedTopics: "No medical claims"
    });

    expect(result.success).toBe(true);
  });

  it("requires at least one target platform for scheduling", () => {
    const result = scheduleInputSchema.safeParse({
      draftId: "draft-1",
      platforms: [],
      scheduledAt: new Date().toISOString()
    });

    expect(result.success).toBe(false);
  });

  it("accepts schedule input with an ISO date", () => {
    const result = scheduleInputSchema.safeParse({
      draftId: "draft-1",
      platforms: ["Instagram"],
      scheduledAt: "2026-05-24T18:30:00.000Z"
    });

    expect(result.success).toBe(true);
  });

  it("accepts schedule input with a datetime-local date", () => {
    const result = scheduleInputSchema.safeParse({
      draftId: "draft-1",
      platforms: ["TikTok"],
      scheduledAt: "2026-05-24T18:30"
    });

    expect(result.success).toBe(true);
  });

  it.each(["2026-02-31T18:30", "2026-02-31", "1"])(
    "rejects schedule input with invalid or unsupported date value %s",
    (scheduledAt) => {
      const result = scheduleInputSchema.safeParse({
        draftId: "draft-1",
        platforms: ["YouTube"],
        scheduledAt
      });

      expect(result.success).toBe(false);
    }
  );

  it("rejects schedule input with an invalid date string", () => {
    const result = scheduleInputSchema.safeParse({
      draftId: "draft-1",
      platforms: ["YouTube"],
      scheduledAt: "not-a-date"
    });

    expect(result.success).toBe(false);
  });

  it("rejects schedule input with an unsupported platform", () => {
    const result = scheduleInputSchema.safeParse({
      draftId: "draft-1",
      platforms: ["LinkedIn"],
      scheduledAt: "2026-05-24T18:30:00.000Z"
    });

    expect(result.success).toBe(false);
  });

  it("accepts repeated schedule platforms for the MVP", () => {
    const result = scheduleInputSchema.safeParse({
      draftId: "draft-1",
      platforms: ["Instagram", "Instagram"],
      scheduledAt: "2026-05-24T18:30:00.000Z"
    });

    expect(result.success).toBe(true);
  });
});
