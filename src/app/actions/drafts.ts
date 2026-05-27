"use server";

import { revalidatePath } from "next/cache";
import { generateDraftInputSchema, reviewInputSchema, scheduleInputSchema } from "@/lib/domain/validation";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";
import { fakePublishingConnector } from "@/lib/providers/fakePublishing";
import { ContentRepository } from "@/lib/repositories/contentRepository";
import { ContentOrchestrator } from "@/lib/services/orchestrator";
import { ReviewService } from "@/lib/services/review";
import { SchedulingService } from "@/lib/services/scheduling";

function services() {
  const repository = new ContentRepository();
  return {
    orchestrator: new ContentOrchestrator(repository, fakeGenerationProvider),
    review: new ReviewService(repository),
    scheduling: new SchedulingService(repository, fakePublishingConnector)
  };
}

export async function generateDraftAction(formData: FormData) {
  const input = generateDraftInputSchema.parse(Object.fromEntries(formData.entries()));
  await services().orchestrator.generateDraft(input);
  revalidatePath("/drafts");
  revalidatePath("/");
}

export async function approveDraftAction(formData: FormData) {
  const input = reviewInputSchema.parse({
    draftId: formData.get("draftId"),
    note: formData.get("note") || ""
  });
  await services().review.approve(input);
  revalidatePath("/drafts");
  revalidatePath("/schedule");
}

export async function rejectDraftAction(formData: FormData) {
  const input = reviewInputSchema.parse({
    draftId: formData.get("draftId"),
    note: formData.get("note") || ""
  });
  await services().review.reject(input);
  revalidatePath("/drafts");
}

export async function scheduleDraftAction(formData: FormData) {
  const input = scheduleInputSchema.parse({
    draftId: formData.get("draftId"),
    platforms: formData.getAll("platforms"),
    scheduledAt: formData.get("scheduledAt")
  });
  await services().scheduling.schedule(input);
  revalidatePath("/drafts");
  revalidatePath("/schedule");
}

export async function publishDraftAction(formData: FormData) {
  const input = reviewInputSchema.parse({
    draftId: formData.get("draftId"),
    note: ""
  });
  await services().scheduling.publishNow(input.draftId, ["Instagram", "TikTok", "YouTube"]);
  revalidatePath("/drafts");
  revalidatePath("/schedule");
}
