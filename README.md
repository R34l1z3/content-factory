# Content Factory

AI-assisted short-video content factory for business profiles. The MVP uses fake generation and fake publishing adapters to prove the workflow before live Instagram, TikTok, and YouTube integrations are connected.

## Local Setup

```bash
npm install
copy .env.example .env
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
