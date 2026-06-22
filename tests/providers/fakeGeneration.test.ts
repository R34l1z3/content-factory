import { describe, expect, it } from "vitest";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";

describe("fake generation provider", () => {
  it("generates a complete short-video package", async () => {
    const result = await fakeGenerationProvider.generateDraft({
      businessName: "Urban Fit Studio",
      industry: "Fitness",
      targetAudience: "Busy professionals",
      toneOfVoice: "Direct and helpful",
      visualStyle: "Bright gym footage",
      callToAction: "Book a trial class",
      restrictedTopics: "No medical claims",
      formatName: "Educational short",
      formatDescription: "Teach one useful idea"
    });

    expect(result.idea).toContain("Urban Fit Studio");
    expect(result.script.length).toBeGreaterThan(40);
    expect(result.shotPlan).toHaveLength(4);
    expect(result.videoUrl).toContain("/sample-vertical-video.mp4");
    expect(result.captions.map((caption) => caption.platform)).toEqual(["Instagram", "TikTok", "YouTube"]);
  });
});
