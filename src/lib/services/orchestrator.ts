import type { GenerateDraftInput } from "@/lib/domain/validation";
import type { GenerationProvider } from "@/lib/providers/generation";
import { ContentRepository } from "@/lib/repositories/contentRepository";

export class ContentOrchestrator {
  constructor(
    private readonly repository: ContentRepository,
    private readonly generationProvider: GenerationProvider
  ) {}

  async generateDraft(input: GenerateDraftInput) {
    const [profile, format] = await Promise.all([
      this.repository.getBusinessProfile(input.businessProfileId),
      this.repository.getContentFormat(input.contentFormatId)
    ]);

    if (profile.workspaceId !== format.workspaceId) {
      throw new Error("Business profile and content format must belong to the same workspace");
    }

    const payload = await this.generationProvider.generateDraft({
      businessName: profile.name,
      industry: profile.industry,
      targetAudience: profile.targetAudience,
      toneOfVoice: profile.toneOfVoice,
      visualStyle: profile.visualStyle,
      callToAction: profile.callToAction,
      restrictedTopics: profile.restrictedTopics,
      formatName: format.name,
      formatDescription: format.description
    });

    return this.repository.createDraft({
      workspaceId: profile.workspaceId,
      businessProfileId: profile.id,
      contentFormatId: format.id,
      payload
    });
  }
}
