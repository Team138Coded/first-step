# Phase 1: Audit and characterization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pin what the app does today with golden-trace tests, record a verdict for every existing part in MIGRATION_PLAN.md, and bring DESIGN.md in line with the approved Small Wings design. No behaviour changes.

**Architecture:** Golden traces run the existing pure engine (`src/lib/engine/`) on frozen copies of today's data and store the full output as Vitest snapshots. Phase 2 rewrites a snapshot only in the same commit that deliberately changes that behaviour, so every change shows up as a reviewed diff.

**Tech Stack:** Next.js 16.4, TypeScript, Vitest (`toMatchSnapshot`), Playwright (`playwright.chrome.config.ts`).

**Spec:** `docs/superpowers/specs/2026-12-07-first-step-restructure-design.md` (read sections 4 to 9a first). Also CLAUDE.md, ALGORITHMS.md, PRODUCT.md, DESIGN.md.

## Global Constraints

- Branch `restructure` only. Never commit to or touch `main`. Never push.
- No edits under `src/` in this phase. `git diff --stat 38a3dae -- src` must stay empty.
- No deletion, rewrite or move of working code. DELETE verdicts are recorded, not carried out.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Copy written for DESIGN.md goes through the humanizer skill; owner-supplied copy is not rewritten.
- Story text stays marked "sample content until reviewed".
- DESIGN.md section 3 (tokens and rules) and section 13 (review gate) are not changed.

## Review Focus

1. **Traces that depend on the clock or timezone.** The same trace must give the same snapshot under `TZ=UTC` and `TZ=Asia/Karachi`, with no `Date.now()` input. Task 1 runs both.
2. **Traces that drift because data changed, not the engine.** Phase 2 adds "tidy a room" and friction fields to `src/data/tasks.json`. The traces must read frozen fixtures, not `src/data`, so a data edit cannot move them. Task 1 builds the fixtures.
3. **Snapshots written from a modified engine.** If anything under `src/` changed before the snapshots were written, they pin the wrong behaviour. Task 1, Step 1 checks the diff is empty.
4. **DESIGN.md edits that quietly change rules.** The story rewrite must not touch tokens, contrast rules, motion limits or the review gate. Task 3 diffs those sections.
5. **Flaky or already-failing e2e tests mistaken for regressions later.** Record the exact baseline counts and failing test names now. Task 4 records them in MIGRATION_PLAN.md.

---

### Task 1: Golden-trace characterization tests

**Files:**
- Create: `tests/characterization/fixtures/` (copies, see Step 2), `tests/characterization/fixtures/index.ts`
- Create: `tests/characterization/today-trace.test.ts`, `demo-week.test.ts`, `checkins.test.ts`, `baseline-trace.test.ts`, `course-trace.test.ts`
- Snapshots: written by Vitest to `tests/characterization/__snapshots__/`

**Interfaces:**
- Consumes (existing, unchanged): `openToday`, `act`, `view` from `@/lib/engine/today`; `demoFrames` from `@/lib/engine/demo`; `scheduleCheckins`, `checkinSentence` from `@/lib/engine/checkins`; `FRESH_BASELINE`, `baselineAct`, `baselineView`, `baselineProfile` from `@/lib/engine/baseline`; `suggest` from `@/lib/engine/suggest`; `freshCourse`, `courseAct`, `courseView` from `@/lib/engine/course`.
- Produces: `fixtures/index.ts` exporting `tasks: Task[]`, `topics: Topic[]`, `bank: Bank`, `routines: Subject`. Phase 2 imports these to rerun the same traces against `src/core/`.

- [ ] **Step 1: Confirm the engine is untouched**

Run: `git diff --stat 38a3dae -- src`
Expected: no output.

- [ ] **Step 2: Freeze the data**

Copy, byte for byte: `src/data/tasks.json`, `src/data/topics.json`, `src/data/curriculum/routines.json`, `src/data/items/*.json` into `tests/characterization/fixtures/` (items under `fixtures/items/`). Write `fixtures/index.ts` to build `bank` exactly as `src/data/index.ts` lines 24 to 32 do, from the fixture copies.

- [ ] **Step 3: Write `today-trace.test.ts`**

Run this script through the reducer, with the fixture tasks and `EVEN_WEIGHTS`. `"open"` calls `openToday(state, tasks, day)`; anything else calls `act(state, action, tasks, day)`. After each entry, push `{ day, action, view: view(state, tasks), state }`.

```ts
const SCRIPT: [string, "open" | TodayAction][] = [
  ["2026-01-05", "open"], ["2026-01-05", "done"], ["2026-01-05", "notNow"], ["2026-01-05", "notNow"],
  ["2026-01-05", "smaller"], ["2026-01-05", "done"], ["2026-01-05", "again"], ["2026-01-05", "done"],
  ...Array.from({ length: 3 }, (_, d) => [
    [`2026-01-0${6 + d}`, "open"], ...Array(6).fill([`2026-01-0${6 + d}`, "done"]),
  ]).flat(),                                   // three full days: should rise
  ["2026-01-12", "open"], ["2026-01-12", "done"], ["2026-01-12", "done"], ["2026-01-12", "done"], // after a 4-day gap: should drop
];
```

Assertion: `expect(trace).toMatchSnapshot()`. Also assert in plain terms, so a reader sees the intent: some entry's state shows a higher start level after 2026-01-08 than on 2026-01-05, and the 2026-01-12 open shows a lower one than 2026-01-08 (read the level field name from `today.ts`). If the trace shows no rise or no drop, add more "done" entries per day (or a longer gap) until it does. Never change the engine to make it happen. The point is to pin both transitions.

- [ ] **Step 4: Write `demo-week.test.ts`**

`expect(demoFrames(tasks, topics)).toMatchSnapshot()` with fixture data.

- [ ] **Step 5: Write `checkins.test.ts`**

Three rule sets, each snapshotting `{ times: scheduleCheckins(r), sentence: checkinSentence(times) }`:
- normal: caregiverFree `[{start:540,end:720},{start:960,end:1140}]`, personRoutine `[{start:480,end:1260}]`, minGap 90, maxPerDay 3;
- no overlap: caregiverFree `[{start:300,end:360}]`, personRoutine `[{start:480,end:1260}]`, minGap 90, maxPerDay 3;
- tight: same as normal with minGap 240, maxPerDay 2.

- [ ] **Step 6: Write `baseline-trace.test.ts`**

Three answer policies, each run from `FRESH_BASELINE` with `{type:"start"}`, then looping on `baselineView`: when it shows an item, answer `{type:"answer", itemId, choice, by:"hand", heardAgain:false}`; when it shows a rest or break, send `{type:"carryOn"}`; stop when it shows the end (read the view kinds from `baseline.ts`; cap at 200 actions and fail if hit). Policies: always choice `0`; always `"notSure"`; choice `0` on even turns and `"notSure"` on odd. Snapshot `{ answers, profile: baselineProfile(answers, bank), suggestions: suggest(<profile's per-domain list>) }`.

- [ ] **Step 7: Write `course-trace.test.ts`**

`freshCourse(routines, "building")`, then drive `courseAct` from `courseView` until the course view says it is complete or 200 actions pass (fail if hit). Policy: every check answered as fitting, except the 2nd lesson, which misses twice before fitting (read the action and note names from `course.ts`). Snapshot the list of `{ action, view }`.

- [ ] **Step 8: Run and write the snapshots**

Run: `npx vitest run tests/characterization`
Expected: 5 files pass, snapshots written. Open the `.snap` files and check they hold real step text and times, not `undefined` or empty arrays.

- [ ] **Step 9: Check clock and timezone independence**

Run in Git Bash: `TZ=UTC npx vitest run tests/characterization` then `TZ=Asia/Karachi npx vitest run tests/characterization`
Expected: both PASS with no snapshot written or updated.

- [ ] **Step 10: Run the whole unit suite**

Run: `npx vitest run`
Expected: all pass (532 before this task, plus the new ones).

- [ ] **Step 11: Commit**

```bash
git add tests/characterization
git commit -m "Pin current engine behaviour with golden traces"
```

---

### Task 2: MIGRATION_PLAN.md

**Files:**
- Create: `MIGRATION_PLAN.md`

**Interfaces:**
- Produces: the table later phases update. Columns: `Part | Verdict | Reason | Spec | Phase`.

- [ ] **Step 1: Write the table with these verdicts**

Read each file before writing its reason, in one line. If reading shows a verdict is wrong, change it and say why in the reason.

| Part | Verdict | Spec | Phase |
|---|---|---|---|
| `src/lib/engine/graph.ts` | ADAPT to `src/core/dag.ts` (Kahn, incremental in-degree, overlay) | ALG 1 | 2 |
| `ease.ts` | ADAPT to `src/core/friction.ts` (weights, user multipliers, dominant feature) | ALG 2 | 2 |
| `picker.ts` | REPLACE with `src/core/scheduler.ts` (P_hat, max-heap) | ALG 3 | 2 |
| `smaller.ts` | ADAPT to `src/core/decay.ts` (keep authored finer steps; D score replaces 2-skip rule) | ALG 4 | 2 |
| `steady.ts` | ADAPT to `src/core/mvt.ts` (ladder, sigma, one success per day) | ALG 5 | 2 |
| `checkins.ts` | REPLACE scheduling with `src/core/csp.ts`; KEEP `timeInWords`, `checkinSentence` | ALG 6 | 2, 4 |
| `today.ts` | ADAPT: reducer stays, calls `src/core` | ALG 3–5 | 2 |
| `summary.ts`, `suggest.ts` | KEEP (plain sentences, no numbers shown) | PRODUCT | — |
| `demo.ts` | ADAPT to rerun on `src/core` | ALG 8 | 2 |
| `baseline.ts`, `mastery.ts` | REPLACE with concept-DAG diagnostic (KNOWN, UNKNOWN, UNRESOLVED) | ALG 7 | 2, 5 |
| `recommend.ts`, `path.ts`, `learn.ts`, `course.ts` | ADAPT to `src/core/learning-path.ts` | ALG 7 | 2, 5 |
| `types.ts` | ADAPT (add f_amb, f_sens, ladder) | ALG 0 | 2 |
| `src/lib/store/*` | KEEP (localStorage, spec section 7 call) | PRODUCT data | — |
| `src/lib/voice/*` | KEEP | PRODUCT audio | — |
| `src/lib/claude-lesson.ts`, `src/app/api/lesson` | ADAPT: off by default behind a developer flag | spec 7 | 5 |
| `src/app/globals.css` | REPLACE kraft tokens with DESIGN 3 tokens | DESIGN 3 | 3 |
| `src/components/paper-stage.tsx`, `piece.tsx` | REPLACE with dusk-tree scene and white sheet | spec 6 | 3 |
| other `src/components/*` | ADAPT (restyle, story words only in story moments) | DESIGN 5, 10 | 3–6 |
| `src/experience/scene-layer.tsx`, `scenes.ts` | REPLACE photos and clips with SVG tree scenes | spec 6 | 3 |
| `src/experience/story.tsx`, `mode.ts`, `use-experience.ts` | KEEP (Movement maps to modes) | DESIGN 9 | 3 |
| `src/app/*` routes | ADAPT; add `/tasks` | DESIGN 10 | 3–6 |
| `src/data/tasks.json` | ADAPT: add tidy a room, f_amb, f_sens, ladders | spec 9a | 2 |
| `src/data/lessons`, `items`, `curriculum` | KEEP; non-maths/English hidden from Learn | spec 9a | 5 |
| `public/scenes/*`, `public/clips/*`, `scripts/flash-check.mjs` | DELETE, only with owner OK | spec 6 | 6 |
| `three`, `@react-three/*` (used only by `paper-stage.tsx`) | DELETE with `paper-stage.tsx`, only with owner OK | spec 6 | 6 |
| `docs/look/`, `docs/art-bible.md` | KEEP until Phase 6 review (superseded by spec 6) | — | 6 |

- [ ] **Step 2: Add a "Baseline" section**

Commit `38a3dae`; unit test count from Task 1 Step 10; e2e results go in from Task 4.

- [ ] **Step 3: Commit**

```bash
git add MIGRATION_PLAN.md
git commit -m "Add migration plan with a verdict for every part"
```

---

### Task 3: DESIGN.md to Small Wings

**Files:**
- Modify: `DESIGN.md` sections 6 (art bible), 7 (story), 10 (screens), 12 (tech notes)

**Interfaces:**
- Consumes: spec sections 5 and 6 (story, chapters, look, Movement mapping).

- [ ] **Step 1: Rewrite section 7**

Replace the House story with Small Wings from spec section 5: premise, Wren, the Keeper, Neighbours (Owl, Sparrow, Heron, Magpie), the Helper at the foot of the tree, story words for each product event, the chapter table, format rules (keep 7.6's rules as they are, swap House wording for tree wording), and sample narration. Keep the emotional line "You are not behind. You are arriving." Mark the section "sample content until reviewed".

- [ ] **Step 2: Update sections 6, 10 and 12**

Section 6: the house becomes the tree on the lavender hill with paper lanterns; Wren and the Keeper stay; note the Keeper character builder is deferred (spec 9a). Section 10: Today, Step, Job complete, Learn (the Library Branch with one branch per subject), Path (tree at night) as in spec 6. Section 12: Next.js (not Vite), `motion`, SVG drawn in code; no three.js, no video.

- [ ] **Step 3: Run the humanizer skill on the new prose**

Apply it to text Claude wrote only.

- [ ] **Step 4: Check that the rules did not move**

Run: `git diff 38a3dae -- DESIGN.md`
Expected: no changed lines in sections 1 to 5, 8, 9, 11 and 13.

- [ ] **Step 5: Commit**

```bash
git add DESIGN.md
git commit -m "DESIGN.md: Small Wings story and the dusk tree"
```

---

### Task 4: Phase 1 verification

**Files:**
- Modify: `MIGRATION_PLAN.md` (Baseline section)

- [ ] **Step 1: Build, lint, unit**

Run: `npm run build`, then `npm run lint`, then `npx vitest run`
Expected: build succeeds; lint has 0 errors; all unit tests pass.

- [ ] **Step 2: e2e**

Run (background, it takes several minutes): `npx playwright test -c playwright.chrome.config.ts`
Expected: record passed and failed counts and every failing test name. Do not fix failures in this phase.

- [ ] **Step 3: Record and commit**

Write the numbers from Steps 1 and 2 into MIGRATION_PLAN.md's Baseline section.

```bash
git add MIGRATION_PLAN.md
git commit -m "Record Phase 1 baseline results"
```

- [ ] **Step 4: Stop**

Report exactly what ran and its results. Wait for the owner before Phase 2.
