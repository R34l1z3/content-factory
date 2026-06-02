# Real Video Generation Pipeline Design

## Summary

This phase replaces the fake video draft generator with a real faceless short-video pipeline. The system first generates an inexpensive script and shot plan for human review. After approval, a background worker creates or selects visual scenes, generates voiceover, mixes licensed music, renders a vertical MP4 with subtitles, uploads artifacts to S3-compatible storage, and returns the completed draft for a second human approval before scheduling or publication.

The implementation is a vertical working slice: deliver one real end-to-end video first while preserving provider boundaries that support all approved duration and visual-source modes.

## Goals

- Generate real faceless vertical videos for Instagram Reels, TikTok, and YouTube Shorts.
- Support three duration modes: `Short` up to 15 seconds, `Standard` from 20 to 35 seconds, and `Extended` up to 60 seconds.
- Support three visual-source modes: fully AI-generated, business assets only, and hybrid business assets plus generated filler scenes.
- Store default duration and visual-source modes on each content format while allowing per-generation overrides.
- Require human approval after script planning and again after final MP4 rendering.
- Run paid and long-running work in a background worker with persisted progress, retries, and recoverable errors.
- Keep text, image, video, voice, storage, and rendering integrations behind replaceable interfaces.

## Non-Goals

- No AI avatars, lip sync, or voice cloning in this phase.
- No automatic publication without final human approval.
- No AI-generated music. The worker selects from a licensed music library.
- No Redis, BullMQ, or cloud queue in the first implementation.
- No autonomous trend research or analytics optimization.
- No multi-user role workflow.

## User Workflow

1. The user configures a content format with default duration mode, default visual-source mode, and music mood.
2. The user selects a business profile and content format on the generation form.
3. The user may override duration and visual-source mode for the current draft.
4. The system creates a planning job.
5. The text provider generates an idea, script, shot plan, voiceover text, subtitle plan, platform captions, and scene prompts.
6. The draft enters `PlanNeedsReview`.
7. The user edits or approves the plan.
8. Approval creates background generation jobs.
9. The worker creates the required scene assets, voiceover, subtitle file, music mix, thumbnail, and final MP4.
10. The UI displays the current step, progress, and recoverable errors while the user can leave the page.
11. The completed draft enters `NeedsReview`.
12. The user previews the final MP4 and approves or rejects it.
13. Only an approved final MP4 can enter the existing scheduling and publishing workflow.

## Approved Provider Stack

### Text And Image Generation

Use OpenAI provider adapters:

- A text-generation adapter for idea, script, shot-plan, captions, and structured scene prompts.
- An image-generation adapter for generated still scenes and fallback images.

The concrete OpenAI model IDs remain configuration values so they can be updated without changing the domain layer.

### Video Generation

Use Runway as the primary video provider. Each requested video scene is submitted as an asynchronous task. The worker polls provider status, stores provider task IDs, and downloads completed clips.

Keep a `VideoProvider` interface so a future Luma adapter can be added without rewriting the worker.

### Voice Generation

Use ElevenLabs text-to-speech with preset voices. Each business profile stores a language and configured voice ID. Voice cloning is intentionally deferred.

### Music

Use a curated library of licensed music tracks stored in object storage. Tracks have mood tags. The worker selects a compatible track and applies ducking under voiceover during rendering.

### Rendering

Use FFmpeg in a separate worker process to normalize scene clips, animate fallback still images, mix voice and music, burn or package subtitles, generate a thumbnail, and render the final vertical MP4.

### Storage

Use an S3-compatible storage adapter for source assets and generated artifacts. Local development may use a filesystem adapter or MinIO. Production can use Cloudflare R2, AWS S3, or another compatible service.

## Architecture

### Web Application

The existing Next.js admin panel remains the control surface. It:

- Stores content-format defaults and per-draft overrides.
- Starts planning jobs.
- Shows plan review controls.
- Shows worker progress and retry controls.
- Previews the final MP4.
- Preserves the existing final approval gate before scheduling and publishing.

The web application does not run FFmpeg or wait for long provider operations inside server actions.

### Background Worker

Create a separate Node.js worker entrypoint. It polls Postgres for pending jobs, claims work atomically, updates progress, and stores structured failures.

The worker executes idempotent stages:

1. Create planning metadata.
2. Resolve scene sources.
3. Generate video scenes.
4. Generate fallback image scenes when required.
5. Generate voiceover.
6. Build subtitles.
7. Select music.
8. Render MP4 and thumbnail.
9. Upload artifacts.
10. Mark the draft ready for final review.

Retries resume from persisted assets rather than restarting the entire pipeline.

### Database

Migrate the application from SQLite to Postgres before implementing the polling worker. Postgres is the source of truth for job claiming and progress.

Extend the data model with:

- `MediaAsset`: source or generated artifact with type, storage key, URL, content type, provider, provider task ID, and metadata.
- `GenerationJob`: persisted stage, status, progress, retry count, error code, error message, claim timestamps, and worker ownership.
- `DraftScene`: ordered scene with duration, prompt, source mode, generation status, and media asset references.
- `ContentFormat` additions: default duration mode, default visual-source mode, and music mood.
- `ContentDraft` additions: selected duration mode, selected visual-source mode, planning status, render status, and final artifact references.
- `BusinessProfile` additions: ElevenLabs voice ID.

Business-asset-only and hybrid modes require a reusable asset library:

- `BusinessAsset`: uploaded business photo or video associated with a business profile, tags, storage key, URL, content type, and optional duration.

### Job Claiming

Use Postgres-backed polling without Redis:

- Worker polls for jobs with status `Pending` and eligible retry time.
- Worker claims one job atomically and records `workerId` and `claimedAt`.
- Heartbeat and stale-claim recovery return abandoned work to the queue.
- Retry count and backoff are persisted.
- Jobs are stage-specific so a render retry does not regenerate scenes or voiceover.

## Visual Source Modes

### AI Generated

The worker generates every visual scene. It tries Runway video first for scenes marked as motion scenes. If video generation exhausts its retry policy, the worker generates a still image and animates it with FFmpeg.

### Business Assets

The worker selects uploaded business photos and videos by tags and scene requirements. It does not create AI visual filler. If suitable assets are missing, the draft enters `NeedsAttention` with a clear message.

### Hybrid

The worker uses suitable uploaded business assets first and generates missing scenes through the AI-generated path.

## Duration Modes

- `Short`: up to 15 seconds, typically 2 to 3 scenes.
- `Standard`: 20 to 35 seconds, typically 3 to 5 scenes.
- `Extended`: up to 60 seconds, typically 5 to 8 scenes.

The planning provider must generate a shot plan whose scene durations fit the selected mode. The renderer validates total duration before producing the final MP4.

## Human Approval Gates

### Approval #1: Plan Review

The user reviews the inexpensive planning output before any Runway or ElevenLabs calls. The plan includes the script, shot order, scene prompts, expected durations, captions, and voiceover text.

The user can approve, edit, reject, or request regeneration.

### Approval #2: Final Video Review

After rendering, the user previews the final MP4 and captions. The existing approval gate remains mandatory before scheduling or publishing.

No failure or retry path may bypass either required approval.

## Progress And Error Handling

The UI shows the current stage, progress percentage, and a human-readable error.

Error behavior:

- Text planning failure: mark the planning job `Failed`; allow retry.
- Runway scene failure: retry the scene according to policy; after exhaustion, generate a fallback image and animate it with FFmpeg.
- ElevenLabs failure: stop the generation workflow with a retryable error. Do not publish a silent video.
- FFmpeg failure: preserve intermediate assets and retry render only.
- S3 upload failure: retry upload only. Do not regenerate media.
- Business-assets-only mode with insufficient matching assets: mark the draft `NeedsAttention` and ask for additional uploads or a different source mode.
- Final MP4 success: always return to final human review, even after automated fallback.

## Security And Configuration

Store provider and storage credentials only in server and worker environment variables:

- OpenAI API key and configured text/image model IDs.
- Runway API key.
- ElevenLabs API key.
- S3 endpoint, region, bucket, access key, secret key, and public base URL.
- Worker ID, polling interval, retry policy, and FFmpeg path.

Never expose provider credentials to the browser. Record provider task IDs, prompts, and structured errors for debugging. Do not record secret values.

## Testing Strategy

### Unit Tests

- Duration-mode and visual-source-mode validation.
- Content-format defaults and per-generation overrides.
- Draft and job state transitions.
- Approval gates before paid generation and before publishing.
- Retry policy, fallback policy, stale-claim recovery, and idempotent stage execution.

### Contract Tests

- OpenAI text and image adapters with mocked HTTP responses.
- Runway asynchronous task adapter with mocked task creation, polling, success, and failure responses.
- ElevenLabs adapter with mocked audio responses.
- S3 storage adapter with mocked object storage requests.

Contract tests do not make paid provider calls.

### Worker Integration Tests

Use fake providers plus a real local FFmpeg executable:

- Produce a valid vertical MP4.
- Verify the rendered duration is inside the selected mode.
- Verify subtitle and audio inclusion.
- Verify Runway failure falls back to animated AI imagery.
- Verify upload retry and render retry reuse existing assets.

### Browser E2E Test

Verify the web workflow:

1. Create a plan.
2. Approve the plan.
3. Allow the fake worker to complete generation.
4. Preview the MP4.
5. Approve the final result.
6. Confirm scheduling remains gated until final approval.

### Manual Real-API Smoke Test

Before the first deployment, run one low-cost manual smoke generation with real OpenAI, Runway, ElevenLabs, S3-compatible storage, and FFmpeg credentials.

## Delivery Sequence

Implement a vertical working slice:

1. Migrate persistence to Postgres and add new entities.
2. Add content-format defaults and generation overrides.
3. Add planning provider and approval #1.
4. Add polling worker with fake providers and progress UI.
5. Add S3-compatible storage and FFmpeg rendering.
6. Connect OpenAI text and image adapters.
7. Connect Runway video adapter.
8. Connect ElevenLabs voice adapter and licensed music library.
9. Add business asset upload and selection for business-assets-only and hybrid modes.
10. Run full automated verification and one manual real-API smoke test.

## Acceptance Criteria

- A content format stores defaults for duration and visual-source mode.
- A user can override both defaults when starting one draft.
- A user can generate and approve a plan before paid media generation begins.
- A background worker continues generation while the user leaves the page.
- The UI shows persisted progress and clear retryable errors.
- The worker creates a vertical MP4 using generated visuals, ElevenLabs voiceover, licensed music, subtitles, and FFmpeg.
- Runway scene failure falls back to an animated AI image.
- Business-assets-only mode blocks with a useful error when uploads are insufficient.
- Hybrid mode uses uploaded assets first and generates missing scenes.
- All completed videos return to final human review.
- Scheduling and publishing remain blocked until final approval.
