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
});
