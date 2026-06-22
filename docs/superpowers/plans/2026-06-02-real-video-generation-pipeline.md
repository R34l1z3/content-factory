# Real Video Generation Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the fake draft generator with a two-approval, background-worker pipeline that produces real faceless vertical MP4 videos from OpenAI planning and fallback images, Runway scenes, ElevenLabs voiceover, licensed music, FFmpeg rendering, and S3-compatible storage.

**Architecture:** Keep the Next.js app as the control plane and move long-running media work into a separate polling worker backed by Postgres. Persist every stage and artifact so retries resume from the failed stage instead of repeating paid work. Add provider interfaces first, verify the pipeline with fake adapters and a real FFmpeg renderer, then connect paid APIs and business-asset modes.

**Tech Stack:** Next.js App Router, TypeScript, Prisma, Postgres, Zod, OpenAI Responses and Images APIs, Runway API, ElevenLabs TTS API, AWS SDK S3 client, FFmpeg CLI, Vitest, Playwright, Docker Compose.

---

## Source Spec

- `docs/superpowers/specs/2026-06-02-real-video-generation-design.md`

## Scope And Checkpoints

This feature spans several independent subsystems. Execute it as four reviewable checkpoints inside the same branch:

1. **Foundation:** Postgres, data model, modes, and two approval gates.
2. **Worker Slice:** Postgres polling queue, fake providers, progress UI, filesystem storage, and real FFmpeg render.
3. **Live Providers:** OpenAI planning and images, Runway video tasks, ElevenLabs voiceover, S3 storage, and licensed music selection.
4. **Business Assets:** Upload library, business-assets-only resolution, hybrid resolution, final E2E, docs, and manual smoke script.

Do not begin paid API smoke tests until Checkpoint 2 passes with fake providers.

## Current Official API References

- OpenAI Responses structured JSON: https://developers.openai.com/api/reference/resources/responses/methods/create
- OpenAI image generation guide: https://developers.openai.com/api/docs/guides/image-generation
- Runway Gen-4.5 quickstart and SDK usage: https://docs.dev.runwayml.com/
- Runway API reference: https://docs.dev.runwayml.com/api/
- ElevenLabs create speech: https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- AWS SDK S3 client: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/

## File Structure

### Foundation

- Create: `compose.yaml` - local Postgres service.
- Create: `scripts/init-postgres.sql` - development, test, and E2E databases.
- Modify: `.env.example` - Postgres and worker configuration.
- Modify: `package.json` - Postgres, worker, render, and smoke scripts plus new dependencies.
- Modify: `scripts/run-tests.mjs` - run migrations against Postgres test database.
- Modify: `playwright.config.ts` - use the Postgres E2E database.
- Modify: `tests/e2e/global-setup.ts` - run E2E migrations against Postgres.
- Delete: `scripts/ensure-sqlite-database.mjs` - SQLite-only bootstrap.
- Delete: `scripts/ensure-sqlite-database.test.mjs` - SQLite-only regression test.
- Modify: `prisma/schema.prisma` - pipeline entities and Postgres datasource.
- Replace: `prisma/migrations/` - generate a clean Postgres baseline because the SQLite schema has not shipped.
- Modify: `prisma/seed.ts` - defaults, voice ID, music track, and sample business assets.
- Modify: `src/lib/domain/types.ts` - pipeline modes, scene types, job stages, and statuses.
- Modify: `src/lib/domain/validation.ts` - defaults and per-generation overrides.
- Modify: `src/lib/domain/stateMachine.ts` - plan and final approval gates.

### Planning And Worker

- Split: `src/lib/providers/generation.ts` - planning-only interface.
- Create: `src/lib/providers/media.ts` - image, video, voice, storage, render, and music interfaces.
- Create: `src/lib/providers/fakePlanning.ts` - deterministic plan payload.
- Create: `src/lib/providers/fakeMedia.ts` - deterministic fake media adapters.
- Modify: `src/lib/repositories/contentRepository.ts` - plan, scene, asset, and job persistence.
- Create: `src/lib/repositories/jobRepository.ts` - atomic claim, heartbeat, completion, retry, and stale recovery.
- Modify: `src/lib/services/orchestrator.ts` - create plans instead of completed videos.
- Create: `src/lib/services/planReview.ts` - approval #1 and generation enqueue.
- Create: `src/lib/services/pipeline.ts` - idempotent stage coordinator.
- Create: `src/worker/runner.ts` - execute one claimed job and persist outcome.
- Create: `src/worker/runOnce.ts` - claim and process one job.
- Create: `src/worker/runLoop.ts` - polling loop.

### Render And Live Adapters

- Create: `src/lib/providers/filesystemStorage.ts` - local development object storage.
- Create: `src/lib/providers/s3Storage.ts` - production S3-compatible storage.
- Create: `src/lib/providers/ffmpegRenderer.ts` - scene normalization, still animation, subtitle burn-in, audio mix, thumbnail, and MP4 render.
- Create: `src/lib/providers/openaiPlanning.ts` - Responses API structured planning.
- Create: `src/lib/providers/openaiImages.ts` - Images API fallback stills.
- Create: `src/lib/providers/runwayVideo.ts` - async Runway scene generation.
- Create: `src/lib/providers/elevenLabsVoice.ts` - preset-voice narration.
- Create: `src/lib/providers/musicLibrary.ts` - mood-tagged licensed track selection.
- Create: `src/lib/providers/providerFactory.ts` - choose fake or live adapters from environment.

### UI And Assets

- Modify: `src/app/actions/drafts.ts` - plan generation, plan approval, retry, and final approval.
- Create: `src/app/actions/contentFormats.ts` - edit content-format defaults.
- Create: `src/app/actions/businessAssets.ts` - asset upload.
- Modify: `src/components/FormatSelector.tsx` - duration and source overrides.
- Modify: `src/components/DraftCard.tsx` - plan review, progress, preview, and two approvals.
- Create: `src/components/GenerationProgress.tsx` - stable stage and progress display.
- Create: `src/components/ContentFormatForm.tsx` - edit generation defaults.
- Create: `src/components/BusinessAssetForm.tsx` - business photo/video uploads.
- Modify: `src/app/drafts/page.tsx` - include latest generation job and scenes.
- Create: `src/app/formats/page.tsx` - content-format defaults screen.
- Modify: `src/components/AppNav.tsx` - link to format defaults.
- Modify: `src/app/profiles/page.tsx` - asset library.
- Create: `src/app/media/[...path]/route.ts` - local filesystem asset serving.
- Create: `scripts/smoke-real-generation.ts` - one explicit paid smoke run.
- Modify: `README.md` - local Postgres, FFmpeg, MinIO/filesystem, worker, and smoke instructions.

## Checkpoint 1: Foundation

### Task 1: Move Local Persistence To Postgres

**Files:**
- Create: `compose.yaml`
- Create: `scripts/init-postgres.sql`
- Modify: `.env.example`
- Modify: `package.json`
- Modify: `scripts/run-tests.mjs`
- Modify: `playwright.config.ts`
- Modify: `tests/e2e/global-setup.ts`
- Delete: `scripts/ensure-sqlite-database.mjs`
- Delete: `scripts/ensure-sqlite-database.test.mjs`

- [ ] **Step 1: Add the local Postgres service**

Create `compose.yaml`:

```yaml
services:
  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: content_factory
      POSTGRES_PASSWORD: content_factory
      POSTGRES_DB: content_factory
    ports:
      - "5433:5432"
    volumes:
      - content_factory_postgres:/var/lib/postgresql/data
      - ./scripts/init-postgres.sql:/docker-entrypoint-initdb.d/01-init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U content_factory -d content_factory"]
      interval: 3s
      timeout: 3s
      retries: 20

volumes:
  content_factory_postgres:
```

Create `scripts/init-postgres.sql`:

```sql
CREATE DATABASE content_factory_test;
CREATE DATABASE content_factory_e2e;
```

- [ ] **Step 2: Replace SQLite environment defaults**

Replace `.env.example` with:

```bash
DATABASE_URL="postgresql://content_factory:content_factory@127.0.0.1:5433/content_factory?schema=public"
TEST_DATABASE_URL="postgresql://content_factory:content_factory@127.0.0.1:5433/content_factory_test?schema=public"
E2E_DATABASE_URL="postgresql://content_factory:content_factory@127.0.0.1:5433/content_factory_e2e?schema=public"
WORKER_ID="local-worker"
WORKER_POLL_INTERVAL_MS="2000"
MEDIA_PROVIDER_MODE="fake"
MEDIA_LOCAL_ROOT=".local-media"
MEDIA_PUBLIC_BASE_URL="http://127.0.0.1:3000/media"
FFMPEG_PATH="ffmpeg"
```

- [ ] **Step 3: Update scripts and dependencies**

Add dependencies:

```bash
npm install @aws-sdk/client-s3 @runwayml/sdk openai
```

Update `package.json` scripts:

```json
{
  "test": "node scripts/run-tests.mjs",
  "db:up": "docker compose up -d postgres",
  "db:down": "docker compose down",
  "worker:once": "tsx src/worker/runOnce.ts",
  "worker:dev": "tsx src/worker/runLoop.ts",
  "smoke:real": "tsx scripts/smoke-real-generation.ts"
}
```

- [ ] **Step 4: Remove SQLite-only startup logic**

Delete `scripts/ensure-sqlite-database.mjs` and `scripts/ensure-sqlite-database.test.mjs`.

In `scripts/run-tests.mjs`, remove the SQLite helper import and call. Use:

```js
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://content_factory:content_factory@127.0.0.1:5433/content_factory_test?schema=public";
```

In `tests/e2e/global-setup.ts`, remove the `ensure-sqlite-database.mjs` call.

In `playwright.config.ts`, replace the SQLite fallback:

```ts
const databaseUrl =
  process.env.E2E_DATABASE_URL ??
  "postgresql://content_factory:content_factory@127.0.0.1:5433/content_factory_e2e?schema=public";
```

- [ ] **Step 5: Verify Postgres starts**

Run:

```bash
npm run db:up
docker compose ps
```

Expected: `postgres` reports `healthy`.

- [ ] **Step 6: Commit**

```bash
git add compose.yaml scripts/init-postgres.sql .env.example package.json package-lock.json scripts/run-tests.mjs playwright.config.ts tests/e2e/global-setup.ts
git rm scripts/ensure-sqlite-database.mjs scripts/ensure-sqlite-database.test.mjs
git commit -m "chore: migrate local persistence to postgres"
```

### Task 2: Add Pipeline Modes And Validation

**Files:**
- Modify: `src/lib/domain/types.ts`
- Modify: `src/lib/domain/validation.ts`
- Test: `tests/domain/validation.test.ts`

- [ ] **Step 1: Write failing validation tests**

Append to `tests/domain/validation.test.ts`:

```ts
import { generatePlanInputSchema } from "@/lib/domain/validation";

it("accepts duration and visual source overrides", () => {
  expect(
    generatePlanInputSchema.parse({
      businessProfileId: "demo-profile",
      contentFormatId: "format-educational-short",
      durationMode: "Extended",
      visualSourceMode: "Hybrid"
    })
  ).toMatchObject({ durationMode: "Extended", visualSourceMode: "Hybrid" });
});

it("rejects unknown generation modes", () => {
  expect(() =>
    generatePlanInputSchema.parse({
      businessProfileId: "demo-profile",
      contentFormatId: "format-educational-short",
      durationMode: "Forever",
      visualSourceMode: "Anything"
    })
  ).toThrow();
});
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- tests/domain/validation.test.ts
```

Expected: FAIL because `generatePlanInputSchema` does not exist.

- [ ] **Step 3: Add domain types and schema**

Add to `src/lib/domain/types.ts`:

```ts
export const durationModes = ["Short", "Standard", "Extended"] as const;
export type DurationMode = (typeof durationModes)[number];

export const visualSourceModes = ["AiGenerated", "BusinessAssets", "Hybrid"] as const;
export type VisualSourceMode = (typeof visualSourceModes)[number];

export const jobStages = [
  "Planning",
  "ResolveScenes",
  "GenerateScenes",
  "GenerateVoice",
  "Render",
  "Upload"
] as const;
export type JobStage = (typeof jobStages)[number];

export const jobStatuses = ["Pending", "Running", "Completed", "Failed"] as const;
export type JobStatus = (typeof jobStatuses)[number];

export type PlannedScene = {
  order: number;
  durationSeconds: number;
  prompt: string;
  assetTags: string[];
  motion: boolean;
};

export type PlannedDraftPayload = Omit<GeneratedDraftPayload, "videoUrl" | "thumbnailUrl" | "shotPlan"> & {
  scenes: PlannedScene[];
};
```

Add to `src/lib/domain/validation.ts`:

```ts
import { durationModes, platforms, visualSourceModes } from "./types";

export const generatePlanInputSchema = z.object({
  businessProfileId: requiredText,
  contentFormatId: requiredText,
  durationMode: z.enum(durationModes).optional(),
  visualSourceMode: z.enum(visualSourceModes).optional()
});

export const contentFormatDefaultsInputSchema = z.object({
  id: requiredText,
  defaultDurationMode: z.enum(durationModes),
  defaultVisualSourceMode: z.enum(visualSourceModes),
  musicMood: requiredText
});

export type GeneratePlanInput = z.infer<typeof generatePlanInputSchema>;
export type ContentFormatDefaultsInput = z.infer<typeof contentFormatDefaultsInputSchema>;
```

Keep `generateDraftInputSchema` temporarily for compatibility until Task 5 removes the old fake flow.

- [ ] **Step 4: Run tests to verify GREEN**

Run:

```bash
npm run test -- tests/domain/validation.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/types.ts src/lib/domain/validation.ts tests/domain/validation.test.ts
git commit -m "feat: validate generation modes"
```

### Task 3: Add Postgres Pipeline Schema

**Files:**
- Modify: `prisma/schema.prisma`
- Replace: `prisma/migrations/`
- Modify: `prisma/seed.ts`
- Modify: `src/lib/repositories/testFactory.ts`
- Test: `tests/repositories/pipelineSchema.test.ts`

- [ ] **Step 1: Write a failing schema persistence test**

Create `tests/repositories/pipelineSchema.test.ts`:

```ts
import { beforeEach, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { seedTestWorkspace } from "@/lib/repositories/testFactory";

beforeEach(async () => {
  await prisma.generationJob.deleteMany();
  await prisma.draftScene.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.businessAsset.deleteMany();
  await prisma.contentDraft.deleteMany();
  await prisma.businessProfile.deleteMany();
  await prisma.contentFormat.deleteMany();
  await prisma.workspace.deleteMany();
});

it("stores format defaults and draft overrides", async () => {
  const seed = await seedTestWorkspace();
  expect(seed.format).toMatchObject({
    defaultDurationMode: "Standard",
    defaultVisualSourceMode: "AiGenerated",
    musicMood: "Energetic"
  });
  expect(seed.profile.elevenLabsVoiceId).toBe("demo-voice");
});
```

- [ ] **Step 2: Update Prisma schema**

Change datasource:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Add fields and relations:

```prisma
model BusinessProfile {
  // keep existing fields
  elevenLabsVoiceId String
  assets             BusinessAsset[]
}

model ContentFormat {
  // keep existing fields
  defaultDurationMode     String
  defaultVisualSourceMode String
  musicMood               String
}

model ContentDraft {
  // keep existing fields
  durationMode     String
  visualSourceMode String
  scenes           DraftScene[]
  mediaAssets      MediaAsset[]
}

model DraftScene {
  id              String        @id @default(cuid())
  draftId         String
  draft           ContentDraft  @relation(fields: [draftId], references: [id], onDelete: Cascade)
  order           Int
  durationSeconds Int
  prompt          String
  assetTagsJson   String
  motion          Boolean
  status          String
  selectedAssetId String?
  selectedAsset   MediaAsset?   @relation("SelectedSceneAsset", fields: [selectedAssetId], references: [id])
  assets          MediaAsset[]  @relation("SceneAssets")

  @@unique([draftId, order])
}

model MediaAsset {
  id             String       @id @default(cuid())
  draftId        String?
  draft          ContentDraft? @relation(fields: [draftId], references: [id], onDelete: Cascade)
  sceneId        String?
  scene          DraftScene?  @relation("SceneAssets", fields: [sceneId], references: [id], onDelete: Cascade)
  selectedBy     DraftScene[] @relation("SelectedSceneAsset")
  kind           String
  storageKey     String
  url            String
  contentType    String
  provider       String
  providerTaskId String
  metadataJson   String
  createdAt      DateTime     @default(now())
}

model BusinessAsset {
  id                String          @id @default(cuid())
  businessProfileId String
  businessProfile   BusinessProfile @relation(fields: [businessProfileId], references: [id], onDelete: Cascade)
  kind              String
  storageKey        String
  url               String
  contentType       String
  tagsJson          String
  durationSeconds   Int?
  createdAt         DateTime        @default(now())
}

model MusicTrack {
  id           String   @id @default(cuid())
  name         String
  mood         String
  storageKey   String
  url          String
  durationSecs Int
  createdAt    DateTime @default(now())
}

model GenerationJob {
  id           String        @id @default(cuid())
  draftId      String
  draft        ContentDraft  @relation(fields: [draftId], references: [id], onDelete: Cascade)
  stage        String
  status       String
  progress     Int
  attemptCount Int
  maxAttempts  Int
  availableAt  DateTime
  workerId     String?
  claimedAt    DateTime?
  heartbeatAt  DateTime?
  errorCode    String
  errorMessage String
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  @@index([status, availableAt])
}
```

- [ ] **Step 3: Generate a clean Postgres migration**

The current SQLite migration has not shipped. Replace it with a Postgres baseline:

```bash
Remove-Item -LiteralPath prisma/migrations/20260524180747_init -Recurse
Remove-Item -LiteralPath prisma/migrations/migration_lock.toml
npx prisma migrate dev --name postgres_video_pipeline
npx prisma generate
```

Expected: Prisma creates a new `prisma/migrations/<timestamp>_postgres_video_pipeline/migration.sql`.

- [ ] **Step 4: Update seed and test factory**

Add the new required defaults to each content format in `prisma/seed.ts` and `src/lib/repositories/testFactory.ts`:

```ts
defaultDurationMode: "Standard",
defaultVisualSourceMode: "AiGenerated",
musicMood: "Energetic"
```

Add to business profiles:

```ts
elevenLabsVoiceId: "demo-voice"
```

Seed one music track:

```ts
await prisma.musicTrack.upsert({
  where: { id: "music-energetic-demo" },
  update: {},
  create: {
    id: "music-energetic-demo",
    name: "Energetic Demo",
    mood: "Energetic",
    storageKey: "music/energetic-demo.mp3",
    url: "/sample-music.mp3",
    durationSecs: 90
  }
});
```

- [ ] **Step 5: Run schema test to verify GREEN**

Run:

```bash
npm run test -- tests/repositories/pipelineSchema.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add prisma src/lib/repositories/testFactory.ts tests/repositories/pipelineSchema.test.ts
git commit -m "feat: add video pipeline data model"
```

### Task 4: Add Two Approval Gates

**Files:**
- Modify: `src/lib/domain/types.ts`
- Modify: `src/lib/domain/stateMachine.ts`
- Test: `tests/domain/stateMachine.test.ts`

- [ ] **Step 1: Write failing approval-gate tests**

Append to `tests/domain/stateMachine.test.ts`:

```ts
import { nextStatusAfterFinalApproval, nextStatusAfterPlanApproval } from "@/lib/domain/stateMachine";

it("starts paid generation only after plan approval", () => {
  expect(nextStatusAfterPlanApproval("PlanNeedsReview")).toBe("Generating");
  expect(() => nextStatusAfterPlanApproval("NeedsReview")).toThrow("Only draft plans needing review can start generation");
});

it("allows final approval only after rendered video review", () => {
  expect(nextStatusAfterFinalApproval("NeedsReview")).toBe("Approved");
  expect(() => nextStatusAfterFinalApproval("PlanNeedsReview")).toThrow("Only rendered drafts needing review can be approved");
});
```

- [ ] **Step 2: Run tests to verify RED**

Run:

```bash
npm run test -- tests/domain/stateMachine.test.ts
```

Expected: FAIL because the new transition helpers do not exist.

- [ ] **Step 3: Add statuses and transition helpers**

Add `"PlanNeedsReview"` to `draftStatuses` in `src/lib/domain/types.ts`.

Replace the approval helper in `src/lib/domain/stateMachine.ts`:

```ts
export function nextStatusAfterPlanApproval(status: DraftStatus): DraftStatus {
  if (status !== "PlanNeedsReview") {
    throw new Error("Only draft plans needing review can start generation");
  }
  return "Generating";
}

export function nextStatusAfterFinalApproval(status: DraftStatus): DraftStatus {
  if (status !== "NeedsReview") {
    throw new Error("Only rendered drafts needing review can be approved");
  }
  return "Approved";
}
```

Keep `nextStatusAfterApproval` as a temporary alias:

```ts
export const nextStatusAfterApproval = nextStatusAfterFinalApproval;
```

- [ ] **Step 4: Run tests to verify GREEN**

Run:

```bash
npm run test -- tests/domain/stateMachine.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/types.ts src/lib/domain/stateMachine.ts tests/domain/stateMachine.test.ts
git commit -m "feat: add plan and final approval gates"
```

## Checkpoint 2: Worker Slice

### Task 5: Generate Reviewable Plans With A Fake Provider

**Files:**
- Modify: `src/lib/providers/generation.ts`
- Create: `src/lib/providers/fakePlanning.ts`
- Modify: `src/lib/repositories/contentRepository.ts`
- Modify: `src/lib/services/orchestrator.ts`
- Modify: `src/app/actions/drafts.ts`
- Delete: `tests/providers/fakeGeneration.test.ts`
- Test: `tests/services/orchestrator.test.ts`

- [ ] **Step 1: Replace generated-video expectation with a failing plan expectation**

Update the first test in `tests/services/orchestrator.test.ts`:

```ts
it("creates a plan that requires approval before paid generation", async () => {
  const seed = await seedTestWorkspace();
  const orchestrator = new ContentOrchestrator(new ContentRepository(), fakePlanningProvider);
  const draft = await orchestrator.generatePlan({
    businessProfileId: seed.profile.id,
    contentFormatId: seed.format.id,
    durationMode: "Short",
    visualSourceMode: "AiGenerated"
  });

  expect(draft).toMatchObject({
    status: "PlanNeedsReview",
    durationMode: "Short",
    visualSourceMode: "AiGenerated",
    videoUrl: ""
  });
  await expect(prisma.draftScene.count({ where: { draftId: draft.id } })).resolves.toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- tests/services/orchestrator.test.ts
```

Expected: FAIL because `fakePlanningProvider` and `generatePlan` do not exist.

- [ ] **Step 3: Define the planning contract**

Replace `src/lib/providers/generation.ts` with:

```ts
import type { DurationMode, PlannedDraftPayload, VisualSourceMode } from "@/lib/domain/types";

export type PlanDraftRequest = {
  businessName: string;
  industry: string;
  targetAudience: string;
  toneOfVoice: string;
  visualStyle: string;
  callToAction: string;
  restrictedTopics: string;
  formatName: string;
  formatDescription: string;
  durationMode: DurationMode;
  visualSourceMode: VisualSourceMode;
};

export type PlanningProvider = {
  generatePlan(request: PlanDraftRequest): Promise<PlannedDraftPayload>;
};
```

- [ ] **Step 4: Add deterministic fake planning**

Create `src/lib/providers/fakePlanning.ts` with a deterministic `fakePlanningProvider: PlanningProvider`. Return:

```ts
{
  idea,
  script,
  scenes: [
    { order: 0, durationSeconds: 5, prompt: `${request.visualStyle}: hook`, assetTags: ["hook"], motion: true },
    { order: 1, durationSeconds: 5, prompt: `${request.visualStyle}: solution`, assetTags: ["solution"], motion: true }
  ],
  visualPrompt: `${request.visualStyle}, vertical 9:16 faceless short`,
  voiceoverText: `${hook} Here is the faster approach.`,
  subtitleText: `${hook}\nHere is the faster approach.`,
  captions
}
```

Use the existing fake captions shape for Instagram, TikTok, and YouTube.

- [ ] **Step 5: Persist plan and scenes transactionally**

Add `createPlannedDraft()` to `ContentRepository`. It creates `ContentDraft` with `status: "PlanNeedsReview"`, empty `videoUrl`, empty `thumbnailUrl`, selected modes, and nested `DraftScene` rows.

Update `ContentOrchestrator.generatePlan()` to resolve default modes from `ContentFormat` when overrides are omitted and call `planningProvider.generatePlan()`.

- [ ] **Step 6: Run tests to verify GREEN**

Run:

```bash
npm run test -- tests/services/orchestrator.test.ts
```

Expected: PASS.

- [ ] **Step 7: Remove obsolete fake generator**

Delete `src/lib/providers/fakeGeneration.ts` and `tests/providers/fakeGeneration.test.ts`.

In `src/app/actions/drafts.ts`, wire `fakePlanningProvider` into `ContentOrchestrator` and keep the existing action name as a compatibility wrapper until Task 10 updates the UI:

```ts
export async function generateDraftAction(formData: FormData) {
  const input = generatePlanInputSchema.parse(Object.fromEntries(formData.entries()));
  await services().orchestrator.generatePlan(input);
  revalidatePath("/drafts");
  revalidatePath("/");
}
```

- [ ] **Step 8: Commit**

```bash
git add src/app/actions/drafts.ts src/lib/providers src/lib/repositories/contentRepository.ts src/lib/services/orchestrator.ts tests/services/orchestrator.test.ts
git rm tests/providers/fakeGeneration.test.ts
git commit -m "feat: generate reviewable video plans"
```

### Task 6: Add Atomic Postgres Job Claiming

**Files:**
- Create: `src/lib/repositories/jobRepository.ts`
- Test: `tests/repositories/jobRepository.test.ts`

- [ ] **Step 1: Write failing concurrency test**

Create `tests/repositories/jobRepository.test.ts`:

```ts
import { beforeEach, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { JobRepository } from "@/lib/repositories/jobRepository";
import { createPlannedDraftFixture } from "@/lib/repositories/testFactory";

beforeEach(async () => {
  await prisma.generationJob.deleteMany();
});

it("allows only one worker to claim a pending job", async () => {
  const draft = await createPlannedDraftFixture();
  await prisma.generationJob.create({
    data: {
      draftId: draft.id,
      stage: "ResolveScenes",
      status: "Pending",
      progress: 0,
      attemptCount: 0,
      maxAttempts: 3,
      availableAt: new Date(),
      errorCode: "",
      errorMessage: ""
    }
  });
  const repository = new JobRepository();
  const [first, second] = await Promise.all([
    repository.claimNext("worker-a"),
    repository.claimNext("worker-b")
  ]);

  expect([first, second].filter(Boolean)).toHaveLength(1);
});

it("returns stale running work to the queue", async () => {
  const draft = await createPlannedDraftFixture();
  await prisma.generationJob.create({
    data: {
      draftId: draft.id,
      stage: "ResolveScenes",
      status: "Running",
      progress: 10,
      attemptCount: 1,
      maxAttempts: 3,
      availableAt: new Date(0),
      workerId: "dead-worker",
      claimedAt: new Date(0),
      heartbeatAt: new Date(0),
      errorCode: "",
      errorMessage: ""
    }
  });
  const staleBefore = new Date();
  await new JobRepository().recoverStale(staleBefore);
  await expect(prisma.generationJob.findFirstOrThrow()).resolves.toMatchObject({
    status: "Pending",
    workerId: null
  });
});
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- tests/repositories/jobRepository.test.ts
```

Expected: FAIL because `JobRepository` does not exist.

- [ ] **Step 3: Implement atomic claim**

Create `src/lib/repositories/jobRepository.ts`:

```ts
import type { GenerationJob } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { JobStage } from "@/lib/domain/types";

export class JobRepository {
  async claimNext(workerId: string): Promise<GenerationJob | null> {
    const jobs = await prisma.$queryRaw<GenerationJob[]>`
      UPDATE "GenerationJob"
      SET "status" = 'Running',
          "workerId" = ${workerId},
          "claimedAt" = NOW(),
          "heartbeatAt" = NOW(),
          "attemptCount" = "attemptCount" + 1,
          "updatedAt" = NOW()
      WHERE "id" = (
        SELECT "id"
        FROM "GenerationJob"
        WHERE "status" = 'Pending' AND "availableAt" <= NOW()
        ORDER BY "createdAt"
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      )
      RETURNING *;
    `;
    return jobs[0] ?? null;
  }

  heartbeat(jobId: string, workerId: string, progress: number) {
    return prisma.generationJob.updateMany({
      where: { id: jobId, workerId, status: "Running" },
      data: { heartbeatAt: new Date(), progress }
    });
  }

  complete(jobId: string, workerId: string) {
    return prisma.generationJob.updateMany({
      where: { id: jobId, workerId, status: "Running" },
      data: { status: "Completed", progress: 100, workerId: null, claimedAt: null, heartbeatAt: null }
    });
  }

  completeAndEnqueue(jobId: string, workerId: string, draftId: string, nextStage: JobStage | null) {
    return prisma.$transaction(async (tx) => {
      await tx.generationJob.updateMany({
        where: { id: jobId, workerId, status: "Running" },
        data: { status: "Completed", progress: 100, workerId: null, claimedAt: null, heartbeatAt: null }
      });
      if (nextStage) {
        await tx.generationJob.create({
          data: {
            draftId,
            stage: nextStage,
            status: "Pending",
            progress: 0,
            attemptCount: 0,
            maxAttempts: 3,
            availableAt: new Date(),
            errorCode: "",
            errorMessage: ""
          }
        });
      }
    });
  }
}
```

- [ ] **Step 4: Add retry and stale recovery**

Add:

```ts
  retry(jobId: string, workerId: string, errorCode: string, errorMessage: string) {
    return prisma.$executeRaw`
      UPDATE "GenerationJob"
      SET "status" = CASE WHEN "attemptCount" < "maxAttempts" THEN 'Pending' ELSE 'Failed' END,
          "availableAt" = NOW() + INTERVAL '30 seconds',
          "workerId" = NULL,
          "claimedAt" = NULL,
          "heartbeatAt" = NULL,
          "errorCode" = ${errorCode},
          "errorMessage" = ${errorMessage},
          "updatedAt" = NOW()
      WHERE "id" = ${jobId} AND "workerId" = ${workerId};
    `;
  }

  recoverStale(staleBefore: Date) {
    return prisma.generationJob.updateMany({
      where: { status: "Running", heartbeatAt: { lt: staleBefore } },
      data: { status: "Pending", workerId: null, claimedAt: null, heartbeatAt: null }
    });
  }
```

- [ ] **Step 5: Run repository tests**

Run:

```bash
npm run test -- tests/repositories/jobRepository.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/repositories/jobRepository.ts tests/repositories/jobRepository.test.ts src/lib/repositories/testFactory.ts
git commit -m "feat: claim generation jobs atomically"
```

### Task 7: Enqueue Work Only After Plan Approval

**Files:**
- Create: `src/lib/services/planReview.ts`
- Modify: `src/lib/services/review.ts`
- Modify: `src/lib/repositories/testFactory.ts`
- Modify: `tests/services/reviewScheduling.test.ts`
- Test: `tests/services/planReview.test.ts`

- [ ] **Step 1: Write failing plan approval test**

Create `tests/services/planReview.test.ts`:

```ts
it("enqueues paid generation only after plan approval", async () => {
  const draft = await createPlannedDraftFixture();
  const service = new PlanReviewService(new ContentRepository());

  await service.approve({ draftId: draft.id, note: "Plan approved" });

  await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
    status: "Generating"
  });
  await expect(prisma.generationJob.findMany({ where: { draftId: draft.id } })).resolves.toEqual([
    expect.objectContaining({ stage: "ResolveScenes", status: "Pending" })
  ]);
});
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- tests/services/planReview.test.ts
```

Expected: FAIL because `PlanReviewService` does not exist.

- [ ] **Step 3: Implement plan approval**

Create `src/lib/services/planReview.ts`:

```ts
import { nextStatusAfterPlanApproval } from "@/lib/domain/stateMachine";
import type { DraftStatus } from "@/lib/domain/types";
import type { ReviewInput } from "@/lib/domain/validation";
import { ContentRepository } from "@/lib/repositories/contentRepository";

export class PlanReviewService {
  constructor(private readonly repository: ContentRepository) {}

  async approve(input: ReviewInput) {
    const draft = await this.repository.getDraft(input.draftId);
    const status = nextStatusAfterPlanApproval(draft.status as DraftStatus);
    return this.repository.approvePlanAndEnqueue(draft.id, input.note, status);
  }
}
```

Add `approvePlanAndEnqueue()` to `ContentRepository` as one Prisma transaction:

```ts
return prisma.$transaction(async (tx) => {
  await tx.reviewDecision.create({ data: { draftId, decision: "Approved", note } });
  const draft = await tx.contentDraft.update({ where: { id: draftId }, data: { status } });
  await tx.generationJob.create({
    data: {
      draftId,
      stage: "ResolveScenes",
      status: "Pending",
      progress: 0,
      attemptCount: 0,
      maxAttempts: 3,
      availableAt: new Date(),
      errorCode: "",
      errorMessage: ""
    }
  });
  return draft;
});
```

- [ ] **Step 4: Preserve final approval**

Keep `ReviewService.approve()` for approval #2 only. It must use `nextStatusAfterFinalApproval()`.

- [ ] **Step 5: Adapt publishing fixtures to final-review drafts**

Add `createFinalReviewDraftFixture()` to `src/lib/repositories/testFactory.ts`. It creates a draft with:

```ts
{
  status: "NeedsReview",
  durationMode: "Short",
  visualSourceMode: "AiGenerated",
  videoUrl: "http://127.0.0.1:3000/media/fixtures/final.mp4",
  thumbnailUrl: "http://127.0.0.1:3000/media/fixtures/final.jpg"
}
```

Update `tests/services/reviewScheduling.test.ts` to use this fixture for final approval, scheduling, and publishing tests. Keep a separate `createPlannedDraftFixture()` assertion that a `PlanNeedsReview` draft cannot be scheduled or published.

- [ ] **Step 6: Run tests**

Run:

```bash
npm run test -- tests/services/planReview.test.ts tests/services/reviewScheduling.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/lib/services/planReview.ts src/lib/services/review.ts src/lib/repositories/contentRepository.ts src/lib/repositories/testFactory.ts tests/services/planReview.test.ts tests/services/reviewScheduling.test.ts
git commit -m "feat: enqueue generation after plan approval"
```

### Task 8: Define Media Contracts And Fake Worker Pipeline

**Files:**
- Create: `src/lib/providers/media.ts`
- Create: `src/lib/providers/fakeMedia.ts`
- Create: `src/lib/services/pipeline.ts`
- Create: `src/worker/runner.ts`
- Create: `src/worker/runOnce.ts`
- Create: `src/worker/runLoop.ts`
- Test: `tests/services/pipeline.test.ts`

- [ ] **Step 1: Write failing pipeline test**

Create `tests/services/pipeline.test.ts`:

```ts
it("completes queued generation and returns the video to final review", async () => {
  const draft = await createGeneratingDraftFixture();
  const pipeline = createFakePipeline();

  await runWorkerUntilIdle(pipeline);

  await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
    status: "NeedsReview",
    videoUrl: expect.stringContaining(".mp4"),
    thumbnailUrl: expect.stringContaining(".jpg")
  });
});
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
npm run test -- tests/services/pipeline.test.ts
```

Expected: FAIL because media contracts and pipeline do not exist.

- [ ] **Step 3: Add media contracts**

Create `src/lib/providers/media.ts`:

```ts
export type StoredMedia = { storageKey: string; url: string; contentType: string };
export type RenderScene = { inputPath: string; durationSeconds: number; kind: "Video" | "Image" };

export type ImageProvider = {
  generateImage(prompt: string): Promise<Buffer>;
};

export type VideoProvider = {
  submit(input: { prompt: string; durationSeconds: number }): Promise<{ taskId: string }>;
  getTask(taskId: string): Promise<
    | { status: "Pending" }
    | { status: "Completed"; outputUrl: string }
    | { status: "Failed"; errorMessage: string }
  >;
  download(outputUrl: string): Promise<Buffer>;
};

export type VoiceProvider = {
  generateVoice(input: { text: string; voiceId: string }): Promise<Buffer>;
};

export type StorageProvider = {
  put(input: { key: string; body: Buffer; contentType: string }): Promise<StoredMedia>;
  read(key: string): Promise<Buffer>;
};

export type RenderProvider = {
  animateStill(input: { imagePath: string; outputPath: string; durationSeconds: number }): Promise<void>;
  render(input: {
    scenes: RenderScene[];
    voicePath: string;
    musicPath: string;
    subtitlePath: string;
    outputPath: string;
    thumbnailPath: string;
  }): Promise<void>;
};
```

- [ ] **Step 4: Implement fake media providers**

Create `src/lib/providers/fakeMedia.ts`. Export deterministic providers returning small fixture buffers and a `createFakePipeline()` factory wired to an in-memory render adapter. The fake video provider returns a stable task ID from `submit()`, returns `Completed` from `getTask()`, and returns fixture bytes from `download()`. The fake render adapter writes `Buffer.from("fake-mp4")` and `Buffer.from("fake-jpg")` through storage so service tests remain fast.

- [ ] **Step 5: Implement stage coordinator**

Create `src/lib/services/pipeline.ts` with:

```ts
export class GenerationPipeline {
  async run(job: GenerationJob) {
    switch (job.stage) {
      case "ResolveScenes":
        return this.resolveScenes(job);
      case "GenerateScenes":
        return this.generateScenes(job);
      case "GenerateVoice":
        return this.generateVoice(job);
      case "Render":
        return this.render(job);
      case "Upload":
        return this.upload(job);
      default:
        throw new Error(`Unsupported generation stage: ${job.stage}`);
    }
  }
}
```

Each private stage must first query persisted assets and return early when its output already exists. A successful stage completes the current job and enqueues exactly one next-stage job in the same transaction. `Upload` stores final URLs, marks the draft `NeedsReview`, and does not enqueue more work.

For Runway scenes, persist `providerTaskId` immediately after `submit()`. A retry must call `getTask(providerTaskId)` before any new `submit()` call.

- [ ] **Step 6: Add worker runner**

Create `src/worker/runner.ts`:

```ts
export class WorkerRunner {
  constructor(
    private readonly jobs: JobRepository,
    private readonly pipeline: GenerationPipeline
  ) {}

  async runOnce(workerId: string) {
    const job = await this.jobs.claimNext(workerId);
    if (!job) return false;
    try {
      await this.pipeline.run(job);
    } catch (error) {
      await this.jobs.retry(job.id, workerId, getErrorCode(error), getErrorMessage(error));
    }
    return true;
  }
}
```

The pipeline stage methods call `JobRepository.completeAndEnqueue()` after persisting their outputs. Add that repository method so completion and next-stage creation occur in one Prisma transaction.

- [ ] **Step 7: Add worker entrypoints**

Create `src/worker/runOnce.ts`:

```ts
const job = await jobs.claimNext(process.env.WORKER_ID ?? "local-worker");
if (job) {
  await runner.run(job);
}
await prisma.$disconnect();
```

Create `src/worker/runLoop.ts`:

```ts
const interval = Number(process.env.WORKER_POLL_INTERVAL_MS ?? "2000");
for (;;) {
  await runOnce();
  await new Promise((resolve) => setTimeout(resolve, interval));
}
```

Keep `runOnce()` in an exported module so tests invoke one cycle without starting an infinite process. Add this test helper:

```ts
async function runWorkerUntilIdle(runner: WorkerRunner) {
  for (let cycle = 0; cycle < 10; cycle += 1) {
    if (!(await runner.runOnce("test-worker"))) return;
  }
  throw new Error("Worker did not become idle after 10 cycles");
}
```

- [ ] **Step 8: Update dashboard component expectation**

In `tests/app/dashboardPage.test.tsx`, replace the old `Generate draft` assertion with `Generate plan` and assert that the page renders duration and visual-source controls.

- [ ] **Step 9: Run tests**

Run:

```bash
npm run test -- tests/services/pipeline.test.ts
```

Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/lib/providers/media.ts src/lib/providers/fakeMedia.ts src/lib/services/pipeline.ts src/worker tests/services/pipeline.test.ts
git commit -m "feat: run fake generation worker pipeline"
```

### Task 9: Add Filesystem Storage And Real FFmpeg Render

**Files:**
- Create: `src/lib/providers/filesystemStorage.ts`
- Create: `src/lib/providers/ffmpegRenderer.ts`
- Create: `src/app/media/[...path]/route.ts`
- Test: `tests/providers/filesystemStorage.test.ts`
- Test: `tests/providers/ffmpegRenderer.test.ts`

- [ ] **Step 1: Write failing filesystem storage test**

```ts
it("stores media under a stable key", async () => {
  const root = await mkdtemp(join(tmpdir(), "content-factory-media-"));
  const storage = new FilesystemStorage(root, "http://127.0.0.1:3000/media");
  const result = await storage.put({ key: "drafts/one/video.mp4", body: Buffer.from("video"), contentType: "video/mp4" });
  expect(result.url).toBe("http://127.0.0.1:3000/media/drafts/one/video.mp4");
  await expect(storage.read("drafts/one/video.mp4")).resolves.toEqual(Buffer.from("video"));
});
```

- [ ] **Step 2: Implement filesystem storage**

Create `src/lib/providers/filesystemStorage.ts`. Resolve every key under the configured root and reject traversal:

```ts
const target = resolve(this.root, input.key);
if (!target.startsWith(`${this.root}${sep}`)) throw new Error("Invalid storage key");
await mkdir(dirname(target), { recursive: true });
await writeFile(target, input.body);
```

- [ ] **Step 3: Write failing FFmpeg integration test**

Create `tests/providers/ffmpegRenderer.test.ts`. Generate two solid-color PNG files and a short WAV fixture with FFmpeg, call `render()`, then run:

```bash
ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 output.mp4
```

Assert the output is `720x1280`.

Run a second probe:

```bash
ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 output.mp4
```

Assert the output is `audio`.

- [ ] **Step 4: Implement FFmpeg renderer**

Create `src/lib/providers/ffmpegRenderer.ts`. Use `spawn()` with argument arrays, never shell-built commands. The renderer must:

1. Animate stills with `zoompan`.
2. Normalize clips to `720:1280`.
3. Concatenate scenes.
4. Mix voice and music with `sidechaincompress`.
5. Burn subtitles with the `subtitles` filter.
6. Render H.264/AAC MP4.
7. Extract one JPEG thumbnail.

- [ ] **Step 5: Add local media route**

Create `src/app/media/[...path]/route.ts` that reads from `MEDIA_LOCAL_ROOT`, validates the resolved path stays below the root, and returns the file with its content type.

- [ ] **Step 6: Run tests**

Run:

```bash
ffmpeg -version
npm run test -- tests/providers/filesystemStorage.test.ts tests/providers/ffmpegRenderer.test.ts
```

Expected: PASS. If FFmpeg is missing, install it before continuing.

- [ ] **Step 7: Commit**

```bash
git add src/lib/providers/filesystemStorage.ts src/lib/providers/ffmpegRenderer.ts src/app/media tests/providers
git commit -m "feat: render vertical videos with ffmpeg"
```

### Task 10: Expose Plan Review And Worker Progress In The UI

**Files:**
- Modify: `src/app/actions/drafts.ts`
- Create: `src/app/actions/contentFormats.ts`
- Create: `src/app/formats/page.tsx`
- Modify: `src/app/drafts/page.tsx`
- Modify: `src/components/AppNav.tsx`
- Modify: `src/components/FormatSelector.tsx`
- Modify: `src/components/DraftCard.tsx`
- Modify: `src/components/StatusPill.tsx`
- Create: `src/components/ContentFormatForm.tsx`
- Create: `src/components/GenerationProgress.tsx`
- Test: `tests/components/FormatSelector.test.tsx`
- Modify: `tests/app/dashboardPage.test.tsx`
- Test: `tests/e2e/content-flow.spec.ts`

- [ ] **Step 1: Write failing component test**

Create `tests/components/FormatSelector.test.tsx`:

```ts
it("submits per-draft duration and visual-source overrides", () => {
  const html = renderToStaticMarkup(<FormatSelector profiles={[profile]} formats={[format]} />);
  expect(html).toContain('name="durationMode"');
  expect(html).toContain('name="visualSourceMode"');
  expect(html).toContain("Generate plan");
});
```

- [ ] **Step 2: Update generation action**

Parse `generatePlanInputSchema` in `generatePlanAction()`, call `orchestrator.generatePlan()`, and revalidate `/drafts` and `/`.

Add `approvePlanAction()` that calls `PlanReviewService.approve()`.

Add `retryGenerationAction()` that resets only the failed generation job to `Pending`.

- [ ] **Step 3: Update form controls**

Add selects to `FormatSelector.tsx`:

```tsx
<select name="durationMode" defaultValue="Standard">
  <option value="Short">Short: up to 15 seconds</option>
  <option value="Standard">Standard: 20-35 seconds</option>
  <option value="Extended">Extended: up to 60 seconds</option>
</select>
<select name="visualSourceMode" defaultValue="AiGenerated">
  <option value="AiGenerated">AI generated</option>
  <option value="BusinessAssets">Business assets only</option>
  <option value="Hybrid">Hybrid</option>
</select>
```

Make `FormatSelector.tsx` a client component. Track `selectedFormatId`, `durationMode`, and `visualSourceMode` in state. When the selected format changes, copy its defaults into both override selects. The user may then edit either override before submitting.

- [ ] **Step 4: Add content-format defaults screen**

Create `src/app/actions/contentFormats.ts` with a validated `saveContentFormatDefaultsAction()` that updates:

```ts
{
  defaultDurationMode: input.defaultDurationMode,
  defaultVisualSourceMode: input.defaultVisualSourceMode,
  musicMood: input.musicMood
}
```

Create `src/components/ContentFormatForm.tsx` and `src/app/formats/page.tsx`. Render one compact form per format with duration, visual-source, and music-mood controls. Add a `Formats` nav item in `src/components/AppNav.tsx`.

- [ ] **Step 5: Add progress component**

Create `src/components/GenerationProgress.tsx`:

```tsx
export function GenerationProgress({ stage, progress, error }: { stage: string; progress: number; error: string }) {
  return (
    <div className="grid gap-2 border-t border-line pt-3 text-sm">
      <div className="flex justify-between"><span>{stage}</span><span>{progress}%</span></div>
      <progress className="w-full" max={100} value={progress} />
      {error ? <div className="text-red-700">{error}</div> : null}
    </div>
  );
}
```

- [ ] **Step 6: Load generation details and update draft card states**

In `src/app/drafts/page.tsx`, include ordered scenes and generation jobs:

```ts
const drafts = await prisma.contentDraft.findMany({
  include: {
    scenes: { orderBy: { order: "asc" } },
    generationJobs: { orderBy: { createdAt: "desc" } }
  },
  orderBy: { updatedAt: "desc" }
});
```

Render:

- `PlanNeedsReview`: script, scenes, `Approve plan`, and `Reject`.
- `Generating`: `GenerationProgress` and `Retry` only when the latest job is failed.
- `NeedsReview`: actual `<video controls src={draft.videoUrl} />`, final `Approve`, and `Reject`.
- `Approved`: existing schedule form.

Add `PlanNeedsReview`, `Generating`, and `NeedsAttention` colors to `StatusPill.tsx`.

- [ ] **Step 7: Update fake-worker E2E**

Update `tests/e2e/content-flow.spec.ts`:

1. Generate plan.
2. Approve plan.
3. Run `npm run worker:once` enough times for queued fake stages.
4. Reload draft page and assert final `NeedsReview`.
5. Approve final video.
6. Schedule and fake-publish.

- [ ] **Step 8: Run tests**

```bash
npm run test
npm run test:e2e
```

Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add src/app/actions src/app/drafts src/app/formats src/components tests
git commit -m "feat: review plans and generation progress"
```

## Checkpoint 3: Live Providers

### Task 11: Add OpenAI Planning And Image Adapters

**Files:**
- Create: `src/lib/providers/openaiPlanning.ts`
- Create: `src/lib/providers/openaiImages.ts`
- Test: `tests/providers/openaiPlanning.test.ts`
- Test: `tests/providers/openaiImages.test.ts`

- [ ] **Step 1: Write mocked HTTP contract tests**

Inject a mocked OpenAI client and assert:

```ts
expect(createResponse).toHaveBeenCalledWith(expect.objectContaining({
  model: "gpt-5.5"
}));
```

Assert the Responses body contains:

```ts
text: {
  format: {
    type: "json_schema",
    name: "content_plan",
    strict: true,
    schema: contentPlanJsonSchema
  }
}
```

For images inject a mocked OpenAI client and assert `client.images.generate()` receives the configured `OPENAI_IMAGE_MODEL`.

- [ ] **Step 2: Implement OpenAI planning**

Create `src/lib/providers/openaiPlanning.ts`. Use the official `openai` SDK:

```ts
import OpenAI from "openai";

const client = new OpenAI({ apiKey });
const response = await client.responses.create({
    model,
    input: [{ role: "user", content: [{ type: "input_text", text: prompt }] }],
    text: { format: { type: "json_schema", name: "content_plan", strict: true, schema: contentPlanJsonSchema } }
});
```

Parse `output_text` and validate it with Zod before returning `PlannedDraftPayload`.

- [ ] **Step 3: Implement OpenAI fallback images**

Create `src/lib/providers/openaiImages.ts`. Use:

```ts
const response = await client.images.generate({
  model: process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-2",
  prompt,
  size: "1024x1536"
});
const image = response.data?.[0]?.b64_json;
if (!image) throw new Error("OpenAI image response did not contain image bytes");
return Buffer.from(image, "base64");
```

- [ ] **Step 4: Run contract tests**

```bash
npm run test -- tests/providers/openaiPlanning.test.ts tests/providers/openaiImages.test.ts
```

Expected: PASS without paid API requests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/providers/openaiPlanning.ts src/lib/providers/openaiImages.ts tests/providers
git commit -m "feat: add openai planning and image adapters"
```

### Task 12: Add Runway Video Adapter With Fallback Signal

**Files:**
- Create: `src/lib/providers/runwayVideo.ts`
- Test: `tests/providers/runwayVideo.test.ts`

- [ ] **Step 1: Write mocked SDK tests**

Test success and task failure:

```ts
it("submits a vertical Gen-4.5 video scene", async () => {
  await provider.submit({ prompt: "product close-up", durationSeconds: 5 });
  expect(create).toHaveBeenCalledWith({
    model: "gen4.5",
    promptText: "product close-up",
    ratio: "720:1280",
    duration: 5
  });
});
```

```ts
it("returns failed task status without resubmitting", async () => {
  await expect(provider.getTask("task-one")).resolves.toEqual({
    status: "Failed",
    errorMessage: "generation failed"
  });
});
```

- [ ] **Step 2: Implement adapter**

Create `src/lib/providers/runwayVideo.ts`. Instantiate `RunwayML` with `RUNWAYML_API_SECRET`.

- `submit()` calls:

```ts
const task = await client.imageToVideo.create({
  model: process.env.RUNWAY_VIDEO_MODEL ?? "gen4.5",
  promptText: input.prompt,
  ratio: "720:1280",
  duration: input.durationSeconds
});
return { taskId: task.id };
```

It returns without waiting.
- `getTask()` calls `client.tasks.retrieve(taskId)` and maps provider statuses to `Pending`, `Completed`, or `Failed`.
- `download()` fetches the completed output URL and returns its bytes.

Use `model: process.env.RUNWAY_VIDEO_MODEL ?? "gen4.5"` and vertical `ratio: "720:1280"`.

- [ ] **Step 3: Run tests**

```bash
npm run test -- tests/providers/runwayVideo.test.ts
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/lib/providers/runwayVideo.ts tests/providers/runwayVideo.test.ts
git commit -m "feat: add runway video adapter"
```

### Task 13: Add ElevenLabs Voice, Music Selection, And S3 Storage

**Files:**
- Create: `src/lib/providers/elevenLabsVoice.ts`
- Create: `src/lib/providers/musicLibrary.ts`
- Create: `src/lib/providers/s3Storage.ts`
- Test: `tests/providers/elevenLabsVoice.test.ts`
- Test: `tests/providers/musicLibrary.test.ts`
- Test: `tests/providers/s3Storage.test.ts`

- [ ] **Step 1: Write ElevenLabs HTTP contract test**

Assert:

```ts
expect(fetch).toHaveBeenCalledWith(
  "https://api.elevenlabs.io/v1/text-to-speech/demo-voice",
  expect.objectContaining({
    method: "POST",
    headers: expect.objectContaining({ "xi-api-key": "test-key" })
  })
);
```

- [ ] **Step 2: Implement ElevenLabs voice**

Create `src/lib/providers/elevenLabsVoice.ts`. POST:

```ts
{
  text,
  model_id: process.env.ELEVENLABS_MODEL_ID ?? "eleven_multilingual_v2"
}
```

Return the MP3 response bytes.

- [ ] **Step 3: Implement mood-based music selection**

Create `src/lib/providers/musicLibrary.ts`:

```ts
export class MusicLibrary {
  constructor(private readonly repository: ContentRepository) {}
  async select(mood: string) {
    return this.repository.findMusicTrackByMood(mood);
  }
}
```

Test that an `Energetic` format selects the seeded energetic track.

- [ ] **Step 4: Implement S3-compatible storage**

Create `src/lib/providers/s3Storage.ts`. Use `S3Client` and `PutObjectCommand`:

```ts
await this.client.send(new PutObjectCommand({
  Bucket: this.bucket,
  Key: input.key,
  Body: input.body,
  ContentType: input.contentType
}));
return { storageKey: input.key, url: `${this.publicBaseUrl}/${input.key}`, contentType: input.contentType };
```

Add `GetObjectCommand` for `read()`.

- [ ] **Step 5: Run tests**

```bash
npm run test -- tests/providers/elevenLabsVoice.test.ts tests/providers/musicLibrary.test.ts tests/providers/s3Storage.test.ts
```

Expected: PASS.

- [ ] **Step 6: Add live provider environment names**

Append to `.env.example`:

```bash
OPENAI_API_KEY=""
OPENAI_TEXT_MODEL="gpt-5.5"
OPENAI_IMAGE_MODEL="gpt-image-2"
RUNWAYML_API_SECRET=""
RUNWAY_VIDEO_MODEL="gen4.5"
ELEVENLABS_API_KEY=""
ELEVENLABS_MODEL_ID="eleven_multilingual_v2"
S3_ENDPOINT=""
S3_REGION="auto"
S3_BUCKET=""
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""
S3_PUBLIC_BASE_URL=""
```

- [ ] **Step 7: Commit**

```bash
git add .env.example src/lib/providers/elevenLabsVoice.ts src/lib/providers/musicLibrary.ts src/lib/providers/s3Storage.ts tests/providers
git commit -m "feat: add voice music and s3 adapters"
```

### Task 14: Wire Live Providers And Scene Fallback

**Files:**
- Create: `src/lib/providers/providerFactory.ts`
- Modify: `src/lib/services/pipeline.ts`
- Modify: `src/app/actions/drafts.ts`
- Modify: `src/worker/runOnce.ts`
- Test: `tests/services/pipelineFallback.test.ts`

- [ ] **Step 1: Write failing fallback test**

```ts
it("falls back to an animated image after Runway retry exhaustion", async () => {
  const draft = await createGeneratingDraftFixture();
  const pipeline = createPipeline({
    video: failedTaskVideoProvider,
    image: successfulImageProvider,
    render: recordingRenderProvider
  });

  await runWorkerUntilIdle(pipeline);

  expect(recordingRenderProvider.animateStill).toHaveBeenCalled();
  await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
    status: "NeedsReview"
  });
});

it("reuses rendered media when upload retries", async () => {
  const draft = await createGeneratingDraftFixture();
  const render = recordingRenderProvider();
  const storage = failFirstUploadStorageProvider();
  const pipeline = createPipeline({ render, storage });

  await runWorkerUntilIdle(pipeline);
  await retryFailedUploadJob(draft.id);
  await runWorkerUntilIdle(pipeline);

  expect(render.render).toHaveBeenCalledTimes(1);
  await expect(prisma.contentDraft.findUniqueOrThrow({ where: { id: draft.id } })).resolves.toMatchObject({
    status: "NeedsReview"
  });
});
```

- [ ] **Step 2: Run test to verify RED**

```bash
npm run test -- tests/services/pipelineFallback.test.ts
```

Expected: FAIL because scene fallback is not wired.

- [ ] **Step 3: Add provider factory**

Create `src/lib/providers/providerFactory.ts`. Return fake planning and media providers when `MEDIA_PROVIDER_MODE=fake`; otherwise construct OpenAI planning, OpenAI images, Runway, ElevenLabs, S3 storage, music, and FFmpeg providers from environment variables. Update `src/app/actions/drafts.ts` and `src/worker/runOnce.ts` to use this factory.

- [ ] **Step 4: Add idempotent fallback**

In `pipeline.ts`, for each motion scene:

1. Reuse an existing completed selected asset.
2. Reuse the persisted provider task ID and poll Runway status before submitting a task.
3. Submit a Runway task only when the scene has no persisted provider task ID.
4. On failed task exhaustion, generate one OpenAI image.
5. Persist the fallback image asset.
6. Call `animateStill()`.
7. Persist the animated clip as the selected scene asset.

Do not fallback for business-assets-only mode.

- [ ] **Step 5: Run tests**

```bash
npm run test -- tests/services/pipelineFallback.test.ts tests/services/pipeline.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/actions/drafts.ts src/worker/runOnce.ts src/lib/providers/providerFactory.ts src/lib/services/pipeline.ts tests/services
git commit -m "feat: fall back to animated ai scenes"
```

## Checkpoint 4: Business Assets And Handoff

### Task 15: Add Business Asset Upload And Resolution Modes

**Files:**
- Create: `src/app/actions/businessAssets.ts`
- Create: `src/components/BusinessAssetForm.tsx`
- Modify: `src/app/profiles/page.tsx`
- Modify: `src/lib/repositories/contentRepository.ts`
- Create: `src/lib/services/sceneResolver.ts`
- Test: `tests/services/sceneResolver.test.ts`

- [ ] **Step 1: Write resolver tests**

```ts
it("blocks business-assets-only mode when matching uploads are missing", async () => {
  await expect(resolver.resolve({ mode: "BusinessAssets", scenes, assets: [] })).rejects.toMatchObject({
    code: "BUSINESS_ASSETS_MISSING"
  });
});

it("uses uploads first and generates missing scenes in hybrid mode", async () => {
  expect(await resolver.resolve({ mode: "Hybrid", scenes, assets: [uploadedProductVideo] })).toEqual([
    expect.objectContaining({ source: "BusinessAsset" }),
    expect.objectContaining({ source: "Generate" })
  ]);
});
```

- [ ] **Step 2: Implement resolver**

Create `src/lib/services/sceneResolver.ts`. Match scene `assetTags` against uploaded tags:

- `AiGenerated`: all scenes resolve to `Generate`.
- `BusinessAssets`: every scene must resolve to a matching business asset.
- `Hybrid`: matching assets resolve to `BusinessAsset`; missing scenes resolve to `Generate`.

- [ ] **Step 3: Add upload action**

Create `src/app/actions/businessAssets.ts`. Validate:

- MIME type is `image/jpeg`, `image/png`, or `video/mp4`.
- File size is at most 50 MB.
- At least one normalized tag is provided.

Upload through `StorageProvider`, then persist `BusinessAsset`.

- [ ] **Step 4: Add profile asset form**

Create `BusinessAssetForm.tsx` with file input, comma-separated tags, and upload button. Render the existing asset list under the business profile form.

- [ ] **Step 5: Wire resolver into pipeline**

Call `SceneResolver.resolve()` before generation. For insufficient business assets, mark the draft `NeedsAttention` and store the actionable message.

- [ ] **Step 6: Run tests**

```bash
npm run test -- tests/services/sceneResolver.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/app/actions/businessAssets.ts src/components/BusinessAssetForm.tsx src/app/profiles/page.tsx src/lib/repositories/contentRepository.ts src/lib/services/sceneResolver.ts tests/services/sceneResolver.test.ts
git commit -m "feat: support business and hybrid scene assets"
```

### Task 16: Add Full Browser Flow And Manual Smoke Script

**Files:**
- Modify: `tests/e2e/content-flow.spec.ts`
- Create: `scripts/smoke-real-generation.ts`
- Modify: `README.md`
- Modify: `.env.example`

- [ ] **Step 1: Update E2E flow**

Verify:

1. Generate a plan with `Standard` and `AiGenerated`.
2. Approve plan.
3. Run fake worker until final MP4 exists.
4. Preview final MP4.
5. Approve final video.
6. Schedule.
7. Fake-publish to selected platforms.
8. Upload one business asset.
9. Generate a hybrid plan and verify it reaches plan review.

- [ ] **Step 2: Add explicit paid smoke script**

Create `scripts/smoke-real-generation.ts`. It must:

1. Exit unless `MEDIA_PROVIDER_MODE=live`.
2. Print the selected OpenAI, Runway, ElevenLabs, and storage configuration names without printing secrets.
3. Create one `Short` AI-generated plan.
4. Approve plan.
5. Run worker cycles until final review or failure.
6. Print final draft ID and MP4 URL.

- [ ] **Step 3: Document local run**

Update `README.md` with:

```bash
npm run db:up
copy .env.example .env
npm run db:migrate -- --name init
npm run db:seed
npm run dev
npm run worker:dev
```

Document FFmpeg requirement, `MEDIA_PROVIDER_MODE=fake` for free local development, and the explicit opt-in command:

```bash
npm run smoke:real
```

- [ ] **Step 4: Run complete automated verification**

```bash
npm run test
npm run lint
npx tsc --noEmit --pretty false
npm run build
npm run test:e2e
git status --short
```

Expected: all tests pass, lint and typecheck are clean, build succeeds, E2E passes, and only intentional files are changed.

- [ ] **Step 5: Run one paid smoke generation only after credentials are configured**

```bash
$env:MEDIA_PROVIDER_MODE="live"
npm run smoke:real
```

Expected: the script prints a final MP4 URL and the draft status is `NeedsReview`.

- [ ] **Step 6: Commit**

```bash
git add README.md .env.example tests/e2e/content-flow.spec.ts scripts/smoke-real-generation.ts
git commit -m "docs: add real generation smoke workflow"
```

## Final Verification Checklist

- [ ] `npm run test`
- [ ] `npm run lint`
- [ ] `npx tsc --noEmit --pretty false`
- [ ] `npm run build`
- [ ] `npm run test:e2e`
- [ ] One explicit `MEDIA_PROVIDER_MODE=live npm run smoke:real` run after credentials are configured.
- [ ] Review that no provider secret is committed or rendered into browser HTML.
- [ ] Review that plan approval is required before Runway and ElevenLabs calls.
- [ ] Review that final approval is required before scheduling and publishing.
- [ ] Review that render and upload retries reuse persisted artifacts.
- [ ] Review that business-assets-only mode never generates AI visual filler.

## Self-Review Notes

- Spec coverage: Postgres polling, storage, FFmpeg, Runway, OpenAI text/images, ElevenLabs, licensed music, three duration modes, three source modes, two approval gates, retries, progress, business uploads, E2E, and paid smoke verification are mapped to tasks.
- Delivery sequence: Checkpoint 2 provides a working fake-provider MP4 path before paid adapters are enabled.
- Type consistency: The plan uses `durationMode`, `visualSourceMode`, `PlanNeedsReview`, `NeedsReview`, `GenerationJob.stage`, and `StorageProvider` consistently.
- Deferred by design: avatars, voice cloning, Redis, cloud queues, analytics, autonomous trend research, and multi-user roles.
