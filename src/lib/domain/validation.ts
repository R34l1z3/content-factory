import { z } from "zod";
import { platforms } from "./types";

const requiredText = z.string().trim().min(2);

export const businessProfileInputSchema = z.object({
  name: requiredText,
  description: requiredText,
  industry: requiredText,
  targetAudience: requiredText,
  geography: requiredText,
  language: requiredText,
  products: requiredText,
  toneOfVoice: requiredText,
  visualStyle: requiredText,
  callToAction: requiredText,
  restrictedTopics: z.string().trim().min(1)
});

export const generateDraftInputSchema = z.object({
  businessProfileId: requiredText,
  contentFormatId: requiredText
});

export const reviewInputSchema = z.object({
  draftId: requiredText,
  note: z.string().trim().default("")
});

export const scheduleInputSchema = z.object({
  draftId: requiredText,
  platforms: z.array(z.enum(platforms)).min(1),
  scheduledAt: z.string().trim().min(1)
});

export type BusinessProfileInput = z.infer<typeof businessProfileInputSchema>;
export type GenerateDraftInput = z.infer<typeof generateDraftInputSchema>;
export type ReviewInput = z.infer<typeof reviewInputSchema>;
export type ScheduleInput = z.infer<typeof scheduleInputSchema>;
