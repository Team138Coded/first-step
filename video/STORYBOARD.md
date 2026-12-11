# Walkthrough video, Phase 3: storyboard

Narration is in `script.json` (711 words). Each segment's length comes from its measured audio,
and each visual cue fires at the start of its sentence (`cue` or `action` in `script.json`).
All numbers on screen come from `public/data.json`, which `pipeline/data.ts` computes by calling
`src/core` on the sample data. All code on screen is cut from the real files, with file and line.

| Segment | Target | Visual |
|---|---|---|
| Hook | 0:00-0:30 | Title card (animated diagram). `list`: a flat to-do line "Make breakfast" with no way in. `steps`: it breaks into the real breakfast steps, one lit as "easiest now". Screenshot of Today from the recording at the end. |
| Architecture | 0:30-1:15 | Animated layer diagram, built cue by cue: UI (Next.js screens, voice) → engine reducers → core algorithms, with local storage at the side. `flow`: a dot runs the request lifecycle (tap Done → `act()` → core → save → speak) beside the real `act()` excerpt from `src/lib/engine/today.ts`. `api`: lesson route box with the real excerpt from `src/app/api/lesson/route.ts` and the real JSON answer captured from the running server. |
| Live walkthrough | 1:15-2:45 | Screen recording of the real app (Playwright, Chrome, 1280x800), each action fired at the start of its sentence. Right panel, "What the engine did": for each action, the real changes read from the saved state in local storage (skip score K, failure score D, splits, MVT streak, next step), plus what the app said aloud. A "Voice input simulated" tag. |
| Algorithms | 2:45-4:00 | Seven cards, one per cue, each with a small step-by-step animation on real numbers, the real code line with file and line, and its complexity: DAG frontier lighting up; friction bars (0.2, 0.4, 1.0, 0.2 → 0.45); scheduler heap with the tie; decay curves 1.98 vs 1.20 against the split line; MVT ladder steps; CSP week grid; concept graph resolving with 8 of 12 items. |
| Decisions | 4:00-4:30 | Three plain text panels: decisions, limits, next. |

Captions are burned in by ffmpeg from the measured sentence timings.
