# Migration plan

Every existing part of the app, what happens to it, why, and which spec it answers to.
Design: `docs/superpowers/specs/2026-12-07-first-step-restructure-design.md`.
Verdicts: KEEP (as is), ADAPT (change in place), REPLACE (new code takes its job),
DELETE (remove; only with the owner's OK). Updated at the end of every phase.

| Part | Verdict | Reason | Spec | Phase |
|---|---|---|---|---|
| `src/lib/engine/graph.ts` | ADAPT → `src/core/dag.ts` (done, Phase 2; `findReady` still used by `recommend.ts` until Phase 5) | Has the ready set and a cycle check; needs Kahn validation, incremental in-degree frontier and a per-user overlay | ALG 1 | 2 |
| `src/lib/engine/ease.ts` | ADAPT → `src/core/friction.ts` (done; `EVEN_WEIGHTS` kept as the settings default, used as friction multipliers) | Has the four features and even weights; needs per-user multipliers, normalised F in [0,1] and the dominant feature | ALG 2 | 2 |
| `src/lib/engine/picker.ts` | REPLACE → `src/core/scheduler.ts` (done; file now unused, DELETE with owner OK) | Picks by ease plus a recent-start bonus; spec needs P_hat with R, H, K and a lazy max-heap | ALG 3 | 2 |
| `src/lib/engine/smaller.ts` | ADAPT → `src/core/decay.ts` (done; file now unused, DELETE with owner OK) | Keeps authored finer steps; the 2-skip rule becomes the decayed score D with split and merge thresholds | ALG 4 | 2 |
| `src/lib/engine/steady.ts` | ADAPT → `src/core/mvt.ts` (done; only `missedDays` still used, by `summary.ts`) | Already has a start level and a drop after missed days; rises every 3 steps in a row (several times a day), spec counts one success per task per day | ALG 5 | 2 |
| `src/lib/engine/checkins.ts` | REPLACE scheduling → `src/core/csp.ts` (done: `planWeek`, `checkInNow`, `weekSentences`); KEEP `timeInWords`, `checkinSentence` | The screens now use the core CSP for a whole week. The greedy `scheduleCheckins` is no longer used on screen and stays only for its golden trace; DELETE with owner OK | ALG 6 | 2, 4 |
| `src/lib/engine/today.ts` | ADAPT (done) | The reducer and single-view rule stay; its choices come from `src/core`. State is version 2; a version 1 save keeps its history | ALG 3–5 | 2 |
| `src/lib/engine/summary.ts` | KEEP | Plain sentences for Today and the caregiver; shows no numbers | PRODUCT | — |
| `src/lib/engine/suggest.ts` | KEEP | Rule-based subject suggestions, one plain reason each | PRODUCT | — |
| `src/lib/engine/demo.ts` | ADAPT (done) | Simulated week built from the real rules; rerun on `src/core` for the demo and CLI | ALG 8 | 2 |
| `src/lib/engine/baseline.ts` | KEEP for the first, cross-subject baseline; the concept-DAG diagnostic is new in `walk.ts` (done, Phase 5) | Places by item difficulty per domain; spec needs KNOWN/UNKNOWN/UNRESOLVED over a concept graph with two-item confirmation | ALG 7 | 2, 5 |
| `src/lib/engine/mastery.ts` | REPLACE | A hidden 0–1 number per topic; spec uses three knowledge states | ALG 7 | 2, 5 |
| `src/lib/engine/recommend.ts`, `path.ts`, `learn.ts`, `course.ts` | ADAPT → `src/core/learning.ts` (`course.ts` done, Phase 5: follows `learningPath` after a walk) | Ready topics, formats, step-back and switch-the-way logic map to the fringe, the path order and lesson re-decomposition | ALG 7 | 2, 5 |
| `src/lib/engine/types.ts` | ADAPT | Add f_amb, f_sens per step, MVT ladders, concept nodes | ALG 0 | 2 |
| `src/lib/store/*` | KEEP | localStorage with shape checks at load (spec section 7 call) | PRODUCT data | — |
| `src/lib/voice/*` | KEEP | Speech in and out, command matching, screen-reader aware | PRODUCT audio | — |
| `src/lib/claude-lesson.ts`, `src/app/api/lesson` | ADAPT | Off by default behind a developer flag; sample lesson files are the source | spec 7 | 5 |
| `src/app/globals.css` | REPLACE tokens (done) | DESIGN 3 tokens in light, dark and high contrast; old names alias the new ones until every screen is rebuilt. `scripts/contrast.ts` checks 45 pairs | DESIGN 3 | 3 |
| `src/components/paper-stage.tsx`, `stage.tsx` | REPLACED (Phase 7, owner OK 2026-12-09) | Learn and the demo now use `dusk-scene.tsx` + `wren.tsx` like every other story screen; both files deleted | spec 10, 12 | 7 |
| `src/components/piece.tsx` | REPLACED (owner OK 2026-12-10) | Learn, the demo and `/design` use the flat white `Card`; Path is the tree at night with lanterns; file deleted | spec 6, DESIGN 10.10 | 7 |
| `src/components/scene-card.tsx` | ADAPTED | Low dusk scene on top, white sheet below (DESIGN.md 10) | spec 6 | 7 |
| `src/components/welcome-screen.tsx` | ADAPT | "The door"; becomes Chapter 0, The Lowest Branch | spec 5 | 3 |
| other `src/components/*` | ADAPT | Restyle to tokens; story words only in story moments | DESIGN 5, 10 | 3–6 |
| `src/experience/scene-layer.tsx`, `scenes.ts` | REPLACED (owner OK 2026-12-10) | `Story` and `SceneCard` now use the dusk scene and the white sheet (DESIGN.md 10); both files deleted | spec 6, 10 | 7 |
| `src/experience/story.tsx`, `mode.ts`, `use-experience.ts` | KEEP | Beat layout and modes; Movement maps Lively/Calm/Step onto them | DESIGN 9 | 3 |
| `src/app/onboarding` | KEEP | Redirect to `/setup` for old links | — | — |
| `src/app/design` | ADAPTED | Shows the card, the lanterns, type and colour tokens; no paper pieces | DESIGN 3, 5 | 7 |
| `src/app/*` other routes | ADAPT; add `/tasks` (done) | Today, setup, settings, caregiver, learn, path, baseline, subjects, demo stay. New: `/tasks`, `/more`, `/help`, `/story`, `/first-hop` | DESIGN 10 | 3–6 |
| `src/components/nav-links.tsx`, `shell.tsx` | ADAPT (done) | Header links became the bottom tab bar: Today, Tasks, Learn, Path, More | DESIGN 5 | 3 |
| `src/components/today-screen.tsx` | ADAPT (done) | Same reducer and voice loop; now the dusk scene and white sheet, Step n of m, Repeat, Help, Why this step?, job complete, story moments | DESIGN 10.2-10.5 | 3 |
| `src/components/setup-screen.tsx` | ADAPT (done) | Same steps plus "How should Wren talk?" (tone, reading, story); framed as Chapter 0; ends at the first little job | DESIGN 7.5, 9 | 3 |
| `src/components/button.tsx` | ADAPT (done) | 56px, 20px radius, full width on phones, accent primary | DESIGN 5 | 3 |
| `src/lib/voice/commands.ts` | ADAPT (done) | Adds help, why, start and pause | PRODUCT voice | 3 |
| `src/lib/store/settings.ts` | ADAPT (done) | Adds tone, reading and story | DESIGN 9 | 3 |
| `src/data/tasks.json` | ADAPT (done) | Added "Tidy a room" and `status: "sample"` on every task. f_amb and f_sens are the authored `vague` and `sensory` ratings; ladders default to step order. Breakfast, teeth (the morning hygiene routine), dressed stay | spec 9a | 2 |
| `src/data/lessons`, `items`, `curriculum` | KEEP | Maths end to end, English seeded; other subjects hidden from Learn, not deleted | spec 9a | 5 |
| `public/scenes/*` | DELETED (owner OK 2026-12-10) | Photographs do not fit the flat illustrated world; nothing uses them now | spec 6 | 7 |
| `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three` | DELETED (Phase 7, owner OK 2026-12-09) | Only `paper-stage.tsx` used them | spec 12 | 7 |
| `docs/look/`, `docs/art-bible.md` | KEEP (history) | Photos retired 2026-12-10; the art bible is marked retired. `docs/look/originals` (61 MB) is git-ignored and local only | — | 7 |

## Baseline

- Starting commit: `38a3dae` on `restructure`.
- Golden traces added in `tests/characterization/` (Phase 1, Task 1): frozen data fixtures,
  five traces, same output under four timezones.
- Unit tests: 28 files, 542 passed (532 existing + 10 traces). `tsc --noEmit` clean.
- `npm run build`: passes. `npm run lint`: 0 errors.
- e2e (`playwright.chrome.config.ts`, mobile + desktop): 238 passed, 2 failed, both on desktop,
  both present before any Phase 2 change:
  - `learn.spec.ts:81` "a reply that doesn't fit says 'Let's look at it another way'": strict-mode
    violation, the line appears twice on the page.
  - `setup-baseline.spec.ts:36` "keyboard only: the door, setup, and the whole baseline shell":
    30 s timeout in `page.evaluate`.

## Phase 2 results

- `src/core/`: DAG, friction, scheduler, decay, MVT, CSP, learning, task overlay, explain;
  one config file. Pure TypeScript; runs under plain Node (`npm run core:demo`).
- Tests: `tests/core/` (unit, property with a seeded PRNG); Today, summary and demo tests and
  the golden traces moved to the spec rules in the same commit as the wiring. Two more course
  traces pin the checkpoint path (Phase 1 review finding).
- `npm run core:bench` results and every bound are in `COMPLEXITY.md`.

## Phase 3 results

- Wren and the dusk scene are SVG drawn from tokens (`wren.tsx`, `dusk-scene.tsx`); placeholder art.
- Today, the first little job (Chapter 1), Setup as Chapter 0, Tasks, More, Help and the Story gallery.
- Story moments (`src/data/story.ts`, sample content; `src/lib/engine/story.ts`, tested): panel,
  narration, one line, Skip, Play again, Read the words; On / Light / Off.
- `npm run contrast` prints the contrast report (`docs/contrast-report.md`).
- Screenshots: `SHOTS=1 npx playwright test -c playwright.chrome.config.ts tests/e2e/screenshots.spec.ts`
  writes 8 screens at 375 and 1280 px in light, dark and high contrast to `docs/screenshots/phase-3/`.
- Taste critique (taste-skill, run as a review pass only: its website rules on violet, photographs and
  dealt layouts clash with DESIGN.md, which wins). Fixed: Wren hid the last lanterns on phones (lanterns
  now sit left of her); the hill and branch showed a step where they run past the scene on wide screens;
  Wren's bubble border was cut by the sheet in high contrast (the frame is taller when Wren speaks, so the
  bubble sits on the hill below the lanterns); Talk floated at the right, apart from the content column
  (now left-aligned on Today and the first little job, as in Setup). Left: the art is placeholder SVG.
- Owner decision (2026-12-08): after the first little job the app goes to the learning baseline, as the
  existing routing does, not straight to Today as DESIGN.md 7.5 says. The first little job shows only
  before the baseline has started.

## Phase 4 results

- Core CSP (`src/core/csp.ts`, from Phase 2): AC-3, then backtracking with MRV and forward checking;
  soft preferences (good hours H, spread) only order values, so relaxing them means solving
  without them; then the blocking hard rule is named. New: `whyNoSchedule` says it in plain words.
- `tests/core/csp-week.test.ts`: a simulated week (two check-ins a day for both people plus three
  caregiver follow-ups) counted directly: never over the daily limit, never inside the gap, always
  in free time and outside busy times, follow-ups after their task window.
- `planWeek` maps the caregiver plan onto the CSP for Monday to Sunday and relaxes the number of
  check-ins a day before giving up. `checkInNow` shows only the latest due check-in, never more than
  planned and never inside the gap; `tests/engine/checkins-week.test.ts` simulates a week of Today
  open all day (checked every five minutes) and finds no over-notification.
- The Helper (`/helper`, in More): what the helper sees, in their exact words; the Keeper's sharing
  choices (steps, learning, check-in times); the week's check-ins; a link to the caregiver view.
- The caregiver view shows only what the Keeper shares and today's answer to the check-in.
- The helper check-in on Today (DESIGN 7.4 and 7.8 line): Wave back, Wait, Not now; plain words
  ("A check-in from your helper", Say hello, Later) when the story is Light or Off. Wait leaves it
  waiting on Today with no new pop-up. Voice: done/yes says hello, not now says not now.
- Rulings: sharing is on by default (as the caregiver view always showed) and the Keeper can turn
  each part off; check-ins only appear once a helper is set up (a caregiver PIN exists); the week
  starts on Monday so times hold steady; the daily choice offers one or two (the person's limit);
  check-in times can shift as the good-hours history changes, but checkInNow still caps them.
- Owner decision (2026-12-08): sharing with the helper stays on by default. The Keeper can turn each
  part off in More, The Helper.

## Phase 5 results

- Seed courses (SAMPLE, for a teacher to review): `src/data/curriculum/numbers.json`, Basic maths,
  8 lessons in 3 units (counting, adding and taking away, money); `reading.json`, Basic English,
  6 lessons in 3 units. Each lesson is a concept; its `needs` are its prerequisites; its place in
  the course is its difficulty. Every Try question has a usual, a smaller-step and an example way.
- `src/lib/engine/walk.ts`: Wren's Welcome Walk, the no-marks baseline for one course, on the core
  (`nextConcept`, `infer`, `diagnosticDone`, `fringe`). At most 12 questions, a rest after every 4,
  "I need a break" always on screen, saved after every answer. "I'm not sure" counts as not fitting.
  The result is words only: "You already know this.", "Let's learn this next." (the outer fringe),
  "Coming later."
- Course engine (`course.ts`): an optional `known` list from the walk. When it is set, the next
  lesson and "next time" follow the core `learningPath` (Kahn's algorithm with a min-heap: every
  prerequisite first, easiest ready lesson first), with lessons already done counted as known, so
  the course opens deeper lessons as earlier ones are learned. Routines is unchanged
  (characterization tests still pass). Micro-lessons keep Listen, Try, Reflect and switch the way
  of explaining after two answers that don't fit.
- The walk screen (`welcome-walk.tsx`) runs before the first lesson of Basic maths or Basic English:
  the dusk frame with Wren's [D] baseline line in her bubble when the story is on, literal words on
  the sheet, then the results in the order they will be taught, then the first lesson.
- Tests: `tests/engine/walk.test.ts` (15), three more inference-rule tests in
  `tests/core/csp-learning-tasks.test.ts`, `tests/e2e/walk.spec.ts` (Basic maths end to end by touch,
  break and skip, someone just starting, voice, story off), plus the walk in the a11y, keyboard and
  reflow, and screenshot suites (`docs/screenshots/phase-5`).
- Rulings: the first, cross-subject baseline stays (owner decision, Phase 3) and only suggests where
  to start; the Welcome Walk is per course and only for subjects with a concept graph (maths,
  English). Walk questions reuse each lesson's own Try questions, so no second item bank. Money in
  the maths sample is in pounds. Skipping the walk starts at the first lesson. A long Wren line gets
  a taller dusk frame on phones so the bubble never covers the lanterns. The Chapter 3 story moment
  (Learn opened for the first time) is left for the story pass in Phase 6; the walk already shows
  Wren's baseline line.

## Phase 6, step 1 results (characters)

- `wren.tsx`: kept from Phase 3 (five expressions, slow blink and head tilt). New props: `size`,
  `label` (alt text; without it she stays decorative and hidden from screen readers) and `still`
  (no movement; reduced motion and Calm movement already turn it off).
- `characters/neighbours.tsx`: Owl, Sparrow, Heron and Magpie, drawn like Wren, each holding the
  thing of its branch (a letter, seeds, nothing for Heron, a coin with no number on it).
- `characters/person.tsx`: one person drawing with layers (skin tone, hair and hair colour, glasses,
  hearing aid, wheelchair or cane, comfort object, clothes) and plain-word alt text. The Keeper uses
  it; the Helper is the same drawing, waving. The dusk scene's Helper now uses it too.
- `/characters` (not in the nav, not indexed, like `/design`): the character sheet for review, with
  the Keeper builder. Screenshots in `docs/screenshots/phase-6`.
- Tests: `tests/characters.test.ts` (every character file under 15 KB, token colours only, alt text
  for every builder option); `/characters` added to the a11y and keyboard and reflow suites.
- Rulings: the Neighbours are the birds in DESIGN.md 6 and 7.2 (Owl, Sparrow, Heron, Magpie), not the
  Baker, Gardener, Postie and Shopkeeper in Prompt G, which come from the older house theme. The Keeper
  builder lives only on the character sheet: DESIGN.md 6 keeps it out of the app until disabled
  consultants review the options. Skin and hair colours are new art tokens; they stay the same in
  light and dark, and go black with a white outline in high contrast. Prompt G's scenes (door,
  hallway, rooms, house at night) are also from the house theme; the dusk tree replaces them, and the
  next scene work waits for the owners' approval of the characters.

## Phase 6, step 2 results (story pass and task-library sharing)

- Story: Chapters 3 to 6 added to `src/data/story.ts` (sample content; the Chapter 3 and Chapter 6
  lines are the owners' sample narration from DESIGN.md 7.8, the Storm and Letter lines are
  placeholders). `milestone()` in `src/lib/engine/story.ts` unlocks the Storm at 20 finished small
  things, Owl's letter at 35, and First Flight at 50 (or 40 once a learning path has started), never
  by days. A big jump plays them one at a time in story order. On Today, a chapter earned by a Done
  takes the place of the smaller moment, so only one shows. Chapter 3 shows the first time the
  baseline walk opens (`ChapterOnOpen`), or on Learn if the baseline was done before it existed.
  The Story setting rules are unchanged: Light shows chapters only, Off shows none.
- Sharing: `src/lib/engine/share.ts` turns one person's version of a task (the template with their
  smaller steps built in) into a template, and reads one back at a trust boundary: shape and limits
  checked, unknown fields dropped, every step after the ones it needs, no loops (core `validate`),
  medicine steps refused, and a fresh id so it never replaces a task. No name, progress, history,
  entry level or timing goes out. `src/lib/store/library.ts` keeps added tasks in this browser;
  Today, the caregiver view and the Helper use sample plus added tasks. The Tasks screen has a
  "Share or add a task" section (copy, save as a file, paste to add, remove).
- Tests: `tests/engine/story.test.ts` (milestones), `tests/engine/share.test.ts` (round trip, no
  personal data, refusals), `tests/e2e/story.spec.ts` (Chapter 3, the Storm), `tests/e2e/share.spec.ts`.
  The e2e seed for a finished baseline now also marks Chapter 3 as seen, as it would be in real use.
- Rulings: the later neighbour visits and the "new branch" moment had no milestone numbers in
  DESIGN.md; the owners chose them on 2026-12-10 and both are now built (see below). Real-user testing (co-design, DESIGN.md 7.7) cannot be done by Claude Code and is
  still a release gate.

## Phase 7 results (hardening and report evidence; Prompt H)

- REPORT_EVIDENCE.md: algorithm table with complexity, correctness arguments and tests; CLI demo
  excerpt; a fresh benchmark run; test totals; the accessibility pass; Lighthouse accessibility and
  performance; screenshot index; the PRODUCT.md "Done when" list with evidence; and what could not
  be verified.
- Settings has a "Your data" section (DESIGN.md 11: easy export and delete): save a copy of every
  `first-step-*` key as a file, or delete them all after one plain question. Tested in
  `tests/e2e/settings.spec.ts`.
- New `tests/e2e/screen-reader.spec.ts`: with a screen reader on, the app voice never speaks by
  itself and the live region carries the words; with reduced motion, no endless animation runs on
  Today.
- `scripts/lighthouse.mjs` falls back to the installed Chrome when Playwright's Chromium is missing,
  and `CATEGORY=performance` reports timings. `.claude/launch.json` has a production server on 3001.
- Rulings: Lighthouse performance is 49 to 90 on a simulated slow phone; the three.js paper stage
  (948 KB chunk) on Learn and the demo is the biggest cost. DESIGN.md 12 rules out three.js, so
  replacing it with SVG was flagged for the owners (approved and done, see the follow-up below). Playwright's bundled Chromium is missing
  from D:\ms-playwright; tests run with `-c playwright.chrome.config.ts` (installed Chrome).

## Phase 7, follow-up: the paper stage replaced (owner approved 2026-12-09)

- Learn and the demo show the dusk scene instead of the three.js paper stage. On Learn a lantern
  lights for each idea done in the lesson; Wren is curious while learning, cheers when an answer
  fits and stays calm when it doesn't; all lanterns are lit at the end. On the demo a lantern lights
  for each moment of the week, and Wren is curious when a step was made smaller. No bubble on
  either, so every word stays on the sheet. Reduced motion keeps Wren still, as on Today.
- Deleted `paper-stage.tsx` and `stage.tsx`; uninstalled `three`, `@react-three/fiber`,
  `@react-three/drei` and `@types/three`. The flat fallback with its ad-hoc colour went with them.
- Critique pass on the new screens (taste-skill is built for marketing sites, so only its app-relevant
  checks were used; DESIGN.md wins): on phones the lesson's dusk scene is lower (`short`), so more of
  the idea shows above the action band; in sharing, Copy (now the primary button) and Save as a file
  come before the raw text, which is labelled as the manual fallback.

## Video removed (owner approved 2026-12-10)

- `public/clips/*` (two muted loops, 2.2 MB), the `Clip` player in `src/experience/scene-layer.tsx`,
  the `clip` field in `scenes.ts` and `scripts/flash-check.mjs` (it only checked those clips) are
  deleted, per DESIGN.md 12 ("no video"). The Moving scene setting stays: every still now drifts
  slowly, as stills without a clip already did; less motion keeps them still. The e2e test for the
  loop now checks that no video plays, and the clip-failure test went with the clips.

## The Storm's rain (2026-12-10)

- DESIGN.md 7 says rain and wind arrive in Chapter 4. `DuskScene` takes `rain`, set only on the
  Storm moment: slanted SVG lines in the ink token at low opacity, falling one slow even step
  (`rain-fall`, 1.8 s, linear). Reduced motion and the less-motion setting hold it still. Drawn
  in code, no generation credits. The Storm e2e test checks the rain and that reduced motion
  stops it; the Storm screenshots in `docs/screenshots/phase-6` were retaken.

## Neighbour visits (owners chose "every 15 steps", 2026-12-10)

- After Owl's letter (35), a neighbour returns every 15 finished steps: Sparrow at 50, Heron at
  65, Magpie at 80 (`VISITS` in `src/lib/engine/story.ts`). First Flight is also due at 50 and
  comes first; Sparrow shows on the next finished step. `milestone` stays O(1): three fixed checks.
- Each visit is a story moment (`sparrow-visit`, `heron-visit`, `magpie-visit` in
  `src/data/story.ts`), not a chapter, so the Light story setting leaves them out (DESIGN.md 7.7
  lists "a neighbour visit" apart from "each chapter"). Each leaves a short note; the neighbour
  stands on the hill in the dusk scene, drawn from `characters/neighbours.tsx`. SAMPLE CONTENT.
- Tests: three new unit tests (order, First Flight first, Light and Off), one changed assertion
  (after the finale Sparrow is now due, not nothing), a Heron e2e test, and `magpie-visit`
  screenshots in `docs/screenshots/phase-7`.

## The new branch moment (owners chose "starting a new subject", 2026-12-10)

- The story log keeps `branches`: the subjects opened, in order (optional field, checked at the
  trust boundary). `openBranch` in `src/lib/engine/story.ts` adds a subject the first time its
  lessons open (after any Welcome Walk) and plays `new-branch` for the second subject and later
  ones; the first branch is Chapter 3's. Like other moments it is at most once a day, never over
  another moment, On only. Wired through `useBranchMoment` on the course screen, whose voice hears
  only "skip" while it is open. SAMPLE CONTENT.
- People who opened subjects before this change have no `branches` yet, so the next subject they
  open counts as their first and gets no moment.
- Tests: three unit tests, one e2e test, `new-branch` screenshots in `docs/screenshots/phase-7`.

## Photo scenes replaced by the dusk scene (owner approved 2026-12-10)

- `Story` (the door, the baseline intro) and `SceneCard` (subjects, baseline questions, lessons)
  now use the DESIGN.md 10 frame: the dusk scene at the top and one white sheet below. Every word,
  button and voice command is unchanged. Step by step (Next and Back) stays.
- The Scenes setting keeps its three choices. Moving now means Wren blinks and breathes; Still
  means nothing moves. The scroll-driven scene swap, the drift animation, `scenesAnimate`, the
  "Describe this scene" text (the dusk scene is decorative) and the nine photographs (299 KB) are
  gone, with `scene-layer.tsx` and `scenes.ts`.
- Tests: the existing door, baseline and scene-mode e2e tests served as characterization tests.
  The photo tests now check the dusk scene: Moving makes Wren blink, less motion stops her, and
  the door's scene is SVG hidden from screen readers. Screenshots: `welcome`, `baseline-intro`,
  `baseline-question`, `subjects`, `lesson-start` in `docs/screenshots/phase-7`.

## Paper pieces replaced by cards and the tree at night (owner approved 2026-12-10)

- Learn and the demo show each step, question and idea on a flat white `Card` (24px radius, ink
  edge in high contrast). Nothing is tilted and there is no indigo tab. The demo's path shows each
  subject with its state as a word.
- Path (DESIGN.md 10.10) is the dusk scene at night with one lantern lit per familiar subject, and
  an ordered list of buttons below. Owner-approved mapping from the engine's states to the lantern
  words: comfortable is lit, the next lesson is current, growing is resting, the rest are ahead.
  Buttons read "Animal names, lit" and so on (`lanternWord`, `stoneLabel` in `src/lib/engine/path.ts`).
  Tapping still opens the details and the lesson button.
- `piece.tsx` deleted. `.paper-cut` and `.paper-lift` stay: the caregiver and settings screens
  still use them as plain soft-card helpers.
- Tests changed with approval: Path labels (`up next`, `growing now`, `comfortable`, `next when
  you're ready`) became `current`, `current`, `lit`, `ahead`. Screenshot `path` added to phase 7.

## Voice matching and a livelier Wren (owner approved 2026-12-10)

- Voice: the browser's recogniser has no sensitivity setting, so the app now reads what it
  hears more kindly. Commands and screen choices accept known sound-alikes ("dun", "necks",
  "hep") and one-letter slips of words 4 letters or longer ("nest" for "next"), but only after
  exact words were tried in every guess, and never by changing a word the screen itself
  listens for ("step" stays "step"). 5 guesses instead of 3; the microphone waits about 40
  seconds of silence instead of 20; listening uses the device's English (en-IN, en-GB) when
  it has one (`deviceEnglish` in `src/lib/voice/listen.ts`).
- Wren (`src/components/wren.tsx`): besides the blink she breathes, and every 4 to 9 seconds
  does one small thing (looks around, ruffles her wings, or takes a little hop). A tap makes
  her hop and chirp (the chirp follows the Chime setting). A newly lit lantern makes her hop
  toward the lanterns, cheering makes her flap, another mood makes her nod, and she leans in
  while the microphone is on (Today and Learn). One act at a time; a tap replaces the running
  one. Every movement is a CSS class, switched off by reduced motion and the Less motion setting.
- Owner decision (2026-12-10): Wren keeps moving on Today, Learn and the demo whatever the
  Scenes setting says (Still is the default); only reduced motion or Less motion stops her
  there. The Scenes setting now says it covers the story screens. Setup, the first hop and the Welcome Walk do not pass the listening lean yet.
- Tests: `tests/voice/commands.test.ts` (near-misses, device English), `tests/e2e/wren.spec.ts`
  (tap hop, idle acts, listening lean, less motion). Playwright now takes `PORT`, because
  another program on this laptop held port 3000.

## Faster voice answers (2026-12-10)

- The browser only finishes a phrase after about a second of quiet. Now a guess that already
  names something the screen does (a command, an answer, a setup choice) is acted on once it
  has stayed the same for 0.3 s (`STEADY_MS` in `src/lib/voice/listen.ts`). A guess still
  growing ("not" before "not now") restarts the wait; anything the screen doesn't know waits
  for the browser's pause as before. Tests: `tests/voice/listen.test.ts`.

## Microphone stays on; questions read after an answer (2026-12-10)

- Owner request: once the microphone is on it stays on everywhere. The carry-over between
  screens moved from `screen-voice.ts` into `useVoiceLoop`, so Today and Learn keep it too
  (also across screens with no voice of their own, such as Tasks). Silence no longer switches
  it off; only "stop", the Talk button or a microphone problem does.
- After an answer the loop waits 250 ms (`REPLY_GAP_MS`) before listening again, so the reply
  or next question starts first; opening the microphone could cut it off on phones.
- Learn now reads its first question aloud on arrival (as Today does), unless the person said
  they use a screen reader.
- Tests: two new cases in `tests/e2e/voice.spec.ts`; the voice-only setup test is marked slow.

## Voice no longer loops on its own help line (2026-12-10)

- Owner report: "stuck on try saying next or back". The microphone could hear the end of the
  app's own help line through the speakers, not understand it, and say the help again.
- Now: the loop waits 300 ms after the app speaks before listening (`ECHO_GAP_MS`); speech
  the screen doesn't understand and that is made only of words the app just said is ignored
  (`isEcho` in `use-voice.ts`); and the help line is said once, with further misses in a row
  only shown on screen (`screen-voice.ts`, Learn). Tests: `tests/voice/listen.test.ts`
  (isEcho), `tests/e2e/voice.spec.ts` (help said once, echo ignored, real answer still works).

## First Hop was silent after setup (2026-12-11)

- Owner report: no speech on "Go to a window". Leaving setup cuts its own line (cancelSpeech),
  and First Hop queued its first line in the same tick; Chrome drops an utterance queued right
  after cancel(). `speak.ts` now remembers when speech was last cut and waits 50 ms before
  starting a line queued within 250 ms of a cut, whichever screen made the cut.
  Tests: two cases in `tests/voice/speak.test.ts`.

