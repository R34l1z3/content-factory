import { prisma } from "@/lib/db";

export async function seedTestWorkspace() {
  const workspace = await prisma.workspace.create({
    data: { name: "Test Workspace" }
  });

  const profile = await prisma.businessProfile.create({
    data: {
      workspaceId: workspace.id,
      name: "Urban Fit Studio",
      description: "Boutique fitness studio",
      industry: "Fitness",
      targetAudience: "Busy professionals",
      geography: "Moscow",
      language: "English",
      products: "Classes and coaching",
      toneOfVoice: "Direct and helpful",
      visualStyle: "Bright gym footage",
      callToAction: "Book a trial class",
      restrictedTopics: "No medical claims"
    }
  });

  const format = await prisma.contentFormat.create({
    data: {
      workspaceId: workspace.id,
      name: "Educational short",
      description: "Teach one useful idea",
      hookStyle: "Start with a clear problem",
      durationRange: "25-45 seconds",
      ctaStyle: "Save the post",
      platforms: "Instagram,TikTok,YouTube"
    }
  });

  return { workspace, profile, format };
}
