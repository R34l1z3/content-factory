import type { PublishingConnector } from "./publishing";

export const fakePublishingConnector: PublishingConnector = {
  async publish(request) {
    return {
      platform: request.platform,
      status: "Published",
      externalPostId: `fake-${request.platform.toLowerCase()}-${request.draftId}`,
      errorMessage: ""
    };
  }
};
