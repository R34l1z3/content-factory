import type { GeneratedDraftPayload } from "@/lib/domain/types";

export type GenerateDraftRequest = {
  businessName: string;
  industry: string;
  targetAudience: string;
  toneOfVoice: string;
  visualStyle: string;
  callToAction: string;
  restrictedTopics: string;
  formatName: string;
  formatDescription: string;
};

export type GenerationProvider = {
  generateDraft(request: GenerateDraftRequest): Promise<GeneratedDraftPayload>;
};
