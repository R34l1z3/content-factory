# AI Content Agent MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first working vertical slice of Content Factory: configure a business profile, generate an AI video draft through fake providers, require human approval, schedule it, and publish through fake Instagram/TikTok/YouTube connectors.

**Architecture:** Use a Next.js TypeScript app with a small server-side domain layer, Prisma SQLite persistence, provider interfaces, fake adapters, and a utility-first admin UI. The MVP keeps live platform APIs behind connector interfaces and proves the full product workflow with deterministic fake generation and publishing.

**Tech Stack:** Next.js App Router, React, TypeScript, Prisma with SQLite, Zod, Vitest, Testing Library, Playwright, Tailwind CSS.

---

## Source Spec

- `docs/superpowers/specs/2026-05-23-ai-content-agent-design.md`

## File Structure

- Create: `package.json` - scripts and dependencies for the web app, tests, Prisma, and Playwright.
- Create: `tsconfig.json` - strict TypeScript configuration.
- Create: `next.config.mjs` - Next.js configuration.
- Create: `postcss.config.mjs` - Tailwind PostCSS setup.
- Create: `tailwind.config.ts` - Tailwind content scanning and theme tokens.
- Create: `vitest.config.ts` - Vitest config for unit and component tests.
- Create: `playwright.config.ts` - E2E config for the local Next.js app.
- Create: `.gitignore` - ignore build output, dependencies, env files, and SQLite local data.
- Create: `.env.example` - local database connection template.
- Create: `prisma/schema.prisma` - relational data model.
- Create: `prisma/seed.ts` - seed workspace, formats, and a sample profile.
- Create: `src/app/layout.tsx` - app shell root layout.
- Create: `src/app/page.tsx` - dashboard entry screen.
- Create: `src/app/globals.css` - Tailwind base styles and app surface styling.
- Create: `src/app/actions/businessProfiles.ts` - server actions for profile create/update.
- Create: `src/app/actions/drafts.ts` - server actions for generation, approval, scheduling, and publishing.
- Create: `src/app/profiles/page.tsx` - business profile management screen.
- Create: `src/app/drafts/page.tsx` - draft review queue screen.
- Create: `src/app/schedule/page.tsx` - schedule and publish status screen.
- Create: `src/components/AppNav.tsx` - top navigation.
- Create: `src/components/ProfileForm.tsx` - business profile form.
- Create: `src/components/FormatSelector.tsx` - content format selection.
- Create: `src/components/DraftCard.tsx` - draft preview, metadata editor, review controls.
- Create: `src/components/StatusPill.tsx` - stable status display.
- Create: `src/lib/db.ts` - Prisma client singleton.
- Create: `src/lib/domain/types.ts` - domain enums, payload types, and platform constants.
- Create: `src/lib/domain/stateMachine.ts` - draft state transition guards.
- Create: `src/lib/domain/validation.ts` - Zod schemas for profile, generation, review, and schedule inputs.
- Create: `src/lib/providers/generation.ts` - generation provider interfaces.
- Create: `src/lib/providers/fakeGeneration.ts` - deterministic fake AI generation.
- Create: `src/lib/providers/publishing.ts` - publishing connector interface.
- Create: `src/lib/providers/fakePublishing.ts` - fake platform publishing connectors.
- Create: `src/lib/services/orchestrator.ts` - content generation workflow.
- Create: `src/lib/services/review.ts` - approve, reject, and metadata edit workflow.
- Create: `src/lib/services/scheduling.ts` - schedule and publish workflow.
- Create: `src/lib/repositories/contentRepository.ts` - database access used by services.
- Create: `src/lib/repositories/testFactory.ts` - test data helpers.
- Create: `tests/domain/stateMachine.test.ts` - approval gate tests.
- Create: `tests/providers/fakeGeneration.test.ts` - deterministic provider tests.
- Create: `tests/services/orchestrator.test.ts` - generation workflow tests.
- Create: `tests/services/reviewScheduling.test.ts` - approval, scheduling, and publishing tests.
- Create: `tests/e2e/content-flow.spec.ts` - browser flow from profile to fake publish.

## Task 1: Scaffold Project And Tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.mjs`
- Create: `postcss.config.mjs`
- Create: `tailwind.config.ts`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `.gitignore`

- [ ] **Step 1: Create package scripts and dependencies**

Create `package.json`:

```json
{
  "name": "content-factory",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:seed": "tsx prisma/seed.ts",
    "verify": "npm run test && npm run build"
  },
  "dependencies": {
    "@prisma/client": "^5.22.0",
    "clsx": "^2.1.1",
    "lucide-react": "^0.468.0",
    "next": "^15.0.3",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@playwright/test": "^1.49.0",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@types/node": "^22.10.1",
    "@types/react": "^19.0.1",
    "@types/react-dom": "^19.0.2",
    "autoprefixer": "^10.4.20",
    "eslint": "^9.16.0",
    "eslint-config-next": "^15.0.3",
    "postcss": "^8.4.49",
    "prisma": "^5.22.0",
    "tailwindcss": "^3.4.16",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 2: Create TypeScript and framework config files**

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

Create `next.config.mjs`:

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    typedRoutes: true
  }
};

export default nextConfig;
```

Create `postcss.config.mjs`:

```js
const config = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {}
  }
};

export default config;
```

Create `tailwind.config.ts`:

```ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17201a",
        paper: "#f8faf7",
        line: "#d9e3d3",
        accent: "#2f7d57",
        caution: "#9a5b12"
      }
    }
  },
  plugins: []
};

export default config;
```

- [ ] **Step 3: Create test configs**

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"]
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  }
});
```

Create `playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry"
  },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: true,
    timeout: 120_000
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ]
});
```

- [ ] **Step 4: Create `.gitignore`**

Create `.gitignore`:

```gitignore
node_modules
.next
out
coverage
playwright-report
test-results
.env
.env.local
*.db
*.db-journal
```

- [ ] **Step 5: Create local environment template**

Create `.env.example`:

```bash
DATABASE_URL="file:./dev.db"
```

- [ ] **Step 6: Install dependencies**

Run:

```bash
npm install
```

Expected: dependencies install and `package-lock.json` is created.

- [ ] **Step 7: Commit scaffold**

Run:

```bash
git add package.json package-lock.json tsconfig.json next.config.mjs postcss.config.mjs tailwind.config.ts vitest.config.ts playwright.config.ts .gitignore .env.example
git commit -m "chore: scaffold content factory app"
```

Expected: commit succeeds.

## Task 2: Domain Types And State Machine

**Files:**
- Create: `src/lib/domain/types.ts`
- Create: `src/lib/domain/stateMachine.ts`
- Create: `tests/domain/stateMachine.test.ts`

- [ ] **Step 1: Write failing state machine tests**

Create `tests/domain/stateMachine.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { assertCanPublish, canSchedule, nextStatusAfterApproval } from "@/lib/domain/stateMachine";

describe("content draft state machine", () => {
  it("blocks publishing until a draft is approved or scheduled", () => {
    expect(() => assertCanPublish("NeedsReview")).toThrow("Draft must be approved before publishing");
    expect(() => assertCanPublish("Rejected")).toThrow("Draft must be approved before publishing");
  });

  it("allows approved and scheduled drafts to move toward publishing", () => {
    expect(() => assertCanPublish("Approved")).not.toThrow();
    expect(() => assertCanPublish("Scheduled")).not.toThrow();
  });

  it("only schedules approved drafts", () => {
    expect(canSchedule("NeedsReview")).toBe(false);
    expect(canSchedule("Approved")).toBe(true);
  });

  it("records approval as the Approved status", () => {
    expect(nextStatusAfterApproval("NeedsReview")).toBe("Approved");
    expect(() => nextStatusAfterApproval("Generating")).toThrow("Only drafts needing review can be approved");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm run test -- tests/domain/stateMachine.test.ts
```

Expected: FAIL because `@/lib/domain/stateMachine` does not exist.

- [ ] **Step 3: Add shared domain types**

Create `src/lib/domain/types.ts`:

```ts
export const platforms = ["Instagram", "TikTok", "YouTube"] as const;
export type Platform = (typeof platforms)[number];

export const draftStatuses = [
  "Idea",
  "Generating",
  "NeedsReview",
  "Approved",
  "Scheduled",
  "Publishing",
  "Published",
  "Rejected",
  "Failed",
  "NeedsAttention"
] as const;
export type DraftStatus = (typeof draftStatuses)[number];

export type PlatformCaption = {
  platform: Platform;
  title: string;
  description: string;
  hashtags: string[];
  callToAction: string;
};

export type GeneratedDraftPayload = {
  idea: string;
  script: string;
  shotPlan: string[];
  visualPrompt: string;
  voiceoverText: string;
  subtitleText: string;
  videoUrl: string;
  thumbnailUrl: string;
  captions: PlatformCaption[];
};
```

- [ ] **Step 4: Add state transition guards**

Create `src/lib/domain/stateMachine.ts`:

```ts
import type { DraftStatus } from "./types";

export function canSchedule(status: DraftStatus): boolean {
  return status === "Approved";
}

export function assertCanPublish(status: DraftStatus): void {
  if (status !== "Approved" && status !== "Scheduled") {
    throw new Error("Draft must be approved before publishing");
  }
}

export function nextStatusAfterApproval(status: DraftStatus): DraftStatus {
  if (status !== "NeedsReview") {
    throw new Error("Only drafts needing review can be approved");
  }

  return "Approved";
}

export function nextStatusAfterRejection(status: DraftStatus): DraftStatus {
  if (status !== "NeedsReview" && status !== "Approved") {
    throw new Error("Only reviewable drafts can be rejected");
  }

  return "Rejected";
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run:

```bash
npm run test -- tests/domain/stateMachine.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit domain state machine**

Run:

```bash
git add src/lib/domain/types.ts src/lib/domain/stateMachine.ts tests/domain/stateMachine.test.ts
git commit -m "feat: add content draft state machine"
```

Expected: commit succeeds.

## Task 3: Prisma Data Model And Seed

**Files:**
- Create: `prisma/schema.prisma`
- Create: `prisma/seed.ts`
- Create: `src/lib/db.ts`

- [ ] **Step 1: Add Prisma schema**

Create `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Workspace {
  id               String            @id @default(cuid())
  name             String
  createdAt        DateTime          @default(now())
  businessProfiles BusinessProfile[]
  contentFormats   ContentFormat[]
  drafts           ContentDraft[]
  scheduledPosts   ScheduledPost[]
}

model BusinessProfile {
  id               String         @id @default(cuid())
  workspaceId      String
  workspace        Workspace      @relation(fields: [workspaceId], references: [id])
  name             String
  description      String
  industry         String
  targetAudience   String
  geography        String
  language         String
  products         String
  toneOfVoice      String
  visualStyle      String
  callToAction     String
  restrictedTopics String
  createdAt        DateTime       @default(now())
  updatedAt        DateTime       @updatedAt
  drafts           ContentDraft[]
}

model ContentFormat {
  id             String         @id @default(cuid())
  workspaceId    String
  workspace      Workspace      @relation(fields: [workspaceId], references: [id])
  name           String
  description    String
  hookStyle      String
  durationRange  String
  ctaStyle       String
  platforms      String
  drafts         ContentDraft[]
}

model ContentDraft {
  id                String           @id @default(cuid())
  workspaceId       String
  workspace         Workspace        @relation(fields: [workspaceId], references: [id])
  businessProfileId String
  businessProfile   BusinessProfile  @relation(fields: [businessProfileId], references: [id])
  contentFormatId   String
  contentFormat     ContentFormat    @relation(fields: [contentFormatId], references: [id])
  status            String
  idea              String
  script            String
  shotPlanJson      String
  visualPrompt      String
  voiceoverText     String
  subtitleText      String
  videoUrl          String
  thumbnailUrl      String
  captionsJson      String
  createdAt         DateTime         @default(now())
  updatedAt         DateTime         @updatedAt
  reviewDecisions   ReviewDecision[]
  scheduledPosts    ScheduledPost[]
  publishAttempts   PublishAttempt[]
  generationJobs    GenerationJob[]
}

model ReviewDecision {
  id        String       @id @default(cuid())
  draftId   String
  draft     ContentDraft @relation(fields: [draftId], references: [id])
  decision  String
  note      String
  createdAt DateTime     @default(now())
}

model ScheduledPost {
  id          String       @id @default(cuid())
  workspaceId String
  workspace   Workspace    @relation(fields: [workspaceId], references: [id])
  draftId     String
  draft       ContentDraft @relation(fields: [draftId], references: [id])
  platforms   String
  scheduledAt DateTime
  status      String
  createdAt   DateTime     @default(now())
}

model PublishAttempt {
  id             String       @id @default(cuid())
  draftId         String
  draft           ContentDraft @relation(fields: [draftId], references: [id])
  platform        String
  status          String
  externalPostId  String
  errorMessage    String
  createdAt       DateTime     @default(now())
}

model GenerationJob {
  id          String       @id @default(cuid())
  draftId     String?
  draft       ContentDraft? @relation(fields: [draftId], references: [id])
  kind        String
  status      String
  errorMessage String
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
}
```

- [ ] **Step 2: Add Prisma client singleton**

Create `src/lib/db.ts`:

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["error", "warn"]
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

- [ ] **Step 3: Add seed data**

Create `prisma/seed.ts`:

```ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const workspace = await prisma.workspace.upsert({
    where: { id: "demo-workspace" },
    update: {},
    create: { id: "demo-workspace", name: "Demo Workspace" }
  });

  await prisma.contentFormat.upsert({
    where: { id: "format-educational-short" },
    update: {},
    create: {
        id: "format-educational-short",
        workspaceId: workspace.id,
        name: "Educational short",
        description: "Teach one useful idea in a concise vertical video.",
        hookStyle: "Start with a clear practical problem.",
        durationRange: "25-45 seconds",
        ctaStyle: "Invite the viewer to save the post.",
        platforms: "Instagram,TikTok,YouTube"
      }
  });

  await prisma.contentFormat.upsert({
    where: { id: "format-promotional-short" },
    update: {},
    create: {
        id: "format-promotional-short",
        workspaceId: workspace.id,
        name: "Promotional short",
        description: "Present one offer without sounding like a hard sell.",
        hookStyle: "Lead with a result or transformation.",
        durationRange: "20-40 seconds",
        ctaStyle: "Invite the viewer to book or message.",
        platforms: "Instagram,TikTok,YouTube"
      }
  });

  await prisma.contentFormat.upsert({
    where: { id: "format-faq-objection" },
    update: {},
    create: {
        id: "format-faq-objection",
        workspaceId: workspace.id,
        name: "FAQ objection handling",
        description: "Answer one common buying objection.",
        hookStyle: "Quote the objection directly.",
        durationRange: "20-35 seconds",
        ctaStyle: "Invite the viewer to ask a follow-up question.",
        platforms: "Instagram,TikTok,YouTube"
      }
  });

  await prisma.businessProfile.upsert({
    where: { id: "demo-profile" },
    update: {},
    create: {
      id: "demo-profile",
      workspaceId: workspace.id,
      name: "Urban Fit Studio",
      description: "Boutique fitness studio for busy professionals.",
      industry: "Fitness",
      targetAudience: "Professionals aged 25-40 who want efficient training.",
      geography: "Local city audience",
      language: "English",
      products: "Personal training, group classes, nutrition check-ins",
      toneOfVoice: "Direct, encouraging, expert",
      visualStyle: "Clean gym footage, energetic pacing, bold captions",
      callToAction: "Book a trial class",
      restrictedTopics: "No medical claims, no body shaming"
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
```

- [ ] **Step 4: Create `.env` for local SQLite**

Create `.env`:

```bash
DATABASE_URL="file:./dev.db"
```

- [ ] **Step 5: Generate and migrate the database**

Run:

```bash
npm run db:migrate -- --name init
npm run db:seed
```

Expected: Prisma creates `prisma/dev.db`, generates the client, and seeds demo data.

- [ ] **Step 6: Commit data model**

Run:

```bash
git add prisma/schema.prisma prisma/seed.ts src/lib/db.ts
git commit -m "feat: add prisma content model"
```

Expected: commit succeeds.

## Task 4: Validation Schemas

**Files:**
- Create: `src/lib/domain/validation.ts`
- Create: `tests/domain/validation.test.ts`

- [ ] **Step 1: Write failing validation tests**

Create `tests/domain/validation.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { businessProfileInputSchema, scheduleInputSchema } from "@/lib/domain/validation";

describe("input validation", () => {
  it("requires the business profile fields used by the agent", () => {
    const result = businessProfileInputSchema.safeParse({ name: "Only a name" });
    expect(result.success).toBe(false);
  });

  it("accepts a complete business profile", () => {
    const result = businessProfileInputSchema.safeParse({
      name: "Urban Fit Studio",
      description: "Boutique fitness studio",
      industry: "Fitness",
      targetAudience: "Busy professionals",
      geography: "Moscow",
      language: "English",
      products: "Classes and coaching",
      toneOfVoice: "Direct and helpful",
      visualStyle: "Bright, kinetic, clean",
      callToAction: "Book a trial class",
      restrictedTopics: "No medical claims"
    });

    expect(result.success).toBe(true);
  });

  it("requires at least one target platform for scheduling", () => {
    const result = scheduleInputSchema.safeParse({
      draftId: "draft-1",
      platforms: [],
      scheduledAt: new Date().toISOString()
    });

    expect(result.success).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm run test -- tests/domain/validation.test.ts
```

Expected: FAIL because `validation.ts` does not exist.

- [ ] **Step 3: Add validation schemas**

Create `src/lib/domain/validation.ts`:

```ts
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
```

- [ ] **Step 4: Run validation tests**

Run:

```bash
npm run test -- tests/domain/validation.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit validation**

Run:

```bash
git add src/lib/domain/validation.ts tests/domain/validation.test.ts
git commit -m "feat: validate content factory inputs"
```

Expected: commit succeeds.

## Task 5: Generation Provider Interfaces And Fake Adapter

**Files:**
- Create: `src/lib/providers/generation.ts`
- Create: `src/lib/providers/fakeGeneration.ts`
- Create: `tests/providers/fakeGeneration.test.ts`

- [ ] **Step 1: Write failing fake generation tests**

Create `tests/providers/fakeGeneration.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";

describe("fake generation provider", () => {
  it("generates a complete short-video package", async () => {
    const result = await fakeGenerationProvider.generateDraft({
      businessName: "Urban Fit Studio",
      industry: "Fitness",
      targetAudience: "Busy professionals",
      toneOfVoice: "Direct and helpful",
      visualStyle: "Bright gym footage",
      callToAction: "Book a trial class",
      restrictedTopics: "No medical claims",
      formatName: "Educational short",
      formatDescription: "Teach one useful idea"
    });

    expect(result.idea).toContain("Urban Fit Studio");
    expect(result.script.length).toBeGreaterThan(40);
    expect(result.shotPlan).toHaveLength(4);
    expect(result.videoUrl).toContain("/sample-vertical-video.mp4");
    expect(result.captions.map((caption) => caption.platform)).toEqual(["Instagram", "TikTok", "YouTube"]);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm run test -- tests/providers/fakeGeneration.test.ts
```

Expected: FAIL because `fakeGeneration.ts` does not exist.

- [ ] **Step 3: Add generation provider interface**

Create `src/lib/providers/generation.ts`:

```ts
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
```

- [ ] **Step 4: Add deterministic fake generation adapter**

Create `src/lib/providers/fakeGeneration.ts`:

```ts
import type { GenerationProvider } from "./generation";

export const fakeGenerationProvider: GenerationProvider = {
  async generateDraft(request) {
    const idea = `${request.businessName}: ${request.formatName} for ${request.targetAudience}`;
    const hook = `Most ${request.targetAudience} miss one simple ${request.industry.toLowerCase()} habit.`;

    return {
      idea,
      script: [
        hook,
        `Show the problem in one quick scene, then demonstrate the fix using ${request.visualStyle}.`,
        `Keep the tone ${request.toneOfVoice.toLowerCase()} and avoid: ${request.restrictedTopics}.`,
        `Close with: ${request.callToAction}.`
      ].join(" "),
      shotPlan: [
        "0-3s: bold hook text over vertical motion footage",
        "3-12s: show the common mistake",
        "12-28s: show the better approach step by step",
        "28-35s: end card with CTA"
      ],
      visualPrompt: `${request.visualStyle}, vertical 9:16 short-form video, modern social captions, business: ${request.businessName}`,
      voiceoverText: `${hook} Here is the faster way to fix it. Watch the movement, repeat the pattern, and start small today.`,
      subtitleText: `${hook}\nHere is the faster way to fix it.\nStart small today.`,
      videoUrl: "/sample-vertical-video.mp4",
      thumbnailUrl: "/sample-thumbnail.jpg",
      captions: [
        {
          platform: "Instagram",
          title: idea,
          description: `${hook} Save this for your next session.`,
          hashtags: ["#reels", "#smallbusiness", "#fitness"],
          callToAction: request.callToAction
        },
        {
          platform: "TikTok",
          title: idea,
          description: `${hook} Try this today.`,
          hashtags: ["#tiktoktips", "#learnontiktok", "#fitness"],
          callToAction: request.callToAction
        },
        {
          platform: "YouTube",
          title: `${request.businessName} | ${request.formatName}`,
          description: `${hook} ${request.callToAction}.`,
          hashtags: ["#Shorts", "#FitnessTips", "#Business"],
          callToAction: request.callToAction
        }
      ]
    };
  }
};
```

- [ ] **Step 5: Run fake generation tests**

Run:

```bash
npm run test -- tests/providers/fakeGeneration.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit generation provider**

Run:

```bash
git add src/lib/providers/generation.ts src/lib/providers/fakeGeneration.ts tests/providers/fakeGeneration.test.ts
git commit -m "feat: add fake generation provider"
```

Expected: commit succeeds.

## Task 6: Repository And Orchestrator

**Files:**
- Create: `src/lib/repositories/contentRepository.ts`
- Create: `src/lib/repositories/testFactory.ts`
- Create: `src/lib/services/orchestrator.ts`
- Create: `tests/services/orchestrator.test.ts`

- [ ] **Step 1: Write failing orchestrator test**

Create `tests/services/orchestrator.test.ts`:

```ts
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { ContentRepository } from "@/lib/repositories/contentRepository";
import { seedTestWorkspace } from "@/lib/repositories/testFactory";
import { ContentOrchestrator } from "@/lib/services/orchestrator";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";

describe("content orchestrator", () => {
  beforeEach(async () => {
    await prisma.publishAttempt.deleteMany();
    await prisma.scheduledPost.deleteMany();
    await prisma.reviewDecision.deleteMany();
    await prisma.generationJob.deleteMany();
    await prisma.contentDraft.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.contentFormat.deleteMany();
    await prisma.workspace.deleteMany();
  });

  it("creates a generated draft that requires review", async () => {
    const seed = await seedTestWorkspace();
    const orchestrator = new ContentOrchestrator(new ContentRepository(), fakeGenerationProvider);

    const draft = await orchestrator.generateDraft({
      businessProfileId: seed.profile.id,
      contentFormatId: seed.format.id
    });

    expect(draft.status).toBe("NeedsReview");
    expect(draft.idea).toContain(seed.profile.name);
    expect(JSON.parse(draft.captionsJson)).toHaveLength(3);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm run test -- tests/services/orchestrator.test.ts
```

Expected: FAIL because repository and orchestrator files do not exist.

- [ ] **Step 3: Add repository methods**

Create `src/lib/repositories/contentRepository.ts`:

```ts
import { prisma } from "@/lib/db";
import type { GeneratedDraftPayload, Platform } from "@/lib/domain/types";

export class ContentRepository {
  getBusinessProfile(id: string) {
    return prisma.businessProfile.findUniqueOrThrow({ where: { id } });
  }

  getContentFormat(id: string) {
    return prisma.contentFormat.findUniqueOrThrow({ where: { id } });
  }

  listBusinessProfiles() {
    return prisma.businessProfile.findMany({ orderBy: { updatedAt: "desc" } });
  }

  listContentFormats() {
    return prisma.contentFormat.findMany({ orderBy: { name: "asc" } });
  }

  listDrafts() {
    return prisma.contentDraft.findMany({
      include: { businessProfile: true, contentFormat: true, scheduledPosts: true, publishAttempts: true },
      orderBy: { updatedAt: "desc" }
    });
  }

  createDraft(input: {
    workspaceId: string;
    businessProfileId: string;
    contentFormatId: string;
    payload: GeneratedDraftPayload;
  }) {
    return prisma.contentDraft.create({
      data: {
        workspaceId: input.workspaceId,
        businessProfileId: input.businessProfileId,
        contentFormatId: input.contentFormatId,
        status: "NeedsReview",
        idea: input.payload.idea,
        script: input.payload.script,
        shotPlanJson: JSON.stringify(input.payload.shotPlan),
        visualPrompt: input.payload.visualPrompt,
        voiceoverText: input.payload.voiceoverText,
        subtitleText: input.payload.subtitleText,
        videoUrl: input.payload.videoUrl,
        thumbnailUrl: input.payload.thumbnailUrl,
        captionsJson: JSON.stringify(input.payload.captions)
      }
    });
  }

  getDraft(id: string) {
    return prisma.contentDraft.findUniqueOrThrow({ where: { id } });
  }

  updateDraftStatus(id: string, status: string) {
    return prisma.contentDraft.update({ where: { id }, data: { status } });
  }

  updateDraftMetadata(id: string, captionsJson: string) {
    return prisma.contentDraft.update({ where: { id }, data: { captionsJson } });
  }

  createReviewDecision(input: { draftId: string; decision: string; note: string }) {
    return prisma.reviewDecision.create({ data: input });
  }

  createScheduledPost(input: { workspaceId: string; draftId: string; platforms: Platform[]; scheduledAt: Date }) {
    return prisma.scheduledPost.create({
      data: {
        workspaceId: input.workspaceId,
        draftId: input.draftId,
        platforms: input.platforms.join(","),
        scheduledAt: input.scheduledAt,
        status: "Scheduled"
      }
    });
  }

  createPublishAttempt(input: {
    draftId: string;
    platform: Platform;
    status: string;
    externalPostId: string;
    errorMessage: string;
  }) {
    return prisma.publishAttempt.create({ data: input });
  }
}
```

- [ ] **Step 4: Add test factory**

Create `src/lib/repositories/testFactory.ts`:

```ts
import { prisma } from "@/lib/db";

export async function seedTestWorkspace() {
  const workspace = await prisma.workspace.create({
    data: { name: "Test Workspace" }
  });

  const profile = await prisma.businessProfile.create({
    data: {
      workspaceId: workspace.id,
      name: "Urban Fit Studio",
      description: "Boutique fitness studio",
      industry: "Fitness",
      targetAudience: "Busy professionals",
      geography: "Moscow",
      language: "English",
      products: "Classes and coaching",
      toneOfVoice: "Direct and helpful",
      visualStyle: "Bright gym footage",
      callToAction: "Book a trial class",
      restrictedTopics: "No medical claims"
    }
  });

  const format = await prisma.contentFormat.create({
    data: {
      workspaceId: workspace.id,
      name: "Educational short",
      description: "Teach one useful idea",
      hookStyle: "Start with a clear problem",
      durationRange: "25-45 seconds",
      ctaStyle: "Save the post",
      platforms: "Instagram,TikTok,YouTube"
    }
  });

  return { workspace, profile, format };
}
```

- [ ] **Step 5: Add orchestrator service**

Create `src/lib/services/orchestrator.ts`:

```ts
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
```

- [ ] **Step 6: Run orchestrator test**

Run:

```bash
npm run test -- tests/services/orchestrator.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit orchestrator**

Run:

```bash
git add src/lib/repositories/contentRepository.ts src/lib/repositories/testFactory.ts src/lib/services/orchestrator.ts tests/services/orchestrator.test.ts
git commit -m "feat: generate reviewable content drafts"
```

Expected: commit succeeds.

## Task 7: Review, Scheduling, And Fake Publishing

**Files:**
- Create: `src/lib/providers/publishing.ts`
- Create: `src/lib/providers/fakePublishing.ts`
- Create: `src/lib/services/review.ts`
- Create: `src/lib/services/scheduling.ts`
- Create: `tests/services/reviewScheduling.test.ts`

- [ ] **Step 1: Write failing review and scheduling tests**

Create `tests/services/reviewScheduling.test.ts`:

```ts
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { fakeGenerationProvider } from "@/lib/providers/fakeGeneration";
import { fakePublishingConnector } from "@/lib/providers/fakePublishing";
import { ContentRepository } from "@/lib/repositories/contentRepository";
import { seedTestWorkspace } from "@/lib/repositories/testFactory";
import { ContentOrchestrator } from "@/lib/services/orchestrator";
import { ReviewService } from "@/lib/services/review";
import { SchedulingService } from "@/lib/services/scheduling";

describe("review and scheduling", () => {
  beforeEach(async () => {
    await prisma.publishAttempt.deleteMany();
    await prisma.scheduledPost.deleteMany();
    await prisma.reviewDecision.deleteMany();
    await prisma.generationJob.deleteMany();
    await prisma.contentDraft.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.contentFormat.deleteMany();
    await prisma.workspace.deleteMany();
  });

  it("blocks scheduling before approval", async () => {
    const seed = await seedTestWorkspace();
    const repository = new ContentRepository();
    const draft = await new ContentOrchestrator(repository, fakeGenerationProvider).generateDraft({
      businessProfileId: seed.profile.id,
      contentFormatId: seed.format.id
    });

    const scheduling = new SchedulingService(repository, fakePublishingConnector);

    await expect(
      scheduling.schedule({
        draftId: draft.id,
        platforms: ["Instagram"],
        scheduledAt: new Date().toISOString()
      })
    ).rejects.toThrow("Only approved drafts can be scheduled");
  });

  it("approves, schedules, and fake-publishes a draft", async () => {
    const seed = await seedTestWorkspace();
    const repository = new ContentRepository();
    const draft = await new ContentOrchestrator(repository, fakeGenerationProvider).generateDraft({
      businessProfileId: seed.profile.id,
      contentFormatId: seed.format.id
    });

    await new ReviewService(repository).approve({ draftId: draft.id, note: "Ready" });

    const scheduling = new SchedulingService(repository, fakePublishingConnector);
    const scheduled = await scheduling.schedule({
      draftId: draft.id,
      platforms: ["Instagram", "TikTok", "YouTube"],
      scheduledAt: new Date().toISOString()
    });

    expect(scheduled.status).toBe("Scheduled");

    const attempts = await scheduling.publishNow(draft.id, ["Instagram", "TikTok", "YouTube"]);
    expect(attempts).toHaveLength(3);
    expect(attempts.every((attempt) => attempt.status === "Published")).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm run test -- tests/services/reviewScheduling.test.ts
```

Expected: FAIL because review, scheduling, and publishing files do not exist.

- [ ] **Step 3: Add publishing connector interface and fake adapter**

Create `src/lib/providers/publishing.ts`:

```ts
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
```

Create `src/lib/providers/fakePublishing.ts`:

```ts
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
```

- [ ] **Step 4: Add review service**

Create `src/lib/services/review.ts`:

```ts
import { nextStatusAfterApproval, nextStatusAfterRejection } from "@/lib/domain/stateMachine";
import type { DraftStatus } from "@/lib/domain/types";
import type { ReviewInput } from "@/lib/domain/validation";
import { ContentRepository } from "@/lib/repositories/contentRepository";

export class ReviewService {
  constructor(private readonly repository: ContentRepository) {}

  async approve(input: ReviewInput) {
    const draft = await this.repository.getDraft(input.draftId);
    const status = nextStatusAfterApproval(draft.status as DraftStatus);

    await this.repository.createReviewDecision({
      draftId: draft.id,
      decision: "Approved",
      note: input.note
    });

    return this.repository.updateDraftStatus(draft.id, status);
  }

  async reject(input: ReviewInput) {
    const draft = await this.repository.getDraft(input.draftId);
    const status = nextStatusAfterRejection(draft.status as DraftStatus);

    await this.repository.createReviewDecision({
      draftId: draft.id,
      decision: "Rejected",
      note: input.note
    });

    return this.repository.updateDraftStatus(draft.id, status);
  }
}
```

- [ ] **Step 5: Add scheduling service**

Create `src/lib/services/scheduling.ts`:

```ts
import { assertCanPublish, canSchedule } from "@/lib/domain/stateMachine";
import type { DraftStatus, Platform, PlatformCaption } from "@/lib/domain/types";
import type { ScheduleInput } from "@/lib/domain/validation";
import type { PublishingConnector } from "@/lib/providers/publishing";
import { ContentRepository } from "@/lib/repositories/contentRepository";

export class SchedulingService {
  constructor(
    private readonly repository: ContentRepository,
    private readonly publishingConnector: PublishingConnector
  ) {}

  async schedule(input: ScheduleInput) {
    const draft = await this.repository.getDraft(input.draftId);

    if (!canSchedule(draft.status as DraftStatus)) {
      throw new Error("Only approved drafts can be scheduled");
    }

    const scheduled = await this.repository.createScheduledPost({
      workspaceId: draft.workspaceId,
      draftId: draft.id,
      platforms: input.platforms,
      scheduledAt: new Date(input.scheduledAt)
    });

    await this.repository.updateDraftStatus(draft.id, "Scheduled");

    return scheduled;
  }

  async publishNow(draftId: string, platforms: Platform[]) {
    const draft = await this.repository.getDraft(draftId);
    assertCanPublish(draft.status as DraftStatus);

    await this.repository.updateDraftStatus(draft.id, "Publishing");
    const captions = JSON.parse(draft.captionsJson) as PlatformCaption[];

    const attempts = await Promise.all(
      platforms.map(async (platform) => {
        const caption = captions.find((item) => item.platform === platform);
        if (!caption) {
          throw new Error(`Missing caption for ${platform}`);
        }

        const result = await this.publishingConnector.publish({
          draftId: draft.id,
          platform,
          videoUrl: draft.videoUrl,
          title: caption.title,
          description: caption.description,
          hashtags: caption.hashtags
        });

        return this.repository.createPublishAttempt({
          draftId: draft.id,
          platform,
          status: result.status,
          externalPostId: result.externalPostId,
          errorMessage: result.errorMessage
        });
      })
    );

    await this.repository.updateDraftStatus(draft.id, "Published");
    return attempts;
  }
}
```

- [ ] **Step 6: Run review and scheduling tests**

Run:

```bash
npm run test -- tests/services/reviewScheduling.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit review and publishing workflow**

Run:

```bash
git add src/lib/providers/publishing.ts src/lib/providers/fakePublishing.ts src/lib/services/review.ts src/lib/services/scheduling.ts tests/services/reviewScheduling.test.ts
git commit -m "feat: require approval before publishing"
```

Expected: commit succeeds.

## Task 8: Server Actions

**Files:**
- Create: `src/app/actions/businessProfiles.ts`
- Create: `src/app/actions/drafts.ts`

- [ ] **Step 1: Add business profile actions**

Create `src/app/actions/businessProfiles.ts`:

```ts
"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { businessProfileInputSchema } from "@/lib/domain/validation";

const workspaceId = "demo-workspace";

export async function saveBusinessProfile(formData: FormData) {
  const input = businessProfileInputSchema.parse(Object.fromEntries(formData.entries()));

  await prisma.businessProfile.upsert({
    where: { id: String(formData.get("id") || "demo-profile") },
    update: input,
    create: {
      id: String(formData.get("id") || "demo-profile"),
      workspaceId,
      ...input
    }
  });

  revalidatePath("/profiles");
  revalidatePath("/");
}
```

- [ ] **Step 2: Add draft actions**

Create `src/app/actions/drafts.ts`:

```ts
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
  const draftId = String(formData.get("draftId"));
  await services().scheduling.publishNow(draftId, ["Instagram", "TikTok", "YouTube"]);
  revalidatePath("/drafts");
  revalidatePath("/schedule");
}
```

- [ ] **Step 3: Run unit tests**

Run:

```bash
npm run test
```

Expected: all unit tests PASS.

- [ ] **Step 4: Commit server actions**

Run:

```bash
git add src/app/actions/businessProfiles.ts src/app/actions/drafts.ts
git commit -m "feat: add content workflow server actions"
```

Expected: commit succeeds.

## Task 9: Admin UI

**Files:**
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/profiles/page.tsx`
- Create: `src/app/drafts/page.tsx`
- Create: `src/app/schedule/page.tsx`
- Create: `src/components/AppNav.tsx`
- Create: `src/components/ProfileForm.tsx`
- Create: `src/components/FormatSelector.tsx`
- Create: `src/components/DraftCard.tsx`
- Create: `src/components/StatusPill.tsx`

- [ ] **Step 1: Add global layout and styles**

Create `src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: #f8faf7;
  color: #17201a;
}

button,
input,
textarea,
select {
  font: inherit;
}
```

Create `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { AppNav } from "@/components/AppNav";

export const metadata: Metadata = {
  title: "Content Factory",
  description: "AI short-video generation and approval workflow"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppNav />
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-6">{children}</main>
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Add navigation and status pill**

Create `src/components/AppNav.tsx`:

```tsx
import Link from "next/link";
import { CalendarDays, Factory, FileVideo, Settings } from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", Icon: Factory },
  { href: "/profiles", label: "Profile", Icon: Settings },
  { href: "/drafts", label: "Drafts", Icon: FileVideo },
  { href: "/schedule", label: "Schedule", Icon: CalendarDays }
];

export function AppNav() {
  return (
    <nav className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">
        <Link href="/" className="text-lg font-semibold text-ink">
          Content Factory
        </Link>
        <div className="flex gap-1">
          {links.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-paper"
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
```

Create `src/components/StatusPill.tsx`:

```tsx
const styles: Record<string, string> = {
  NeedsReview: "bg-amber-100 text-amber-900",
  Approved: "bg-emerald-100 text-emerald-900",
  Scheduled: "bg-blue-100 text-blue-900",
  Publishing: "bg-indigo-100 text-indigo-900",
  Published: "bg-green-100 text-green-900",
  Rejected: "bg-red-100 text-red-900",
  Failed: "bg-red-100 text-red-900",
  NeedsAttention: "bg-orange-100 text-orange-900"
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] ?? "bg-slate-100 text-slate-900"}`}>
      {status}
    </span>
  );
}
```

- [ ] **Step 3: Add profile form and format selector**

Create `src/components/ProfileForm.tsx`:

```tsx
import type { BusinessProfile } from "@prisma/client";
import { saveBusinessProfile } from "@/app/actions/businessProfiles";

const fields = [
  ["name", "Business name"],
  ["description", "Description"],
  ["industry", "Industry"],
  ["targetAudience", "Target audience"],
  ["geography", "Geography"],
  ["language", "Language"],
  ["products", "Products or services"],
  ["toneOfVoice", "Tone of voice"],
  ["visualStyle", "Visual style"],
  ["callToAction", "Call to action"],
  ["restrictedTopics", "Restricted topics"]
] as const;

export function ProfileForm({ profile }: { profile: BusinessProfile | null }) {
  return (
    <form action={saveBusinessProfile} className="grid gap-4 rounded-md border border-line bg-white p-5">
      <input type="hidden" name="id" value={profile?.id ?? "demo-profile"} />
      <div>
        <h1 className="text-2xl font-semibold">Business Profile</h1>
        <p className="mt-1 text-sm text-slate-600">This context guides every generated short video.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map(([name, label]) => (
          <label key={name} className="grid gap-1 text-sm font-medium">
            {label}
            <textarea
              name={name}
              defaultValue={profile?.[name] ?? ""}
              className="min-h-20 rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
              required
            />
          </label>
        ))}
      </div>
      <button className="w-fit rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white">Save profile</button>
    </form>
  );
}
```

Create `src/components/FormatSelector.tsx`:

```tsx
import type { BusinessProfile, ContentFormat } from "@prisma/client";
import { Wand2 } from "lucide-react";
import { generateDraftAction } from "@/app/actions/drafts";

export function FormatSelector({
  profiles,
  formats
}: {
  profiles: BusinessProfile[];
  formats: ContentFormat[];
}) {
  return (
    <form action={generateDraftAction} className="grid gap-4 rounded-md border border-line bg-white p-5">
      <h2 className="text-lg font-semibold">Generate Draft</h2>
      <label className="grid gap-1 text-sm font-medium">
        Business
        <select name="businessProfileId" className="rounded-md border border-line bg-paper px-3 py-2">
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Format
        <select name="contentFormatId" className="rounded-md border border-line bg-paper px-3 py-2">
          {formats.map((format) => (
            <option key={format.id} value={format.id}>
              {format.name}
            </option>
          ))}
        </select>
      </label>
      <button className="inline-flex w-fit items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white">
        <Wand2 size={16} aria-hidden="true" />
        Generate video draft
      </button>
    </form>
  );
}
```

- [ ] **Step 4: Add draft card**

Create `src/components/DraftCard.tsx`:

```tsx
import type { ContentDraft } from "@prisma/client";
import { Check, Send, X } from "lucide-react";
import { approveDraftAction, publishDraftAction, rejectDraftAction, scheduleDraftAction } from "@/app/actions/drafts";
import { StatusPill } from "@/components/StatusPill";

export function DraftCard({ draft }: { draft: ContentDraft }) {
  const captions = JSON.parse(draft.captionsJson) as Array<{
    platform: string;
    title: string;
    description: string;
    hashtags: string[];
    callToAction: string;
  }>;

  return (
    <article className="grid gap-4 rounded-md border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{draft.idea}</h2>
          <p className="mt-1 text-sm text-slate-600">{draft.visualPrompt}</p>
        </div>
        <StatusPill status={draft.status} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <div className="flex aspect-[9/16] items-center justify-center rounded-md border border-line bg-paper text-center text-sm text-slate-600">
          Fake 9:16 video preview
          <br />
          {draft.videoUrl}
        </div>
        <div className="grid gap-3">
          <section>
            <h3 className="text-sm font-semibold">Script</h3>
            <p className="mt-1 text-sm leading-6 text-slate-700">{draft.script}</p>
          </section>
          <section className="grid gap-2">
            <h3 className="text-sm font-semibold">Platform captions</h3>
            {captions.map((caption) => (
              <div key={caption.platform} className="rounded-md border border-line bg-paper p-3 text-sm">
                <div className="font-semibold">{caption.platform}</div>
                <div>{caption.title}</div>
                <div className="text-slate-600">{caption.description}</div>
                <div className="text-slate-500">{caption.hashtags.join(" ")}</div>
              </div>
            ))}
          </section>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {draft.status === "NeedsReview" && (
          <>
            <form action={approveDraftAction}>
              <input type="hidden" name="draftId" value={draft.id} />
              <input type="hidden" name="note" value="Approved in UI" />
              <button className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-white">
                <Check size={16} aria-hidden="true" />
                Approve
              </button>
            </form>
            <form action={rejectDraftAction}>
              <input type="hidden" name="draftId" value={draft.id} />
              <input type="hidden" name="note" value="Rejected in UI" />
              <button className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-semibold">
                <X size={16} aria-hidden="true" />
                Reject
              </button>
            </form>
          </>
        )}
        {draft.status === "Approved" && (
          <form action={scheduleDraftAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="draftId" value={draft.id} />
            <input type="hidden" name="platforms" value="Instagram" />
            <input type="hidden" name="platforms" value="TikTok" />
            <input type="hidden" name="platforms" value="YouTube" />
            <input
              name="scheduledAt"
              type="datetime-local"
              defaultValue={new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16)}
              className="rounded-md border border-line bg-paper px-3 py-2 text-sm"
            />
            <button className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white">Schedule</button>
          </form>
        )}
        {draft.status === "Scheduled" && (
          <form action={publishDraftAction}>
            <input type="hidden" name="draftId" value={draft.id} />
            <button className="inline-flex items-center gap-2 rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white">
              <Send size={16} aria-hidden="true" />
              Fake publish now
            </button>
          </form>
        )}
      </div>
    </article>
  );
}
```

- [ ] **Step 5: Add pages**

Create `src/app/page.tsx`:

```tsx
import Link from "next/link";
import { prisma } from "@/lib/db";
import { FormatSelector } from "@/components/FormatSelector";

export default async function DashboardPage() {
  const [profiles, formats, drafts] = await Promise.all([
    prisma.businessProfile.findMany(),
    prisma.contentFormat.findMany({ orderBy: { name: "asc" } }),
    prisma.contentDraft.findMany()
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="rounded-md border border-line bg-white p-5">
        <h1 className="text-3xl font-semibold">Content Factory</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Configure a business, generate AI short-video drafts, approve each post, then schedule fake publishing for Instagram, TikTok, and YouTube Shorts.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Link className="rounded-md border border-line p-4 font-semibold hover:bg-paper" href="/profiles">
            Business profile
          </Link>
          <Link className="rounded-md border border-line p-4 font-semibold hover:bg-paper" href="/drafts">
            Review drafts: {drafts.length}
          </Link>
          <Link className="rounded-md border border-line p-4 font-semibold hover:bg-paper" href="/schedule">
            Publishing queue
          </Link>
        </div>
      </section>
      <FormatSelector profiles={profiles} formats={formats} />
    </div>
  );
}
```

Create `src/app/profiles/page.tsx`:

```tsx
import { ProfileForm } from "@/components/ProfileForm";
import { prisma } from "@/lib/db";

export default async function ProfilesPage() {
  const profile = await prisma.businessProfile.findFirst({ orderBy: { updatedAt: "desc" } });
  return <ProfileForm profile={profile} />;
}
```

Create `src/app/drafts/page.tsx`:

```tsx
import { DraftCard } from "@/components/DraftCard";
import { prisma } from "@/lib/db";

export default async function DraftsPage() {
  const drafts = await prisma.contentDraft.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Review Queue</h1>
      {drafts.length === 0 ? (
        <div className="rounded-md border border-line bg-white p-5 text-sm text-slate-600">No drafts yet.</div>
      ) : (
        drafts.map((draft) => <DraftCard key={draft.id} draft={draft} />)
      )}
    </div>
  );
}
```

Create `src/app/schedule/page.tsx`:

```tsx
import { StatusPill } from "@/components/StatusPill";
import { prisma } from "@/lib/db";

export default async function SchedulePage() {
  const posts = await prisma.scheduledPost.findMany({
    include: { draft: true },
    orderBy: { scheduledAt: "asc" }
  });
  const attempts = await prisma.publishAttempt.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <h1 className="text-2xl font-semibold">Schedule</h1>
        {posts.length === 0 ? (
          <div className="rounded-md border border-line bg-white p-5 text-sm text-slate-600">No scheduled posts.</div>
        ) : (
          posts.map((post) => (
            <article key={post.id} className="rounded-md border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">{post.draft.idea}</div>
                  <div className="text-sm text-slate-600">
                    {post.platforms} at {post.scheduledAt.toLocaleString()}
                  </div>
                </div>
                <StatusPill status={post.status} />
              </div>
            </article>
          ))
        )}
      </section>
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Publish attempts</h2>
        {attempts.map((attempt) => (
          <article key={attempt.id} className="rounded-md border border-line bg-white p-4 text-sm">
            <div className="font-semibold">{attempt.platform}</div>
            <div>{attempt.status}</div>
            <div className="text-slate-600">{attempt.externalPostId}</div>
          </article>
        ))}
      </section>
    </div>
  );
}
```

- [ ] **Step 6: Run build**

Run:

```bash
npm run build
```

Expected: Next.js build succeeds.

- [ ] **Step 7: Commit admin UI**

Run:

```bash
git add src/app src/components
git commit -m "feat: add content factory admin UI"
```

Expected: commit succeeds.

## Task 10: E2E Verification

**Files:**
- Create: `tests/e2e/content-flow.spec.ts`

- [ ] **Step 1: Write E2E test**

Create `tests/e2e/content-flow.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("user generates, approves, schedules, and fake-publishes a draft", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Content Factory" })).toBeVisible();
  await page.getByRole("button", { name: "Generate video draft" }).click();

  await page.getByRole("link", { name: /Drafts/ }).click();
  await expect(page.getByText("NeedsReview").first()).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).first().click();
  await expect(page.getByText("Approved").first()).toBeVisible();

  await page.getByRole("button", { name: "Schedule" }).first().click();
  await expect(page.getByText("Scheduled").first()).toBeVisible();

  await page.getByRole("button", { name: "Fake publish now" }).first().click();
  await expect(page.getByText("Published").first()).toBeVisible();

  await page.getByRole("link", { name: "Schedule" }).click();
  await expect(page.getByText("fake-instagram").first()).toBeVisible();
  await expect(page.getByText("fake-tiktok").first()).toBeVisible();
  await expect(page.getByText("fake-youtube").first()).toBeVisible();
});
```

- [ ] **Step 2: Run E2E test**

Run:

```bash
npm run test:e2e
```

Expected: PASS in Chromium.

- [ ] **Step 3: Run full verification**

Run:

```bash
npm run test
npm run build
npm run test:e2e
git status --short
```

Expected: unit tests PASS, build succeeds, E2E PASS, and only intentional files are changed.

- [ ] **Step 4: Commit E2E verification**

Run:

```bash
git add tests/e2e/content-flow.spec.ts
git commit -m "test: verify content factory workflow"
```

Expected: commit succeeds.

## Task 11: Local Run Handoff

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Add README**

Create `README.md`:

```md
# Content Factory

AI-assisted short-video content factory for business profiles. The MVP uses fake generation and fake publishing adapters to prove the workflow before live Instagram, TikTok, and YouTube integrations are connected.

## Local Setup

```bash
npm install
npm run db:migrate -- --name init
npm run db:seed
npm run dev
```

Open `http://127.0.0.1:3000`.

## Verification

```bash
npm run test
npm run build
npm run test:e2e
```

## MVP Flow

1. Edit the business profile.
2. Generate a video draft from a content format.
3. Review the generated script, fake video preview, and platform captions.
4. Approve the draft.
5. Schedule it for Instagram, TikTok, and YouTube.
6. Run fake publishing and inspect per-platform publish attempts.
```

- [ ] **Step 2: Run verification commands**

Run:

```bash
npm run test
npm run build
```

Expected: tests PASS and build succeeds.

- [ ] **Step 3: Commit README**

Run:

```bash
git add README.md
git commit -m "docs: add local setup instructions"
```

Expected: commit succeeds.

## Self-Review Notes

- Spec coverage: profile setup, content formats, fake generation, review gate, scheduling, fake publishing, statuses, provider interfaces, and testing are covered.
- Deferred from this first plan by design: live OAuth/API integrations, real video provider credentials, analytics, roles, autonomous trend research.
- Approval gate is implemented in domain tests, scheduling service, and UI flow.
- External platform constraints are represented by connector interfaces and fake adapters, giving a stable replacement point for live integrations.
