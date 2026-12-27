# System Design Quest

Maya paid ₹500 for a pizza. Her receipt never arrived. How can her phone retry without charging her twice? Try a fix, compare the charges and follow the request through the service. The opening case is free to repeat. The quiz comes later.

The eight courses cover System Design, Frontend, Backend, Networking, Databases, OS & Concurrency, Security and Cloud & DevOps. Every lesson and design challenge is open from the start.

## Run locally

Use Node.js 22.12 or newer and npm. The app works as a guest without a Clerk key.

```bash
npm ci
npm run dev
```

Open [the local app](http://127.0.0.1:43123). Try the [payment problem](http://127.0.0.1:43123/topic/idempotent-api-endpoints?step=fix), [SQL editor](http://127.0.0.1:43123/find?mode=sql) or [a set of three](http://127.0.0.1:43123/sets).

## Learn and practise

- Search with Ctrl/⌘ K outside a quiz. The finder matches symptoms, topics and experiments. A link to a lesson can select the problem (`?step=fix`), the explanation (`?step=explain`) or a numbered card (`?step=2`).
- Use **Labs** to try a model, edit a query, rehearse an answer or trace a request. Query examples run in a browser worker against a fresh in-memory SQLite database. The other experiments use local models and illustrative data.
- **Go deeper** offers step-by-step explanations, calculations, comparisons and corrections. Diagrams have a trace view, a text description and an editable Excalidraw download.
- A quiz pass takes 70%. Hearts count mistakes and reaching zero still lets you finish. Only a first clear awards XP. Review schedules flashcards and missed questions. Cheat sheet self-tests and problem sets leave scores and review dates alone.
- System Design includes 40 challenges with a diagram editor and reference designs. Practise an interview with or without a timer. Grading examines components and paths. It does not compare drawing coordinates.

Progress is saved in this browser with IndexedDB and localStorage. Settings provides export, import and reset. With account sync enabled, course progress and the most recent visit can move between devices. In-progress quizzes, drawings and interview drafts stay on the device. Sets keep a visit in the current tab. In-card drafts last while the lesson is open.

## Checks

| Command | What it checks |
| --- | --- |
| `npm run diagrams` | Builds SVGs, editable drawings and trace data from the diagram specs. |
| `npm run content:fix` | Assembles the authored JSON without an audit. |
| `npm run content:build` or `npm run audit` | Assembles lessons and checks problems, links between topics, diagrams, grading, repetition and house style. |
| `npm run audit:strict` | Also rejects near-duplicate card bodies. |
| `npm run lint` and `npm run typecheck` | Checks source and TypeScript types. |
| `npm test` | Runs the Vitest suite. |
| `npm run e2e -- --workers=2` | Runs Playwright against Vite. Install a local browser first with `npx playwright install chromium`. |
| `npm run build` | Refreshes the sitemap and produces the static site in `dist/`. |
| `npm run preview` | Serves the built site locally. |

## Edit a lesson

1. Find its ID in `scripts/authored/*.json`. Edit the authored JSON directly. Some lessons keep additional material under `deep/`, `interactive/` or `boss-deep/`, keyed by the same ID. Keep published topic, card, question, option and flashcard IDs stable for saved progress.
2. Follow the [content guide](docs/style-guide.md). Give the learner an observable problem, plausible choices, an outcome for each and a way to experiment. The types live in `src/content/types.ts`. Register card experiments in `src/components/CardDemo.tsx` and SQL fixtures in `src/content/sqlExercises.ts`.
3. Put each Fundamentals lesson once in `src/content/chapterPlan.ts`. System Design uses units in `src/content/catalog.ts`. The map, recaps and suggested order read these plans.
4. Edit diagrams in `scripts/diagrams/specs.txt` and run `npm run diagrams`. Run `npm run audit:strict` to rebuild the lesson file. Commit the authored edits and their generated outputs together.
5. Check the lesson on a narrow screen and with a keyboard. Test a failed fix, a working fix, the explanation and a return visit. Run the checks above before delivery.

`scripts/assemble-authored.mjs` merges the JSON, checks any remaining `scripts/option-balance.json` edits and writes `src/content/generated/topics.json`. Generated files are derived. The historical Python seed tools under `scripts/authoring/` predate the edited curriculum and can overwrite it. They are outside the build.

## How the site loads

Vite builds an index and a separate hashed JSON file per lesson from the audited content. The index powers the home page, maps, search, sets and flashcards. Opening a lesson fetches its full text, questions and diagram connections. The canvas, labs and SQLite engine load on demand. React Router handles navigation. Zustand manages progress using the versioned schema in `src/lib/storage/schema.ts`.

Publish the complete `dist/` directory to a static host. Route application URLs to `index.html` and serve `/assets/` and `/diagrams/` as files. See `vercel.json` for direct links.
