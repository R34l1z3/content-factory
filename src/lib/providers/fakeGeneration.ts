import type { GenerationProvider } from "./generation";

export const fakeGenerationProvider: GenerationProvider = {
  async generateDraft(request) {
    const idea = `${request.businessName}: ${request.formatName} for ${request.targetAudience}`;
    const hook = `Most ${request.targetAudience} miss one simple ${request.industry.toLowerCase()} habit.`;

    return {
      idea,
      script: [
        hook,
        `Show the problem in one quick scene, then demonstrate the fix using ${request.visualStyle}.`,
        `Keep the tone ${request.toneOfVoice.toLowerCase()} and avoid: ${request.restrictedTopics}.`,
        `Close with: ${request.callToAction}.`
      ].join(" "),
      shotPlan: [
        "0-3s: bold hook text over vertical motion footage",
        "3-12s: show the common mistake",
        "12-28s: show the better approach step by step",
        "28-35s: end card with CTA"
      ],
      visualPrompt: `${request.visualStyle}, vertical 9:16 short-form video, modern social captions, business: ${request.businessName}`,
      voiceoverText: `${hook} Here is the faster way to fix it. Watch the movement, repeat the pattern, and start small today.`,
      subtitleText: `${hook}\nHere is the faster way to fix it.\nStart small today.`,
      videoUrl: "/sample-vertical-video.mp4",
      thumbnailUrl: "/sample-thumbnail.jpg",
      captions: [
        {
          platform: "Instagram",
          title: idea,
          description: `${hook} Save this for your next session.`,
          hashtags: ["#reels", "#smallbusiness", "#fitness"],
          callToAction: request.callToAction
        },
        {
          platform: "TikTok",
          title: idea,
          description: `${hook} Try this today.`,
          hashtags: ["#tiktoktips", "#learnontiktok", "#fitness"],
          callToAction: request.callToAction
        },
        {
          platform: "YouTube",
          title: `${request.businessName} | ${request.formatName}`,
          description: `${hook} ${request.callToAction}.`,
          hashtags: ["#Shorts", "#FitnessTips", "#Business"],
          callToAction: request.callToAction
        }
      ]
    };
  }
};
