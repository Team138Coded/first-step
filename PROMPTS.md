# PROMPTS.md: how to set up and what to say, in order

## 0. Put the files in place
Your project root must look like this (four files in the root, nothing else needed):

```
first-step/            <- your project folder (use your existing app folder if you have one)
├── CLAUDE.md          <- rules Claude Code reads automatically
├── ALGORITHMS.md      <- project brief + algorithm specs (replaces the proposal PDF)
├── PRODUCT.md         <- behaviour, modes, accessibility, phases
├── DESIGN.md          <- theme, screens, audio, the story (overwrite any old DESIGN.md)
└── ...your code...
```
- If you already have an app here: do NOT delete any code. Only remove old design documents
  (the origami, stones, water and cinematic .md files). Then protect your working version:
  ```
  git add -A && git commit -m "before restructure"
  git tag before-restructure
  git switch -c restructure
  ```
  All work happens on the `restructure` branch; your working app stays safe on the old branch
  and under the tag. Also run your app and note what works today (you will check it later).
- If it is empty: run `git init`.
- Do NOT connect any image or video generator yet.
- Install your skills first (ui-ux-pro-max, taste-skill, humanizer). Start with `claude` from
  the project root. Then `/skills` and `/plugin` to confirm they loaded.

## 1. Prompt A: comprehension check (normal mode, no code)
```
Read CLAUDE.md, ALGORITHMS.md, PRODUCT.md and DESIGN.md fully. Do not write code.
Reply with: (1) what the project is in 8 bullets, (2) the two modes and how they connect,
(3) the six core algorithms in one line each, (4) the story in 5 lines and where it appears
in the product, (5) every CONFIRM item as a numbered question for me, (6) anything in the
four files that conflicts or is unclear. Then stop.
```
Check the answer is right (task initiation first, learning second, story required). If it is
wrong, say what is wrong and ask it to re-read. Answer its CONFIRM questions before moving on.

## 2. Prompt B: plan or audit (press Shift+Tab for plan mode, then paste)
```
Plan phase 1 only. Do not start from scratch and do not change any code yet.
Audit the existing code against PRODUCT.md, ALGORITHMS.md and DESIGN.md. Create MIGRATION_PLAN.md:
a table of every existing file, screen and feature with a verdict (KEEP, ADAPT, REPLACE or DELETE),
a one-line reason, and which spec it maps to. Default to KEEP or ADAPT; justify every REPLACE or
DELETE. List which of the six core algorithms and the learning module already exist and how close
each is to the spec. Then give the plan: src/core layout, data model changes, token file plan, how
story moments are triggered, the test plan (characterization tests first), the order of work that
keeps the app runnable after every step, and the risks. Stop and wait for my approval.
```

## 3. Prompt C: algorithms first (the part that is marked)
```
Approved. Read MIGRATION_PLAN.md first. Write characterization tests for any existing behaviour you
will touch, BEFORE changing it. Then do phase 2 only: for each algorithm that already exists,
adapt and move it into src/core instead of rewriting, keeping behaviour that matches ALGORITHMS.md
and fixing what differs; implement the ones that are missing. src/core is a pure
TypeScript library with no UI imports: task DAG with validation and frontier, friction scoring,
momentum scheduler, decay-based re-decomposition, MVT streak escalation. Put every parameter in
one config file using the defaults in ALGORITHMS.md. Add the seed library for exactly three
demo tasks (make breakfast, morning hygiene routine, tidy a room), clearly marked sample
content, with no medical instructions. Write unit, property and scenario tests, a CLI demo
that prints each decision with its explanation, and a benchmark script on synthetic DAGs.
Add a short COMPLEXITY.md with the correctness argument and complexity for each algorithm.
Run the tests and the benchmark and show me the results. Stop.
```
Check: tests pass, the CLI shows "chose X because friction 0.12", a struggling user gets
smaller steps, a streak raises the entry point and a break lowers it kindly.

## 4. Prompt D: audio-first UI, theme and story shell
```
Do phase 3. Build the audio-first task experience on top of src/core using DESIGN.md exactly:
tokens (light, dark, high contrast), Atkinson Hyperlegible, bottom tabs, Setup (Act 0), the first
little job (Act 1), the Today screen with "Your next step" read aloud, the Step screen (Done,
Make it smaller, Not now, Help, Repeat), "Why this step?", job complete, and the voice commands
from PRODUCT.md with button equivalents. Do not speak automatically if a screen reader is
running. Add story moments (panel + short narration + text, skippable, with transcript) at the
places listed in DESIGN.md 7.6, using simple placeholder art for now. Run build, lint and tests.
Then take 375 and 1280 px screenshots in light, dark and high contrast, produce a contrast report,
and run a taste-skill critique. Fix what fails, report what you verified, and stop.
```

## 5. Prompt E: caregiver check-in scheduler
```
Do phase 4: implement the CSP check-in scheduler from ALGORITHMS.md in src/core (AC-3, then
backtracking with MRV and forward checking, soft-constraint relaxation, clear message when
infeasible) with tests and a benchmark. Then build the Helper screen in More (plain-language
progress, check-in schedule, consent controls) with the Helper-at-the-gate story moment.
Verify no over-notification on a week-long simulated schedule. Stop.
```

## 6. Prompt F: learning module
```
Do phase 5: implement the learning module from PRODUCT.md and ALGORITHMS.md Part B section 7.
Create seed concept graphs for basic English and basic maths (clearly marked sample content for
a teacher to review), the adaptive no-marks baseline as "Wren's Welcome Walk" (chunked, pausable,
audio-complete, results only as plain words), the knowledge state and outer fringe, the
personalised progressive path, and micro-lessons with more than one explanation style. Add tests
for the inference rules. Show the baseline working end to end for one course. Stop.
```

## 7. Prompt G: characters and scenes (SVG first, no credits needed)
A starter Wren is in art/ (wren-sheet.svg, wren-calm.svg, and wren.py that generates them).
Add the art/ folder to your project, then:
```
Do phase 6, step 1: characters. Use art/wren-sheet.svg as the starting design for Wren, in the
exact palette and outline style of DESIGN.md. Build a reusable React Wren component from layered
SVG with props for expression (calm, curious, cheering, worried, sleepy), size and reduced-motion,
with a slow idle blink and small head tilt, and alt text. Then build the Keeper avatar builder in
the same flat style (layers: skin tone, hair, glasses, hearing aid, wheelchair or cane, comfort
object, clothes) and the four neighbours (Baker, Gardener, Postie, Shopkeeper) and the Helper.
Each character file stays under 15 KB. Show me a character sheet page for review. Do not call any
image generator. Stop and wait for my approval.
```
Then scenes (door, hallway, each room, the house at night) as layered SVG with warm lamp light as
the only strong accent, reusing the same palette. Only if you later want richer backgrounds,
use an image generator for backgrounds only, with a spending cap, after you approve the exact batch.
You can also commission a human illustrator and ask for layered SVG or Rive files.

## 8. Prompt H: hardening and report evidence
```
Do the final phase: accessibility pass (keyboard, screen reader semantics, voice-only run-through
of the whole demo, reduced motion, 200% zoom), performance check, test coverage summary, and
produce a REPORT_EVIDENCE.md with the algorithm tables, complexity summaries, benchmark results
and screenshots needed for my course report. List what you could not verify yourself.
```

## If Claude Code drifts, say one of these
- "You changed behaviour that PRODUCT.md defines. Revert it and follow PRODUCT.md."
- "This screen has no story moment, but DESIGN.md 7.6 requires one here. Add it."
- "That colour pair fails contrast. Use the tokens from DESIGN.md section 3."
- "You used a card grid or default look. Re-read DESIGN.md sections 1 and 5 and redo it."
- "The baseline shows marks. It must show only plain words. Fix it."
- "You added machine learning. The core must be deterministic and rule-based."
- "Stop. Do not start the next phase until I approve."
