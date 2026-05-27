import type { Platform } from "@/lib/domain/types";

export type PublishRequest = {
  draftId: string;
  platform: Platform;
  videoUrl: string;
  title: string;
  description: string;
  hashtags: string[];
};

export type PublishResult = {
  platform: Platform;
  status: "Published" | "Failed" | "NeedsAttention";
  externalPostId: string;
  errorMessage: string;
};

export type PublishingConnector = {
  publish(request: PublishRequest): Promise<PublishResult>;
};
