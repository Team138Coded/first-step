# First Step restructure: design

Date: 2026-12-07. Branch: `restructure` (never `main`).
Sources, in priority order: ALGORITHMS.md, PRODUCT.md, DESIGN.md. This doc records the
owners' answers and the calls made on their behalf; where it states a value, that value
wins over a CONFIRM in those files.

## 1. Intent

First Step helps people who freeze at starting a task (ADHD, autism profiles, intellectual
and learning disabilities) and blind or low-vision users. It hands over one small step at a
time, picks the easiest one to start, and adapts. It is a CSC 301 (Design & Analysis of
Algorithms) project: the demo needs a working prototype, and the report needs tests,
complexity notes and benchmarks for each algorithm.

Owner direction from this session:
- The algorithms run behind the scenes. They are never shown on screen: no scores, no
  numbers, no formulas. The only trace is the one-sentence "Why this step?" in plain words.
- The look is soft lavender, after the owner's reference (pastel widget cards, grainy
  lavender-to-pink backdrops, outlined flat art, focus rings).
- A story with Wren is required, to keep people coming back. The owner chose **both** a
  daily companion and chapters, and approved the "Small Wings" story (section 5).
- Everything else was handed to Claude Code to decide. Those calls are marked **(call)**.

## 2. Goals, non-goals, anti-goals

Goals
- The six core algorithms in `src/core/`, to spec, with tests, a correctness note, complexity
  notes, benchmarks and a CLI demo.
- The full task pipeline on 3 demo tasks (make breakfast, morning wash, tidy a room), usable
  by voice alone, by keyboard alone, and with a screen reader.
- The dusk-tree look (Direction B) and the Small Wings story on every screen listed below.
- The learning add-on: no-marks baseline and an adaptive path for basic English and maths.

Non-goals (this semester)
- Multi-language voice, accounts or sync, uploaded-notes-to-graph conversion, task-library
  sharing beyond export/import of a stripped JSON template.
- Medical, medication or hazardous tasks (stove, knives) in the demo library.

Anti-goals: it fails even if it technically works when
- any screen shows a score, mark, "wrong", lost streak, overdue count or red warning;
- a story line replaces or hides an instruction;
- something only works by sight, or only by sound;
- the app speaks over a running screen reader;
- anything flashes, or motion cannot be calmed.

## 3. Approaches considered

1. **Adapt in place (chosen).** Keep the Next.js app, voice, storage and accessibility tests.
   Pin current engine behaviour with tests, build `src/core/` to spec (reusing what matches),
   connect screens through a thin layer, then restyle and replace the scene layer.
   Slower to look new; nothing that works is lost; matches CLAUDE.md.
2. Rebuild the screens from scratch on the new core. Consistent look sooner, but throws away
   working voice and accessibility code. Rejected.
3. Restyle first, algorithms later. Shows lavender sooner, but algorithms are priority 1 for
   the course. Rejected.

## 4. Current state (what the builder starts from)

- Next.js 16.4, React 19.3, Tailwind 4, `motion`, Vitest, Playwright with axe.
- `src/lib/engine/` (about 1,500 lines, pure TS) already has partial versions of most
  algorithms: `graph.ts` (ready set), `ease.ts` (four friction features, even weights),
  `picker.ts` (choose next), `smaller.ts` (split after 2 skips), `steady.ts` (start level,
  missed days), `checkins.ts` (caregiver windows), `baseline.ts`, `mastery.ts`,
  `recommend.ts`, `path.ts`, `learn.ts`. None follows ALGORITHMS.md's formulas exactly.
- Storage is localStorage via `src/lib/store/persisted.ts`, with shape checks at load.
- Theme is kraft paper and indigo (`src/app/globals.css`). Scenes are photographs of a brick
  house (`public/scenes/`) plus video loops (`public/clips/`). `src/experience/` holds the
  story layer and the Cinematic/Calm/Step experience modes.
- `/api/lesson` and `src/lib/claude-lesson.ts` generate lessons with a Claude model.
- `three` and `@react-three/*` are installed.

## 5. The story: "Small Wings" (sample content until reviewed)

Premise. An old tree stands on a lavender hill at dusk. Wren, the smallest bird, never learned
to fly: when she looks down, she freezes. The other birds have gone to the warm side of the
valley. The Keeper (the user) finds her on the lowest branch. Wren: "Everyone says just fly.
Nobody says how." They start with one hop. Wren's fear mirrors the user's, and she improves
one hop at a time alongside them.

Daily companion (always on unless Story is Off)
- Wren sits in the dusk scene on Today with a greeting that refers to the last finished step
  ("Yesterday you opened the curtains. I practised my hop."). No guilt lines ever: Wren is
  never sad because the user was away.
- Moods from the existing sheet: calm (default), curious (new task), cheering (Done),
  sleepy (evening), worried (only inside the Storm chapter, about the storm).
- Each finished step lights a paper lantern on the tree. Lanterns never go out; older ones
  rest (pale, still visible).
- Tap Wren: she chirps (sound optional) and blinks.

Story words for product events (story moments only, never on instruction text)
- Easiest first: "Wren thinks this is a good one to start with."
- Level up: "Wren trusts you with a little more."
- Kind reset: "Let's start from the lower branch today."
- Smaller steps: "I'll break this jump into little hops."
- Helper check-in: "A friend waves from the foot of the tree." Options: wave back, wait, not now.

Chapters (call: unlock by finished steps, never by days)
| # | Title | Unlocks when | Product moment |
|---|-------|--------------|----------------|
| 0 | The Lowest Branch | first launch | Setup |
| 1 | The First Hop | first step done | first lantern |
| 2 | Wind Practice | first level up | MVT escalation explained in story |
| 3 | The Library Branch | Learn opened first time | baseline is a walk along the branch; each subject is a branch |
| 4 | The Storm | 20 steps done | Wren is frightened; the Keeper helps her breathe slowly ("I couldn't have done that alone.") |
| 5 | Letters on the Wind | 35 steps done | Owl, Sparrow, Heron and Magpie return (one note each at later milestones) |
| 6 | First Flight | 50 steps done, or 40 + one course path started | Wren flies one loop; Path at night; "I didn't fly all at once. One hop at a time. So did you." |
| — | Open Sky | after 6 | seasonal notes; reviews framed as "tending the lanterns" |

A kind reset also plays a short moment. The Storm chapter shows Wren calming herself with the
Keeper's help; it makes no health or therapy claim and teaches nothing clinical.

Format (from DESIGN 7.6): one panel, 5 to 15 seconds of narration, one line of text, Skip
always visible, transcript ("Read the words"), replay from Story gallery in More.
Story setting: On (default), Light (chapters only), Off.

Lines written by Claude Code go through the humanizer skill and are marked sample content.

## 6. Look: Direction B, dusk tree (approved mockups)

Mockups: `.superpowers/brainstorm/*/content/today-directions.html` (option B) and
`screens-b.html`. Kept locally, not committed.

- Upper part of Today, Step and Done: an SVG dusk scene (lavender to blush to peach grain
  gradient, a plum-outlined branch, lanterns, Wren). `aria-hidden`; meaning is in the text.
- Lower part: a plain white sheet (24 to 28px radius) holding all instructions and buttons.
  Text never sits on the gradient.
- Today: Wren's speech bubble, "Your next step" sheet with step text, duration chip, Done,
  Make it smaller, Not now, "Why this step?". Second quiet card for next lesson if Learn is on.
- Step: progress ring with "Step 2 of 5" as text, step in 28 to 32px bold, Done, Make it
  smaller, Not now, Repeat, Help.
- Job done: one lantern warms over 400ms (no pulse, no flash), Wren cheers, optional chime,
  optional streak line, "Another small thing" / "That's enough for now".
- Chapter moment: full illustration, serif title, one line, Play again, Read the words, Skip.
- Path: the tree at night (dark tokens) with an ordered list beside or below it giving each
  item's state in words: lit, current, resting, ahead.
- Tabs: Today, Tasks, Learn, Path, More (labels always visible).
- Tokens: exactly DESIGN.md section 3. **(call)** Dark pastels and the high-contrast theme
  are derived by the builder and must pass the contrast test; no other ad-hoc colours.
- Font: Atkinson Hyperlegible Next (already installed) for everything; a soft serif only for
  chapter titles. **(call)** "Next" is accepted as the DESIGN font.
- Art: layered SVG drawn in code, starting from `art/wren-sheet.svg`. No image or video
  generation credits. **(call)**
- Movement setting maps to the existing experience modes: Lively = Cinematic (gentle
  parallax, Wren idle blink and tilt, lantern warm), Calm = still art, Step = buttons instead
  of scrolling. `prefers-reduced-motion` forces Calm unless the user chooses otherwise.

Retire (only after the owner OKs the deletion in Phase 6): `public/scenes/*` photographs,
`public/clips/*`, `scripts/flash-check.mjs` if no longer used, `three` and `@react-three/*`
if unused. Until then they stay in place.

## 7. Algorithms: decisions and filled gaps (all in one config file)

The spec's defaults are accepted as written: w_k = 0.25 each; alpha 0.3, beta 0.2, gamma 0.2,
n 10; decay half-life 3 days, rho 0.5, theta_split 2.0, theta_merge 0.5, M 3; N_up 3; W 3 days.

Calls on open items:
- **Reset level:** l <- max(l - 1, 1). One step back, not to the bottom.
- **N_down:** 3 consecutive failed starts of the MVT.
- **Streak unit:** at most one success per task type per local day counts toward sigma.
- **Time-sensitive rule:** not built. No time-sensitive tasks exist in the demo. Documented in
  the report as future work with the question for the instructor.
- **f_amb and f_sens:** authored per step in the task data, each in [0,1], marked sample.
  f_phys and f_nov use the spec's formulas.
- **R:** weighted mean of the last n outcomes for the task type, weight 0.8^i for the i-th most
  recent (i from 0). 0.5 when no attempts.
- **H:** 8 buckets of 3 hours (local time). 0.5 until a bucket has 3 attempts.
- **K:** decays with the same 3-day half-life as D; +1 per skip or "not now" on that step.
- **Scheduler ties:** higher P_hat, then lower F, then oldest task, then step id (lexical).
- **Generic split** (no authored children), reworded so it assumes no sight or standing:
  "Get ready to start" -> "Get close to where it happens" -> "Find the first thing you need"
  -> original step.
- **Explain sentence:** built from the dominant friction feature or the scheduler's top term,
  in plain words ("It is the easiest thing to start right now."). Never a number.
- **CSP:** horizon 7 days of 15-minute slots; at most 2 check-ins per day for the user and 3 for
  the caregiver; at least 90 minutes between notifications to the same person. Values in config.
- **Learning diagnostic:** split answers (one right, one wrong) get one tie-break item; if
  still split, the concept stays UNRESOLVED and the walk moves on. Budget: 12 items per course
  in chunks of 4 with a rest offer between.
- **Learning path order:** Kahn's algorithm with a min-heap keyed by estimated difficulty
  (ties by concept id), applied to the fringe.

- **"Make it smaller" pressed by the user:** splits the step right away (the user asked).
  Timeouts and "not now" feed D as the spec says; D >= theta_split splits without a press.
  A press also adds 1 to D so the merge hysteresis still holds.
- **MVT level l:** ladder steps before L_l are treated as done for that run, so the frontier
  starts at L_l (same idea as the existing `steady.ts`). Success = the user finishes L_l.
  If L_l is split, the ladder entry becomes the first source of C(L_l); a merge restores it.
- **Engine to core:** approving this doc approves the behaviour change. The current engine's
  rules (split after 2 skips, picker, start level) are replaced by the spec rules; their
  characterization tests are rewritten to the spec in the same commit as each move.
- **Check-ins:** in-app only. No push or browser notifications. The Helper screen shows the
  schedule; when the app is open during a scheduled slot, the "friend waves" moment appears.
  Caregiver availability and the user's busy blocks are entered on the existing caregiver
  screen (behind its PIN). Over-notifying is measured on the generated schedule.

Storage **(call)**: keep localStorage via the existing store for the prototype.
`shortcut: localStorage size and sync limits; move to IndexedDB if stored state passes ~1 MB or sync is added.`

AI lessons **(call)**: `/api/lesson` stays in the code but is off by default behind a setting
that only a developer flag shows. Lessons come from the sample lesson files. This is a
behaviour change; its characterization test is updated in the same commit.

## 8. Constraints (from CLAUDE.md and the specs)

- `src/core/` is pure TypeScript with no UI imports, deterministic, no ML.
- Characterization tests before changing existing behaviour; they keep passing unless this doc
  approves the change.
- MIGRATION_PLAN.md: every existing file or feature with KEEP, ADAPT, REPLACE or DELETE, the
  reason, and the spec section. Updated each phase.
- No deletion, rewrite or move of working code without owner approval. The phase plan names
  each one before it happens.
- Small commits on `restructure`. Stop after each phase.
- Before reporting a phase done: build, lint, unit and e2e tests, stated exactly.
- After each UI phase: DESIGN 13 review gate (375 and 1280 px in light, dark, high contrast and
  each Movement setting; contrast report; keyboard, screen reader and voice-only passes).
- If a screen reader is detected, no auto-speech.
- All sample content marked as sample.

## 9. Phases

1. **Audit.** MIGRATION_PLAN.md; characterization tests for `src/lib/engine/` and the main
   flows. No behaviour changes.
2. **Core.** `src/core/`: DAG + overlay, friction, scheduler (max-heap, lazy), decay
   re-decomposition, MVT, CSP, learning diagnostic and path. Property tests, scenario tests on
   the 3 demo tasks, benchmarks 10^2 to 10^5 nodes, CLI demo printing each decision and its
   reason. `src/lib/engine/` callers move to `src/core/` through a thin adapter.
3. **Lavender and tasks.** Tokens, dusk-tree scene component, Wren companion, Today, Step,
   Job done, Tasks, Setup (Chapter 0), "Why this step?", Chapters 1 and 2. Review gate.
4. **Helper.** CSP schedule wired to the caregiver screen; the gate wave. Review gate.
5. **Learning.** Library Branch, baseline walk (Chapter 3), path, one course end to end.
   Review gate.
6. **Story and finish.** Chapters 4 to 6, Story gallery, Path at night, high-contrast pass,
   retire photos, clips and unused deps (with owner OK), README and report evidence.

## 9a. Scope calls on existing content and DESIGN.md leftovers

- **Demo tasks (call):** keep the existing breakfast, teeth and getting-dressed tasks (teeth
  is the morning hygiene routine); add "tidy a room". Nothing deleted.
- **Learning (call):** maths is the one course done end to end. English gets a seed concept
  graph and baseline items, marked sample. Other existing subjects and item banks stay in the
  code but are hidden from the Learn screen; nothing is deleted.
- **DESIGN.md (call):** in Phase 1, DESIGN.md sections 6, 7 and 10 are updated to the Small
  Wings tree world so the four files agree; tokens and rules stay. The owner handed the story
  to Claude Code in this session.
- **DESIGN.md features:** Tone (Younger/Grown) and Easy Read copy variants in Phase 3; branch
  sound signatures in Phase 5; "Focus with Wren" timer and template export/import in Phase 6.
  **Deferred:** the Keeper character builder (DESIGN requires review by disabled consultants,
  which cannot happen this semester); the Keeper is named in setup and has no avatar yet.

## 10. Left to the builder

File layout inside `src/core/`, the shape of the adapter, test file names, how SVG layers are
split into components, exact animation curves within DESIGN's 150 to 400ms range, the wording
of plain UI copy (through humanizer), benchmark harness choice.
