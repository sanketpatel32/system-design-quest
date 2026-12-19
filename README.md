# System Design Quest

Choose a course, try a short lesson and check your understanding with a quiz. System Design includes interview practice and boss fights. The other seven courses are organised into short chapters with optional practice rounds.

## Setup

Use Node.js 22.12 or newer in the 22.x series selected by [.nvmrc](.nvmrc). Guest mode works without an account or environment file. Content rebuilds also require `python3` on your path.

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:43123`. The Vite server serves the client. See [Deployment](#deployment) for account sync.

## Commands

| Script | Purpose |
|--------|---------|
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc -b` strict |
| `npm run test` | Vitest unit tests |
| `npm run audit` | Assemble shards + integrity (exact dupes fail; near-dupes warn) |
| `npm run audit:strict` | Fail on near-duplicate card/prompt text (Jaccard ≥ 0.82) |
| `npm run content:build` | Re-run every lesson generator and fix script, then `quality/apply.py` and `quality/style.py`, assemble and audit (incl. house style) |
| `npm run e2e` | Playwright tests |
| `npm run build` | Production build to `dist/` |

### Content pipeline

`scripts/authored/*.json` is the source of truth. `npm run content:build` runs `scripts/authoring/rebuild.py`, which
regenerates the generated lesson files (fe-more, more2, more3), re-applies each section's `*_fixes.py`,
`integrate_fixes.py`, `quality/apply.py` and finally `quality/style.py` (house style, see
[docs/style-guide.md](docs/style-guide.md)), then assembles `src/content/generated/topics.json` and audits it.
On a clean checkout it leaves no git diff. To change generated lessons, edit the generator or a fix script (quality edits
go in `scripts/authoring/quality/q_*.py`), never only the JSON; hand-maintained files (lessons 1-120, bosses, tutorial,
`deep/`, `boss-deep/`, `interactive/`) are edited in place.

```bash
npm run content:build   # rebuild.py + assemble + audit
npm run content:fix     # rebuild.py + assemble (no audit)
```

The original seed (`build-authored-content.py` + `fix-content.mjs`) no longer reproduces the curated lessons 1-120 and
bosses: it re-templates boss questions and re-shuffles choices, which is why `option-balance.json` then fails on
`b77-dd2`. Both scripts refuse to run unless `CONTENT_SEED=1` is set; only use that to start over from specs.

## Architecture

- **UI**: React 19 + TypeScript (strict) + Tailwind 4 + React Router SPA ([`vercel.json`](vercel.json) for direct loads).
- **Content**: `src/content/generated/topics.json`, typed in `src/content/types.ts`, indexed by `src/content/catalog.ts`.
- **Scoring**: `src/lib/scoring/*` — MCQ, bottleneck, ordering, estimation (±50%), trade-off, boss rubric + graph semantics (`src/lib/scoring/graph.ts`).
- **Progression**: hearts, 70% pass, XP, badges, chapter milestones — `src/lib/progression/*` + `src/stores/gameStore.ts`.
- **Persistence**: versioned schema v3 in `src/lib/storage/schema.ts`, migrations, localStorage + IndexedDB (`idb`), export/import/reset on Settings.
- **Boss canvas**: `@xyflow/react` in `src/components/BossCanvas.tsx`.
- **Interview mode**: wall-clock timers in `src/lib/interview/timer.ts` (45 min staged mock).
- **SRS**: `src/lib/srs/scheduler.ts` + Revision page.

## Add or revise a topic

1. Keep published topic and question IDs stable so saved progress still points to the right material. Give new lessons a unique ID and slug.
2. Edit the appropriate source described in the content pipeline. The new lessons in `scripts/authored/fund-*-chapters.json` are hand-maintained. Each lesson includes an activity, flashcards, a quiz, a detailed explanation and further reading.
3. Place each Fundamentals topic once in `src/content/chapterPlan.ts`. Group two to five related lessons around one outcome and put prerequisites first. The map, chapter recaps and course order use this sequence. System Design keeps its own units in `src/content/catalog.ts`.
4. Run `npm run audit` to assemble hand-authored changes, then `npm test` to check the curriculum and grading. Run `npm run build` to refresh the sitemap and verify the production bundle.

Completing all lesson quizzes in a chapter earns its milestone. Learners can start anywhere. The app remembers a bookmark per course on the current device. The most recent visit also participates in account sync.

## Deployment

### Guest mode

Leave `VITE_CLERK_PUBLISHABLE_KEY` empty, run `npm run build` and publish `dist/`. Configure your host to serve `index.html` for client routes such as `/settings`. Progress stays in the current browser. Use Settings to export a backup before clearing site data.

### Account sync

Deploy the repository to Vercel so [api/progress.js](api/progress.js) runs alongside the client. A static upload of `dist/` omits this function.

1. Set `VITE_CLERK_PUBLISHABLE_KEY` for the client build using the public key from your Clerk application.
2. Set `CLERK_SECRET_KEY` for the server function from the same application. Keep it out of the repository and all `VITE_` variables.
3. Rebuild and deploy. Sign in, complete a lesson and confirm the progress appears in a second browser signed in to the same account.

If `/api/progress` returns 503 with `cloud save not configured`, check the server secret in that deployment environment.

## Known limitations

- Content generator uses structured templates; not every topic has hand-crafted diagram uniqueness beyond the shared SVG sketch.
- Graph grading is capability/path based, not pixel-perfect layout matching.
- Sound uses a short WebAudio beep after explicit user gesture.
