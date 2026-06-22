export const platforms = ["Instagram", "TikTok", "YouTube"] as const;
export type Platform = (typeof platforms)[number];

export const draftStatuses = [
  "Idea",
  "Generating",
  "NeedsReview",
  "Approved",
  "Scheduled",
  "Publishing",
  "Published",
  "Rejected",
  "Failed",
  "NeedsAttention"
] as const;
export type DraftStatus = (typeof draftStatuses)[number];

export const reviewDecisions = ["Approved", "Rejected"] as const;
export type ReviewDecision = (typeof reviewDecisions)[number];

export const publishAttemptStatuses = ["Published", "Failed", "NeedsAttention"] as const;
export type PublishAttemptStatus = (typeof publishAttemptStatuses)[number];

export type PlatformCaption = {
  platform: Platform;
  title: string;
  description: string;
  hashtags: string[];
  callToAction: string;
};

export type GeneratedDraftPayload = {
  idea: string;
  script: string;
  shotPlan: string[];
  visualPrompt: string;
  voiceoverText: string;
  subtitleText: string;
  videoUrl: string;
  thumbnailUrl: string;
  captions: PlatformCaption[];
};
