# REPORT_EVIDENCE.md: evidence for the course report

Everything here can be re-run from the project root. Numbers were taken on 2026-12-09 on the
owners' Windows 11 laptop (Node v24). All task steps, lessons, concept graphs and story text are
sample content until a specialist or teacher reviews them.

| What | Command | Where the result is |
|---|---|---|
| Unit, property, scenario and golden-trace tests | `npm test` | section 3 |
| Browser tests (axe, keyboard, reflow, voice, story, sharing) | `npx playwright test -c playwright.chrome.config.ts` | section 3 |
| CLI demo: every decision with its reason | `npm run core:demo` | section 2 |
| Benchmarks on synthetic DAGs, 10² to 10⁵ nodes | `npm run core:bench` | section 2, COMPLEXITY.md |
| Colour contrast of every token pair | `npm run contrast` | docs/contrast-report.md |
| Lighthouse accessibility and performance | `npm run build && npm run start`, then `npm run lighthouse` and `CATEGORY=performance npm run lighthouse` | section 5 |
| Screenshots at 375 and 1280 px, light, dark and high contrast | `SHOTS=1 npx playwright test -c playwright.chrome.config.ts screenshots` | docs/screenshots/ |

## 1. Algorithms: where they are, what they cost, how they are checked

All of them are in `src/core/` (pure TypeScript, no UI imports, no machine learning). Every
tunable number is in `src/core/config.ts`. V = steps or concepts, E = "needs" edges, N = scheduler
candidates, k = check-ins, d = time slots per check-in.

| ALGORITHMS.md | Function | Time | Space | Correctness argument (short) | Tests |
|---|---|---|---|---|---|
| 1. DAG validation (Kahn) | `validate` | O(V + E) | O(V + E) | A node is output only when its in-degree reaches 0, so every node follows all it needs; nodes left over lie on a cycle and are named in the error. | `tests/core/dag.test.ts`, property over 200 random DAGs |
| 1. Frontier (incremental) | `Frontier.complete` | O(out-degree) | O(V + E) | Each completion lowers only its successors' counters; a step opens exactly when its counter hits 0, which is the definition of ready. | property: equals the naive ready set after every completion (100 runs) |
| 1. Per-user overlay and split | `personalNodes`, `split` | O(V + E) | O(V + E) | The template is copied, never changed; the split rewires predecessors to the group's sources and successors to its sinks, then re-runs Kahn, so the result is acyclic after any sequence of splits. | property: splitting keeps the order of everything else (100 runs); "never changes the template" |
| 2. Friction F(s,u) | `friction`, `features` | O(1) | O(1) | A weighted mean of four values in [0, 1] with positive weights is in [0, 1]. | property: F in [0, 1] for any features and multipliers |
| 3. Scheduler (P̂, lazy max-heap) | `pHat`, `Scheduler` | O(log N) per update, O(N log N) build | O(N) | Only frontier steps are pushed, so a blocked step is never returned; stale heap entries are skipped on pop; ties break by level, then id, so the order is deterministic. | property: same order as a full sort after random updates and removals; `tests/engine/today.test.ts` "never before what it needs" |
| 4. Decay re-decomposition | `onFailedStart`, `onSuccess`, `shouldSplit`, `shouldMerge` | O(1) per event | O(1) per step | D decays exponentially with time, so old failures fade; split at a high threshold, merge only after three wins and a low score (hysteresis), so a step cannot flip back and forth. | `tests/core/decay-mvt.test.ts` (11 h apart splits, 13 h apart does not; merge needs three wins) |
| 5. MVT streak escalation | `mvtSuccess`, `mvtFail`, `mvtOpen` | O(1) per event | O(1) per task | Level is clamped to [1, m]; one success counts per day; a quiet spell or three failed starts moves back one level, never more, never below 1. | "never goes past the ladder or below level 1"; golden trace pins a rise and a kind drop |
| 6. CSP check-ins (AC-3 + MRV backtracking) | `schedule` | AC-3 O(k² d³); backtracking worst case O(dᵏ), small k | O(k d) | Every returned assignment is checked against every hard rule; when none exists the blocking rule is named in plain words. | property: any schedule returned meets every hard rule (40 random weeks); infeasible cases name the blocker |
| 7. Concept graph closure | `conceptGraph` | O(V (V + E)) once per course | O(V²) | Transitive closure by DFS from each concept. | `tests/core/csp-learning-tasks.test.ts` |
| 7. Adaptive diagnostic | `nextConcept`, `infer` | O(V²) and O(V) | O(V) | Ask the concept that splits the unresolved set most evenly; two fits mark it and its prerequisites known, two misses mark it and what builds on it unknown; a miss never un-learns a known concept. | 8 diagnostic tests |
| 7. Fringe and learning path (Kahn + min-heap) | `fringe`, `learningPath` | O(V + E), O((V + E) log V) | O(V + E) | Kahn's order with the easiest ready concept first, so prerequisites always come first. | property: the path respects prerequisites on random concept graphs |
| Sharing (Part A) | `toTemplate`, `readTemplate` (`src/lib/engine/share.ts`) | O(V + E) | O(V + E) | The template is rebuilt from the overlay with an allow-list of fields, so nothing personal can pass; a pasted template is checked field by field and by Kahn before it is used. | `tests/engine/share.test.ts` (round trip, no personal data, refusals) |

Scenario tests on the demo tasks (make breakfast, brush teeth, get dressed, tidy a room):
`tests/engine/today.test.ts` and the golden trace `tests/characterization/today-trace.test.ts`
script a person who struggles (two "not now"s and a "make it smaller" on day one), recovers, then
succeeds on three days in a row (the entry point moves in), then comes back after a four-day gap
(it moves back one level, kindly). The whole sequence is pinned by a snapshot.

## 2. CLI demo and benchmarks

`npm run core:demo` prints each decision with its reason. An excerpt from 2026-12-09:

```
 2. chose "Get a bowl" because friction 0.35 (likelihood 0.90, hardest part: nov)
    says: "It is the easiest thing to start right now. It is a little new, so take it slowly."
two in one morning: D = 1.98 -> split into smaller steps
two a week apart: D = 1.20 -> stays as it is
2026-01-07: finished the entry step -> level 2, streak 0 (one success a day counts)
2026-01-12, after a quiet spell: level 1 (one step back, never locked out)
all on one day with one free hour: no schedule; blocked by gap
fringe (teach next): take-away-small, add-tens
path (easiest ready first): add-tens -> take-away-small -> add-carry
```

`npm run core:bench`: synthetic DAGs where each node needs up to 3 random earlier nodes (about
1.5n edges), median of 7 runs. The cost per item stays roughly flat from 10² to 10⁵ nodes, which
fits O(n) for Kahn and the frontier and O(n log n) for the heap. Absolute times vary with machine
load: this run was 1.5 to 3 times slower than the 2026-12-08 run in COMPLEXITY.md, but the shape is
the same. The CSP times are for one whole week (672 slots per check-in).

Node v24.19.0, 2026-12-09

| Operation | n | median ms | µs per item |
|---|---|---|---|
| Kahn validate | 100 | 0.49 | 4.910 |
| Frontier: build + complete all | 100 | 0.27 | 2.670 |
| split one node (copy + re-validate) | 100 | 0.26 | 2.596 |
| Scheduler: n updates + pop all | 100 | 0.68 | 6.819 |
| Scheduler: n re-scores + peek | 100 | 0.41 | 4.082 |
| Kahn validate | 1,000 | 1.64 | 1.641 |
| Frontier: build + complete all | 1,000 | 1.78 | 1.783 |
| split one node (copy + re-validate) | 1,000 | 1.80 | 1.797 |
| Scheduler: n updates + pop all | 1,000 | 2.16 | 2.161 |
| Scheduler: n re-scores + peek | 1,000 | 1.47 | 1.473 |
| Kahn validate | 10,000 | 25.35 | 2.535 |
| Frontier: build + complete all | 10,000 | 24.95 | 2.495 |
| split one node (copy + re-validate) | 10,000 | 19.16 | 1.916 |
| Scheduler: n updates + pop all | 10,000 | 14.96 | 1.496 |
| Scheduler: n re-scores + peek | 10,000 | 6.16 | 0.616 |
| Kahn validate | 100,000 | 475.55 | 4.756 |
| Frontier: build + complete all | 100,000 | 530.42 | 5.304 |
| split one node (copy + re-validate) | 100,000 | 420.63 | 4.206 |
| Scheduler: n updates + pop all | 100,000 | 486.91 | 4.869 |
| Scheduler: n re-scores + peek | 100,000 | 133.43 | 1.334 |
| Concept graph closure (once per course) | 100 | 1.90 | 19.043 |
| Diagnostic: pick next concept | 100 | 0.49 | 4.850 |
| Learning path (Kahn + min-heap) | 100 | 1.16 | 11.566 |
| Concept graph closure (once per course) | 1,000 | 14.19 | 14.185 |
| Diagnostic: pick next concept | 1,000 | 11.60 | 11.603 |
| Learning path (Kahn + min-heap) | 1,000 | 5.33 | 5.328 |
| CSP week (AC-3 + MRV backtracking) | 2 | 4.20 | 2101.200 |
| CSP week (AC-3 + MRV backtracking) | 4 | 6.97 | 1741.750 |
| CSP week (AC-3 + MRV backtracking) | 8 | 25.71 | 3213.438 |
| CSP week (AC-3 + MRV backtracking) | 12 | 33.38 | 2782.017 |

## 3. Tests

| Suite | Files | Tests | Result (2026-12-09) |
|---|---|---|---|
| Vitest: core properties, engine scenarios, golden traces, data, voice | 38 | 737 | all pass |
| Playwright, full run (390 and 1280 px; screenshot tests skipped unless `SHOTS=1`) | 15 | 592 (388 run, 204 skipped) | 374 pass, 14 failed: all were the new Chapter 3 moment covering the baseline in older tests |
| Playwright, re-run of the 8 changed specs after the fix (setup-baseline, a11y, story, share, screen-reader, settings, learn-subject, walk) | 8 | 224 | 222 pass; the long keyboard-only baseline test hit the 30 s limit after its new Chapter 3 step, so it is marked slow |
| Playwright, setup-baseline again after that | 1 | 14 | all pass |
| Playwright, full run after the paper stage was replaced | 16 | 600 (396 run, 204 skipped) | all pass |
| Playwright, full run after the video loops were removed | 16 | 622 (394 run, 228 skipped) | all pass |
| Playwright, full run after the Storm rain and neighbour visits | 16 | 636 (396 run, 240 skipped) | all pass |
| Playwright, full run after the new branch moment | 16 | 650 (398 run, 252 skipped) | all pass |
| Playwright, full run after the photo scenes were replaced (2026-12-10) | 16 | 710 (398 run, 312 skipped) | all pass |
| Playwright, full run after the paper pieces were replaced (2026-12-10) | 16 | 720 (398 run, 324 skipped) | 396 pass; 2 failed: Path ran past 320 px at 200% text. Fixed with a one-column grid and wrapping buttons |
| Playwright, full run after that fix (2026-12-10) | 16 | 722 (398 run, 324 skipped) | 397 pass; 1 failed once: More to Helper on mobile timed out (screens not touched); the helper spec then passed 42 of 42 over three repeats |
| Playwright, helper spec after the More-to-Helper click was made to retry while still on More (2026-12-10) | 1 | 70 per run (5 repeats x 7 tests x 2 sizes) | 70 of 70, two runs in a row |
| Playwright, final full run on the finished branch (2026-12-10) | 16 | 722 (398 run, 324 skipped) | all pass |
| Playwright, full run after voice matching and Wren's movement (2026-12-10, `PORT=3100`) | 17 | 730 (406 run, 324 skipped) | 405 pass; 1 failed once: the /design axe check timed out waiting for the page on a slow machine (the run took 58 min); it then passed 12 of 12 over three repeats |
| Vitest after voice matching | 38 | 747 | all pass |
| Playwright, full run after the microphone stays on and the help-line loop fix (2026-12-11, `PORT=3100`) | 17 | 738 (414 run, 324 skipped) | 411 pass; 3 failed while another install loaded the machine (demo, learn reply, path stone); those three specs then passed 66 of 66 over three repeats |
| Vitest after the help-line loop fix | 39 | 752 | all pass |
| Screenshots for Phase 6 (`SHOTS=1`) | 1 | 18 | all pass |

Lint (`npx eslint .`) and types (`npx tsc --noEmit`) are clean. Line coverage is not measured: the
project has no coverage tool installed. Instead, every algorithm in section 1 names the tests that
check it, and ALGORITHMS.md 8's required properties each have a property test:

| ALGORITHMS.md 8 requires | Test |
|---|---|
| DAG acyclic after any sequence of splits | `tests/core/dag.test.ts` split property (100 runs) |
| Frontier correct | incremental frontier equals the naive ready set (100 runs) |
| F within [0, 1] | `tests/core/friction-scheduler.test.ts` property |
| Scheduler never returns a blocked step | heap only holds frontier steps; `tests/engine/today.test.ts` "never before what it needs" |
| MVT never below 1 or above m | `tests/core/decay-mvt.test.ts` "never goes past the ladder or below level 1" |
| Decay and hysteresis do not oscillate | "merges only after three wins in a row and a low score (hysteresis)" |
| CSP output meets every hard rule | property over 40 random weeks |
| Scenario: struggles, recovers, succeeds | golden trace `tests/characterization/today-trace.test.ts` |

## 4. Accessibility pass

These are automated or scripted checks. They are evidence toward WCAG 2.2 AA, not a claim of
compliance: DESIGN.md 11 asks for an audit and testing with real assistive-technology users.

| Check | How | Where |
|---|---|---|
| Axe (WCAG 2.0/2.1/2.2 A and AA, best practice) on every route and the states people see, light and dark, at 390 and 1280 px | `tests/e2e/a11y.spec.ts` | 0 violations (section 3) |
| Keyboard only: setup, the whole baseline, a lesson, a path stone, a setting with arrow keys, Make breakfast with Tab and Enter, the Chapter 3 moment skipped with Enter | `setup-baseline`, `keyboard-and-reflow`, `voice`, `learn-subject` specs | pass |
| Visible focus ring (3 px, two-tone) on every tab stop of every route | `keyboard-and-reflow.spec.ts` | pass |
| Every control at least 48 px tall | `keyboard-and-reflow.spec.ts` | pass |
| 200% text at 320 px wide (the 400% reflow width) with no sideways scroll | `keyboard-and-reflow.spec.ts` | pass |
| Voice only (fake microphone and speech engine, the real app otherwise): the door, setup, the first little job and its chapter, Chapter 3, the baseline; Make breakfast from start to finish; choosing a subject and a lesson; a helper check-in | `setup-baseline`, `voice`, `learn-subject`, `helper` specs | pass |
| Screen reader on: the app voice never speaks by itself, and the live region carries the words | `screen-reader.spec.ts` | pass |
| Reduced motion: no endless animation runs on Today; the cinematic loop stays still and says so | `screen-reader.spec.ts`, `setup-baseline.spec.ts` | pass |
| Story moments skippable by button, Escape and voice, with "Read the words" | `story.spec.ts` | pass |
| Contrast of every token pair, light, dark and high contrast (text 4.5:1, step text 7:1, UI 3:1) | `npm run contrast`, enforced by `tests/tokens.test.ts` | docs/contrast-report.md |
| No marks anywhere in the baseline or lessons; "wrong" never shown | `learn.spec.ts`, `walk.spec.ts`, `tests/engine/baseline.test.ts` | pass |
| Data stays in the browser; a copy can be saved and everything deleted after one plain question | `settings.spec.ts` | pass |

## 5. Performance

Lighthouse 13.6 on the production build (`next start`), its default mobile profile (simulated slow
4G and a 4x slower CPU), on the owners' laptop. "Before" is the first run on 2026-12-09; "after" is
the same day, once the three.js paper stage on Learn and the demo was replaced by the SVG dusk scene
(owner approved; DESIGN.md 12). Accessibility was 100 on every route both times.

| Route | Performance before | after | Largest paint before | after | Total blocking time before | after |
|---|---|---|---|---|---|---|
| /onboarding | 82 | 84 | 2866 ms | 958 ms | 513 ms | 626 ms |
| /today | 68 | 71 | 3722 ms | 3701 ms | 910 ms | 790 ms |
| /tasks | 87 | 77 | 894 ms | 809 ms | 528 ms | 1085 ms |
| /baseline | 66 | 68 | 3914 ms | 3802 ms | 954 ms | 878 ms |
| **/learn** | **49** | **72** | **5805 ms** | **3411 ms** | **2986 ms** | **814 ms** |
| /path | 73 | 84 | 2564 ms | 785 ms | 1184 ms | 650 ms |
| /settings | 81 | 75 | 776 ms | 788 ms | 794 ms | 1336 ms |
| /caregiver | 90 | 81 | 773 ms | 773 ms | 397 ms | 765 ms |
| **/demo** | **72** | **75** | 776 ms | 789 ms | **2106 ms** | **1302 ms** |
| /design | 82 | 79 | 787 ms | 784 ms | 719 ms | 909 ms |

A third run on 2026-12-10, after the photo scenes and paper pieces were replaced by the dusk scene,
white cards and the Path lanterns (owner approved): accessibility 100 on every route; performance
/onboarding 88, /today 71, /tasks 88, /baseline 73, /learn 77, /path 85, /settings 82,
/caregiver 88, /demo 84, /design 84. Blocking time is 471 to 818 ms on every route.

First paint is under 1 s everywhere and layout shift is near 0. Routes the change did not touch
moved by up to about 500 ms of blocking time between the two runs, so only the large changes on
/learn and /demo are real; one run per route is not enough to rank the others. The largest JS chunk
went from 948 KB (three.js) to 228 KB. The core algorithms are not the bottleneck: a whole Today
action is well under a millisecond (section 2).

## 6. Screenshots for the report

All in `docs/screenshots/`, each at 375 and 1280 px in light, dark and high contrast:

- Phase 3 (task mode and story shell): `phase-3/` setup, first hop, Today step, why and help,
  story moment, job complete, tasks.
- Phase 4 (helper): `phase-4/` the Helper screen and a check-in on Today.
- Phase 5 (learning): `phase-5/` walk intro, a walk question, walk results.
- Phase 6 (characters and story): `phase-6/` character sheet, Chapter 3, the Storm, sharing a task.
- Phase 7 (dusk scene everywhere): `phase-7/` the door, the baseline intro and a question,
  subjects, a lesson start and a lesson idea, the demo, Path at night, story visits, a new branch.
- The demo walkthrough as an animation: `docs/demo.gif`.

## 7. "Done when" (PRODUCT.md) and the evidence for each

| PRODUCT.md "Done when" | Evidence |
|---|---|
| By voice alone: finish setup | `setup-baseline.spec.ts` "voice only: the door, setup, and the baseline shell" |
| Start a task, hear one step at a time | `voice.spec.ts` "voice only: Make breakfast from start to finish" |
| Say "make it smaller" | `voice.spec.ts`; `tests/engine/today.test.ts` "make it smaller" |
| Repeated struggles produce smaller steps | `tests/core/decay-mvt.test.ts` (two failed starts in one morning split; a week apart do not); CLI demo part 2 |
| A streak raises the entry point; a broken streak falls back kindly | `tests/core/decay-mvt.test.ts`, golden trace `tests/characterization/today-trace.test.ts`, CLI demo part 3; the kind-reset story moment in `tests/engine/story.test.ts` |
| Caregiver check-ins without over-notifying | `tests/core/csp-week.test.ts` (per-day limit and minimum gap on every day), `helper.spec.ts` (a check-in shows once) |
| No-marks baseline in basic maths or English, then a personalised, harder path | `walk.spec.ts`, `learn-subject.spec.ts`, `tests/engine/walk.test.ts`, `tests/engine/course.test.ts`, `tests/characterization/course-trace.test.ts` |
| All algorithms tested, complexity documented, run on 2-3 demo tasks | section 1, COMPLEXITY.md, `npm run core:demo` (breakfast and tidying) |
| Task-library sharing with personal data stripped | `tests/engine/share.test.ts`, `share.spec.ts` |
| The story at the moments DESIGN.md 7.5 and 7.7 list | Chapters 0 to 6, first step, job done, level up, kind reset, smaller steps, the helper: `story.spec.ts`, `tests/engine/story.test.ts` |

## 8. What Claude Code could not verify

- Real screen readers. The tests check semantics, live regions and the no-auto-speak rule, but
  nobody has run VoiceOver, TalkBack, NVDA or JAWS on the app. Switch access is not tested.
- Real speech. Voice tests use a fake recogniser and speech engine. Recognition accuracy, accents,
  background noise and the browser's own voices are untested. Web Speech recognition only works in
  some browsers (Chrome, Edge, Safari); the app hides Talk where it is missing.
- Real users. Co-design with neurodivergent, intellectually disabled and blind people and their
  families (DESIGN.md 7.7) is a release gate and has not happened. Easy Read wording has not been
  checked by an Easy Read specialist.
- Content. Every task, lesson, question, concept graph and story line is sample content. No
  specialist, teacher or clinician has reviewed it.
- The Storm, Owl's letter, First Flight and the neighbour visits (Sparrow 50, Heron 65, Magpie 80,
  set by the owners) were tested by seeding the step count; nobody has played 80 real steps
  through in one go. The "new branch" moment (a second or later subject opened, set by the
  owners) was tested by seeding the subjects already opened.
- Legal. Children's privacy law (DESIGN.md 11) has not been checked.
- DESIGN.md 12 ("no three.js and no video") is now met: the three.js stage and the earlier app's
  video loops were removed with the owners' approval.
- Performance was measured on one laptop with Lighthouse's simulated throttling, not on a real
  low-end phone.
