import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const workspaceData = {
  id: "demo-workspace",
  name: "Demo Workspace"
};

const contentFormats = [
  {
    id: "format-educational-short",
    workspaceId: workspaceData.id,
    name: "Educational short",
    description: "Teach one useful idea in a concise vertical video.",
    hookStyle: "Start with a clear practical problem.",
    durationRange: "25-45 seconds",
    ctaStyle: "Invite the viewer to save the post.",
    platforms: "Instagram,TikTok,YouTube"
  },
  {
    id: "format-promotional-short",
    workspaceId: workspaceData.id,
    name: "Promotional short",
    description: "Present one offer without sounding like a hard sell.",
    hookStyle: "Lead with a result or transformation.",
    durationRange: "20-40 seconds",
    ctaStyle: "Invite the viewer to book or message.",
    platforms: "Instagram,TikTok,YouTube"
  },
  {
    id: "format-faq-objection",
    workspaceId: workspaceData.id,
    name: "FAQ objection handling",
    description: "Answer one common buying objection.",
    hookStyle: "Quote the objection directly.",
    durationRange: "20-35 seconds",
    ctaStyle: "Invite the viewer to ask a follow-up question.",
    platforms: "Instagram,TikTok,YouTube"
  }
];

const businessProfileData = {
  id: "demo-profile",
  workspaceId: workspaceData.id,
  name: "Urban Fit Studio",
  description: "Boutique fitness studio for busy professionals.",
  industry: "Fitness",
  targetAudience: "Professionals aged 25-40 who want efficient training.",
  geography: "Local city audience",
  language: "English",
  products: "Personal training, group classes, nutrition check-ins",
  toneOfVoice: "Direct, encouraging, expert",
  visualStyle: "Clean gym footage, energetic pacing, bold captions",
  callToAction: "Book a trial class",
  restrictedTopics: "No medical claims, no body shaming"
};

async function main() {
  await prisma.workspace.upsert({
    where: { id: workspaceData.id },
    update: { name: workspaceData.name },
    create: workspaceData
  });

  for (const format of contentFormats) {
    await prisma.contentFormat.upsert({
      where: { id: format.id },
      update: format,
      create: format
    });
  }

  await prisma.businessProfile.upsert({
    where: { id: businessProfileData.id },
    update: businessProfileData,
    create: businessProfileData
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
