# AI Content Agent MVP Design

## Summary

Content Factory is a web-based AI agent for creating and publishing short-form vertical videos for businesses. The first version focuses on Instagram Reels, TikTok, and YouTube Shorts. The agent generates video content with AI, prepares platform-specific captions and hashtags, and requires human approval before any post is published.

The MVP is intentionally scoped to the core content loop: configure a business profile, generate short-video drafts, review and approve them, schedule them, and publish them. Team roles, advanced analytics, A/B testing, and autonomous trend research are out of scope for the first version.

## Goals

- Let a user configure the agent for different business types, topics, audiences, languages, and content formats.
- Generate short-form vertical video drafts with AI rather than only generating text.
- Support human review before each publication.
- Prepare platform-specific metadata for Instagram Reels, TikTok, and YouTube Shorts.
- Use provider adapters for AI generation and publishing so external APIs can change without forcing a rewrite of the core product.
- Track generation, review, scheduling, publishing, and failure states clearly in the web UI.

## Non-Goals

- No fully automatic posting without human approval in the MVP.
- No multi-user roles or team approval workflows in the MVP.
- No analytics dashboard or performance-based content optimization in the MVP.
- No autonomous web trend research in the MVP.
- No custom mobile app in the MVP.

## Product Workflow

1. The user creates a business profile in the web admin panel.
2. The user defines or selects content formats for that business.
3. The agent generates content ideas for the selected profile and formats.
4. The user approves an idea or requests a regenerated version.
5. The agent generates a script, shot plan, visual prompt, voiceover plan, subtitles plan, and platform captions.
6. The agent sends the video-generation request to a configured AI video provider.
7. The system stores the generated video, preview thumbnail, captions, subtitles, and metadata.
8. The draft appears in the review queue with status `Needs review`.
9. The user reviews, edits metadata, approves, rejects, or regenerates the draft.
10. After approval, the user schedules the post or posts it immediately.
11. The publishing worker uploads the video and metadata to the selected platforms.
12. The system records the result for each platform: `Published`, `Failed`, or `Needs attention`.

## Core Modules

### Web Admin Panel

The admin panel is the primary product interface. It should include:

- Business profile setup and editing.
- Content format setup and selection.
- Draft queue with generated ideas, scripts, videos, and captions.
- Review controls: approve, reject, regenerate, edit metadata.
- Scheduling calendar or list view.
- Publishing status and error visibility.

The first UI should prioritize utility and clarity over marketing-style presentation.

### Business Profile Module

Each business profile stores the strategic context the agent uses when generating content:

- Business name and description.
- Industry or niche.
- Target audience.
- Geography and language.
- Products or services.
- Brand tone of voice.
- Visual style preferences.
- Main calls to action.
- Restricted topics, phrases, claims, and compliance notes.
- Connected social accounts.

The profile should be reusable across many content drafts.

### Content Strategy Module

The user can select or configure repeatable content formats. Initial formats should include:

- Educational short.
- Promotional short.
- FAQ or objection handling.
- Social proof or testimonial.
- Before-and-after or transformation.
- Trend-inspired remix, without autonomous trend discovery in the MVP.

Each format defines the preferred structure, duration range, hook style, CTA style, and platform suitability.

### Agent Orchestrator

The orchestrator owns the end-to-end state machine for content creation. It should not directly depend on a specific AI provider or social platform API. It coordinates:

- Idea generation.
- Script generation.
- Video plan generation.
- Video generation jobs.
- Voiceover and subtitle generation.
- Caption and hashtag generation.
- Review status.
- Scheduling and publishing jobs.

The orchestrator stores intermediate artifacts so a failed later step does not require restarting the whole pipeline.

### Generation Providers

Generation should use provider interfaces rather than hard-coded vendors:

- `TextProvider` for ideas, scripts, captions, and metadata.
- `VideoProvider` for short vertical video generation.
- `VoiceProvider` for voiceover generation.
- `SubtitleProvider` for subtitle generation or alignment.
- `RenderProvider` if final assembly is separate from the video model.

The initial implementation can use a single provider per interface, but the boundary should allow future replacement. This matters because video-generation APIs and model availability change quickly.

### Review And Approval Module

Every generated post must enter `Needs review` before it can be scheduled or published. The user can:

- Preview the video.
- Edit title, description, captions, hashtags, and CTA.
- Approve the draft.
- Reject the draft.
- Request regeneration of the idea, script, video, or platform metadata.

Publishing actions must be blocked unless the draft is approved.

### Publishing Connectors

The MVP targets:

- Instagram Reels through Meta Instagram content publishing for eligible professional accounts.
- TikTok through the TikTok Content Posting API, subject to platform requirements and audit.
- YouTube Shorts through the YouTube Data API video upload flow.

Each connector should expose a common interface:

- Connect account.
- Validate account readiness.
- Upload media.
- Publish or schedule where supported.
- Return platform-specific status, external post ID, and error messages.

Connectors must keep platform-specific OAuth, media requirements, app review constraints, rate limits, and error handling out of the core orchestrator.

Reference documentation:

- Meta Instagram content publishing: https://developers.facebook.com/docs/instagram-platform/content-publishing/
- TikTok Direct Post API: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
- YouTube videos.insert: https://developers.google.com/youtube/v3/docs/videos/insert

## Data Model

Initial entities:

- `User`: owner of the workspace.
- `Workspace`: logical account for the product.
- `BusinessProfile`: business context and brand rules.
- `SocialAccount`: connected Instagram, TikTok, or YouTube account.
- `ContentFormat`: reusable content structure and constraints.
- `ContentIdea`: generated or manually entered idea.
- `ContentDraft`: current generated post package.
- `MediaAsset`: video, thumbnail, audio, subtitle, or source artifact.
- `ReviewDecision`: approval, rejection, or regeneration request.
- `ScheduledPost`: approved post with target platforms and schedule.
- `PublishAttempt`: upload and publication result per platform.
- `GenerationJob`: long-running AI generation task and status.

Important draft statuses:

- `Idea`
- `Generating`
- `Needs review`
- `Approved`
- `Scheduled`
- `Publishing`
- `Published`
- `Rejected`
- `Failed`
- `Needs attention`

## Background Jobs

Long-running operations should run in a job queue:

- AI video generation.
- Voiceover generation.
- Subtitle generation.
- Final rendering or packaging.
- Platform uploads.
- Scheduled publishing.

Jobs should support retries, timeout handling, status updates, and structured error details. The UI should show enough information for the user to understand whether a draft is waiting, failed, or ready for review.

## Error Handling

The system should handle failures as recoverable states:

- AI provider failure: mark the generation job failed and allow retry or provider change.
- Invalid business profile: ask the user to complete missing required fields.
- Unsafe or restricted content: block the draft and explain what needs review.
- Missing social connection: prevent scheduling for that platform.
- Platform upload failure: keep the post approved, mark the failed platform as `Needs attention`, and allow retry.
- Token expiration: prompt account reconnection without deleting the draft.

No failure should silently publish content or bypass approval.

## Security And Compliance

- Store social OAuth tokens encrypted.
- Keep platform credentials server-side only.
- Require explicit user approval before publishing.
- Keep an audit trail for generation, edits, approval, and publish attempts.
- Record AI provider prompts and outputs for debugging, unless the user later asks for a privacy mode that disables prompt retention.
- Allow profile-level restricted topics and forbidden claims.

## Testing Strategy

The MVP should include focused tests around the highest-risk behavior:

- Unit tests for content state transitions, especially approval gating.
- Unit tests for provider interfaces with mocked AI and platform APIs.
- Integration tests for the generation pipeline using fake providers.
- Integration tests for scheduled publishing with fake platform connectors.
- UI tests for business profile setup, draft review, approval, and scheduling.

The first implementation should use fake generation and fake publishing adapters before live external integrations are enabled. This allows the web workflow to be tested without waiting on platform app review or paid generation providers.

## Suggested Technical Shape

The recommended stack for the first implementation is:

- Next.js or React-based web admin panel.
- Backend API in the same app or a small service boundary.
- Relational database for profiles, drafts, jobs, and publish attempts.
- Object storage for video, audio, subtitles, and thumbnails.
- Background job queue for generation and publishing.
- Provider interfaces for AI and social publishing integrations.

The exact libraries can be chosen during implementation planning after the repository is initialized.

## MVP Acceptance Criteria

- A user can create and edit a business profile.
- A user can define or select at least three content formats.
- The agent can generate an idea, script, video plan, platform captions, and a video draft.
- Drafts cannot be scheduled or published before human approval.
- A user can approve, reject, edit metadata, or regenerate a draft.
- A user can schedule an approved draft for Instagram, TikTok, and YouTube Shorts.
- Publishing connectors can run against fake adapters in development.
- The system records per-platform publish status and errors.
- The UI clearly shows draft status from generation through publishing.

## Future Extensions

- Team roles and multi-step approval.
- Performance analytics by platform and format.
- Autonomous trend discovery.
- A/B testing hooks, captions, and CTAs.
- Multi-language campaign generation.
- Brand asset library.
- Competitor monitoring.
- Content calendar recommendations.
