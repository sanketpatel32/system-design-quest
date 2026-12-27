# DesignQuest

Design for developers who can already read code and are new to the subject. Give them something recognisable to fix and a way to tell whether their fix worked.

## How a lesson starts

- The first screen shows the problem, a small piece of evidence and an action. A receipt, log, conversation or scoreboard should contain enough information to make a first guess.
- An attempt changes the evidence in place. Name the consequence and explain what caused it. Let the learner compare the original and the last two attempts without revealing untried options. These attempts cost no hearts.
- Keep a direct route to the explanation, the lab, practice and the quiz. An experienced learner can skip ahead. Show what each numbered card covers and flag interactive stops in the outline.
- Keep each card about one decision. Split long examples at a sentence boundary. Offer worked calculations, comparisons, a paced walkthrough and common mistakes under **Go deeper**. Keep the whole sequence available for scanning.
- Keep a lab's draft when changing cards. Returning from a lesson should restore the selected search result, cheat sheet card or set. Move focus to the new heading when its previous control disappears.
- In a diagram, highlighting a connection also names its endpoints in text. Keep a text alternative and a way to read the whole diagram when zoomed in.

## Finding a starting point

Home offers a working example before the course list. Returning learners can pick up a course or practise again. Search accepts symptoms and lesson titles. Filter by course, experiment, SQL or challenge. A set links three cases around a common problem and keeps the visit in the current tab.

## Colour
- **Page** `#FFF9F0` (soft warm white). **Cards** `#FFFFFF` with a 2px `#E6E0D6` outline and a 4px solid "floor" shadow in the same colour.
- **Text** `#29303D`; secondary `#5B6472` (5.7:1 on the page).
- **Hero green** for every primary action: button fill `#2F7D00` (white text 5.4:1), floor `#1F5600`. Bright `#58CC02` is used only for fills that carry no text (progress bars, the mascot, correct-answer accents). The "quest" half of the wordmark uses `--color-wordmark` `#378500` (4.6:1 on the paper).
- **Feedback.** Correct uses `#D7FFB8` with `#235C00` text. Wrong uses `#FFDFE0` with `#8E1F26` text. Hearts are `#FF4B4B`, gems `#1CB0F6`, the streak flame `#FF9600`, gold/boss `#FFC800`.
- **One cheerful colour per region** (`src/lib/design/transitTheme.ts`):
  - `bright` is for path nodes and illustrations.
  - `deep` is for banners and text; it passes 4.5:1 against white.
  - `soft` is for tints; `shadow` is for button floors.
- **The Colosseum and boss pages use a gold banner.** It carries dark ink `#3D2A00`, because white on gold fails contrast.
- Check contrast with axe-core on key screens at phone and desktop widths. Check keyboard focus, wrapping and scroll position separately.

## Type
- **Nunito** (600–900) everywhere, loaded through `@fontsource/nunito`. Headings and buttons use weight 900. Body text is 600 at 16–18px.
- Buttons use sentence case and normal letter spacing. Use 16px for primary actions.
- **Headings lead.** A page or banner opens on its heading; the fact line that used to sit above it (section, lesson number, duration) now sits under it in sentence case. No middle-dot strings with more than one dot.
- **Colour lives in tokens.** Every colour is a `--color-*` token in the `@theme` block of `src/index.css`; components use the token utility (`bg-card`) or `var(--color-*)`, never a hex literal. The SVG artwork (logo mark, Byte, region art) keeps its drawn colours.

## Shape and controls
- **Corners.** 16px on buttons and tiles, 20px on cards and banners, and pills for chips.
- **Chunky 3D buttons** (`.btn-cta`, `.btn-quiet`, `.btn-sky`, `.btn-danger`):
  - A solid 4px bottom floor. On `:active` the button moves down 3px and the floor disappears.
  - Minimum height 48px, generous padding.
- **Answer tiles** (`.choice-row`):
  - The whole tile is the hit target (a transparent radio covers it), at least 56px tall, with a numbered key chip.
  - Selected is sky blue, correct is green, wrong is red. Each state has a matching floor.
- **Focus.** A 3px `--color-focus` (`#0B78B8`, 3:1 or better on the paper) ring on everything, including tiles (`:has(input:focus-visible)`) and path nodes. On a coloured banner the ring turns white, and dark ink on gold.

## Map
- **A vertical winding path** of 72px round nodes, offset in a sine-like pattern (`WIND`).
- **Node states:**
  - Done shows a check.
  - Open shows a star, or a book on a unit's first lesson.
  - The current node has a soft halo and a bouncing **Start** bubble.
- Clicking a node opens a popover with the title, status, time and a way to start or resume. Prerequisites are suggestions. Every lesson is available.
- **Node titles** sit beside every node, so the path stays readable.
- **Each region is a unit** with a banner showing the unit number, region name, progress bar and its illustration.
- The Colosseum groups the design challenges under larger gold castle nodes.
- **Other controls:** Continue card on top, search, and a Path/List toggle (the list view is the full curriculum).

## Mascot: "Byte"
- An original server-bot drawn in SVG (`src/components/art/Mascot.tsx`): a green body, a face screen, server slots on the belly and an antenna LED.
- **Moods:** `idle`, `happy` (arms up, closed-eye smile), `sad` (drooping antenna, frown, tear) and `think`.
- **Where Byte appears:**
  - The home page and opening problems.
  - Quiz feedback sheets (happy or sad) and the celebration screen.
  - Empty states: review queue, boss canvas, 404, loading.
  - The boss score card.

## Illustrations and icons
- **One scene per region** (`src/components/art/RegionArt.tsx`), drawn in white and pastel shapes with the region's bright colour and a touch of gold, to sit on the deep banner:
  - Launchpad: rocket.
  - Neon Network City: skyline with signal.
  - Traffic Control: traffic light.
  - Frost Cache Caverns: ice crystal cave.
  - Data Citadel: castle with database towers.
  - Queue Railways: train.
  - Consensus Peaks: flagged peaks.
  - Operations Spaceport: dish and planet.
  - Vault & Archive: vault door and coins.
  - Interview Summit: trophy summit.
  - Colosseum: arches.
- **Icons are filled custom SVG** (`HudIcons.tsx`): heart, flame, gem, badge, lock, star, check, book, chest, castle and the nav icons. No emoji are used as icons, and there is no stock art.
- **Small line motifs** (`RegionMotif.tsx`) remain available for compact spots.

## Quiz
- The top bar shows the lesson name, question buttons and hearts. Jump to a question to answer it or review its feedback. Zero hearts still lets you finish.
- **The question takes the full width**, with a large prompt and big answer tiles.
- **A fixed white bottom bar holds Submit.**
- The feedback sheet shows the verdict and reason in words. Keep Continue reachable while reading the explanation. A missed question links back to the relevant teaching card in place and offers a practice retry. Neither changes the first mark.
- Record a pass on the last answer. Celebrate the first clear when the learner opens the result. Reopening it must never award XP again.
- **Combo chip.** From two correct answers in a row, a flame chip next to the hearts shows the run (×3) and pops on each new answer; Byte adds a one-line reaction in the sheet. The result shows the best run.
- **Quick play (`/play`).** A short mixed round (8 by default) from every section or one section; no hearts, no xp, a summary with lessons worth a look.
- **Celebration screen.** Happy Byte pops in, three stat tiles (Total XP, Accuracy, Streak) appear, and colourful confetti fires, followed by Continue and Back to map buttons.

## Layout
- **Desktop (≥1024px):** a fixed left sidebar with the logo and big labelled nav icons. The top bar holds the HUD chips (streak flame, XP gem, badges) and the help button.
- **Mobile:** a bottom tab bar with 5 icon tabs, 60px tall. It is hidden during a quiz so the Submit bar and feedback sheet own the bottom of the screen.
- Prefer page scrolling. Bound long results and quiz explanations so the next action stays reachable. Keyboard users can focus scrollable content. Check 320px for page overflow and fixed bars covering the active control.

## Boss canvas
- Show one stage at a time. Keep answers, nodes and connections when moving between stages or resuming a draft. Offer labelled controls for connecting and undoing alongside direct manipulation.
- Nodes are soft pastel pills coloured by role, each with a glyph:
  - Edge (client, DNS, CDN): sky.
  - Traffic (load balancer, gateway): lilac.
  - Compute (service, worker): green.
  - Cache: teal.
  - Data (SQL, NoSQL, blob, search): peach.
  - Queue: pink.
- A light dotted grid, thick grey edges, and the same glyphs in the palette.

## Motion
- **Ease-out by default, spring by exception.** UI state changes (pop-in, sheets, popovers, chevrons, progress fills) use `--ease-out-expo`. The overshoot `--ease-spring` is kept for the primary action (`.btn-cta`) and Byte's moods only.
- **Where motion carries meaning:**
  - Pop-in for results and popovers.
  - Bob for the Start bubble and the loading Byte.
  - Wiggle for sad Byte.
  - The sheet slides up.
  - Progress bars fill by animating `clip-path` (never `width`).
  - Buttons press down.
- **Reduced motion.** `prefers-reduced-motion` and the in-app "Reduce motion" switch both cut animations to ~0ms, and confetti is skipped.

## Region motifs
Each region still has a line-drawn landmark (`RegionMotif.tsx`) for compact uses: 24px grid, 1.6 stroke, round caps, stroked in the region colour.

## Question checklist
- Every topic has 5–8 questions, with at least 3 types where they fit.
- Each question has a `concept` that a card teaches (`teaches`), either in the topic itself or in its prerequisites.
- Distractors must be misconceptions a learner might actually hold. Not allowed: joke options, "none of the above", irrelevant tech, or answers that repeat the correct one.
- `npm run audit` enforces these rules (`scripts/audit/quiz-quality.mjs`).
