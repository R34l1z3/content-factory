import { z } from "zod";
import { platforms } from "./types";

const requiredText = z.string().trim().min(2);
const datetimeLocalPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const isoUtcPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{3})Z$/;

function isValidDatetimeLocal(value: string) {
  const match = datetimeLocalPattern.exec(value);
  if (!match) {
    return false;
  }

  const [, year, month, day, hour, minute] = match.map(Number);
  const date = new Date(year, month - 1, day, hour, minute);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute
  );
}

function isValidIsoUtc(value: string) {
  const match = isoUtcPattern.exec(value);
  if (!match) {
    return false;
  }

  const [, year, month, day, hour, minute, second, millisecond] = match.map(Number);
  const date = new Date(value);

  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second &&
    date.getUTCMilliseconds() === millisecond
  );
}

function isValidScheduleDate(value: string) {
  return isValidDatetimeLocal(value) || isValidIsoUtc(value);
}

const parseableDateString = z
  .string()
  .trim()
  .min(1)
  .refine(isValidScheduleDate, {
    message: "Invalid date"
  });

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
  scheduledAt: parseableDateString
});

export type BusinessProfileInput = z.infer<typeof businessProfileInputSchema>;
export type GenerateDraftInput = z.infer<typeof generateDraftInputSchema>;
export type ReviewInput = z.infer<typeof reviewInputSchema>;
export type ScheduleInput = z.infer<typeof scheduleInputSchema>;
