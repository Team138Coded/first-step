# Walkthrough video, Phase 1: architecture summary

Everything below was read from the code on branch `restructure` (commit 24b148f) or printed
by `npm run core:demo`. Unverified points are listed at the end.

## What it is

First Step is an audio-first web app that turns an everyday task into one small step at a
time, always offering the easiest step to start next and adapting as the person succeeds or
stalls. A learning add-on finds what a learner already knows, with no marks, and teaches the
next concepts.

## Components

| Layer | Where | What it does |
|---|---|---|
| Algorithms | `src/core/` (pure TypeScript, no UI imports) | DAG and frontier (`dag.ts`), friction (`friction.ts`), scheduler and lazy max-heap (`scheduler.ts`), decay (`decay.ts`), MVT ladder (`mvt.ts`), CSP check-ins (`csp.ts`), concept graph and diagnostic (`learning.ts`). All numbers in `config.ts`. |
| Engine | `src/lib/engine/` | Pure reducers that put core calls in order: `today.ts` (the Today flow), `walk.ts` (Welcome Walk diagnostic), `course.ts`, `checkins.ts` (planWeek uses the CSP). |
| Store | `src/lib/store/` | `persisted()` saves each state to the browser's localStorage, with a shape check on load. |
| Voice | `src/lib/voice/` | Web Speech API: `listen.ts` (recognition), `speak.ts` (speech queue), `commands.ts` (matching), `use-voice.ts` (hands-free loop). |
| UI | `src/app/*` routes, `src/components/*` | Next.js 16 App Router, React 19, Tailwind. Screens: Today, Tasks, Learn, Path, Settings, Caregiver, Helper, story. |
| API | `src/app/api/lesson/route.ts` | The only server route. `GET /api/lesson?topic&level&format`. With `ANTHROPIC_API_KEY` set, Claude writes the lesson words (cached); otherwise, or on any error, the hand-written lesson from `src/data/lessons` is returned. The lesson is validated by `isLesson` either way. |
| Data | `src/data/*.json` | Sample tasks, topics, warm-up items, curricula (all marked sample content). |

## Request lifecycle (Today, "I did it")

1. Person taps Done or says "I did it" (`today-screen.tsx`; voice goes through `useVoiceLoop` then `parseCommand`).
2. The screen calls `act(state, "done", tasks, today)` in `src/lib/engine/today.ts`. This is a pure function, so there is no network request.
3. `done()` updates the decay score D (`onSuccess`), practice count, recent outcomes R, hour buckets H, and the MVT streak (`mvtSuccess`) if the entry step finished.
4. `choose()` rebuilds the frontier (`new Frontier(...).available()`), scores each ready step with `friction()` and `pHat()`, pushes it into the `Scheduler` max-heap, and takes `peek()`.
5. The new state is saved to localStorage (`persisted`), React re-renders one step, and it is read aloud (`speak`) unless a screen reader is in use.

There is no database. All personal state lives in the browser. The one server round trip is a lesson fetch on Learn.

## Algorithms (complexity from COMPLEXITY.md, measured by `npm run core:bench`)

| # | Algorithm | Function | Complexity | Why this choice |
|---|---|---|---|---|
| 1 | Task DAG, Kahn validation, incremental frontier | `validate`, `Frontier.complete` | O(V+E) build, O(out-degree) per completion | Steps have real order ("get a bowl" before "pour"); in-degree counters make "what can I do now" cheap. |
| 2 | Friction score F | `friction` | O(1) per step | Weighted average of four 0..1 features (vague, physical, new, sensory), with per-person multipliers; returns the dominant feature so the app can say why. |
| 3 | Scheduler P̂ = (1−F) + 0.3R + 0.2H − 0.2K, lazy max-heap | `pHat`, `Scheduler` | O(log N) per update, O(1) peek | Picks by likelihood of starting, not deadline. Heap with lazy updates keeps re-scoring cheap. |
| 4 | Decayed failure score, split and merge with hysteresis | `onFailedStart`, `onSuccess`, `shouldSplit/Merge` | O(1) per event; split O(V+E) with re-validation | D decays with a 3-day half-life, so two "not now"s in one morning split a step, but two a week apart do not. |
| 5 | MVT ladder (entry point moves in after 3 good days, back one after a quiet spell) | `mvtSuccess`, `mvtFail`, `mvtOpen` | O(1) per event | Gradual, never below level 1, never a lockout. |
| 6 | CSP check-ins: AC-3, then MRV backtracking with forward checking | `schedule` | AC-3 O(k²d³); backtracking O(d^k) worst case, small k | Hard limits (2/day person, 3/day caregiver, 90 min apart) make it a constraint problem. |
| 7 | Concept DAG diagnostic: ask the concept closest to an even ancestor/descendant split; two agreeing answers settle it; teach the outer fringe in Kahn + min-heap order | `nextConcept`, `infer`, `fringe`, `learningPath` | closure O(V(V+E)) once; pick O(V²) worst; path O((V+E) log V) | Like a binary search on the prerequisite graph: each answer settles many concepts. |

Real worked numbers from `npm run core:demo`:
- "Walk to the kitchen": F = 0.45, P̂ = 1 − 0.45 + 0.3·0.5 + 0.2·0.5 − 0 = 0.80, chosen first.
- "Not now" twice on "Open the fridge" in one morning: D = 1.98, splits into "Get ready to start" → "Get close to where it happens" → "Find the first thing you need" → "Open the fridge". Twice a week apart: D = 1.20, no split.
- Breakfast ladder: three good days → level 2; after a quiet spell → back to level 1.
- Diagnostic on a sample maths graph: 8 of 12 items used; fringe = take-away-small, add-tens.

## Could not verify / flags

- No database and no backend logic for tasks: the "API → database" step of the lifecycle does not exist for the main flow. The video will say so plainly.
- Claude-written lessons: no `ANTHROPIC_API_KEY` is set here, so only the fallback path can be shown. I will not spend API credits.
- Voice: the recording cannot use a real microphone; the demo will use the same fake recogniser the tests use, and say so on screen.
- CSP check-ins are used by the caregiver and helper views and by Today's check-in; I have only read that wiring, not run it in the app.
