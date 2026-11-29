# BUILD_PLAN.md

Work through these phases in order. Start Claude Code in the project folder with `CLAUDE.md`, `PRODUCT.md`, and `DESIGN.md` present. Paste one phase prompt at a time, check the result, then move on. Commit after every phase.

## Phase 0: Setup

**Prompt:** "Read CLAUDE.md, PRODUCT.md, DESIGN.md, and BUILD_PLAN.md. Set up the project exactly as described in the stack: Next.js App Router, TypeScript strict, Tailwind, Radix/shadcn, Motion, Vitest, Playwright. Add the design tokens from DESIGN.md as CSS variables for light and dark, load Atkinson Hyperlegible Next, and create the folder structure. Add an MIT license and a .env.example. Don't build any features yet."

**Done when:** `npm run dev`, `npm test`, and `npm run build` all run cleanly.

## Phase 1: The engine (no UI)

**Prompt:** "Build the engine in src/lib/engine as pure TypeScript, following the 'What's underneath' sections in PRODUCT.md: graph (ready steps, cycle check), ease score, picker, smaller (finer sub-steps after a request or 2 skips), steady (level up after 3 completions, down after 2 misses), mastery, recommend (ready topics, format preference, related topics up to 2 steps away), and checkins (constraint-based scheduling). Create the seed data in src/data (tasks.json, topics.json) from PRODUCT.md. Write Vitest tests for every module, including edge cases: empty ready set, cyclic graph, no valid check-in schedule. Keep functions small and readable, with a short comment explaining each rule in plain English."

**Done when:** all tests pass and the logic reads clearly.

## Phase 2: Design system and shell

**Prompt:** "Using the frontend-design skill and DESIGN.md, build the design system: the Stone component with 4 to 5 irregular radius variants, the Pebble button (primary and secondary), the current-stone ripple rings, the voice button, the focus ring, and the layout shell with a light/dark toggle that follows the system. Make a /design page that shows each component in both modes. Verify text contrast in code. Take screenshots at 390px and 1280px, critique them against the DESIGN.md review checklist, and fix issues before finishing."

**Done when:** the /design page looks calm and distinctive, not like a template.

## Phase 3: Today

**Prompt:** "Build the Today screen and its state store (localStorage). Wire it to the engine: show the single current step on the Stone, 'I did it', 'Make it smaller', 'Say it again', and 'Not now'. Implement the stone settle, ripple, and slide-in motion from DESIGN.md, with a reduced-motion crossfade. Add the aria-live announcements. Handle task completion with a quiet 'That's breakfast done' state."

**Done when:** a full pass through 'Make breakfast' works, including making a step smaller.

## Phase 4: Voice

**Prompt:** "Add src/lib/voice: speak (with rate setting and a queue that cancels cleanly), listen (SpeechRecognition with feature detection and a clear 'listening' state that doesn't rely on color alone), and commands (the voice commands from DESIGN.md, accepting natural variants). Auto-speak each new step when the user has voice on. Everything must still work without speech recognition support. Add the optional two-note chime with Web Audio."

**Done when:** Today can be completed by voice only in Chrome, and by keyboard only in any browser.

## Phase 5: Learn

**Prompt:** "Build the Learn flow: the 'getting to know you' activities (never called a test, no correct/incorrect sounds or colors), the daily lesson of 4 ideas shown one at a time, the light 'want to try one?' check, 'Read it to me', and 'Another way'. Implement the route app/api/lesson/route.ts that asks Claude for a short lesson given topic, level, and format, with validation, caching, and a graceful fallback to src/data/lessons when there's no API key or the request fails. Write the fallback lessons for every topic at levels 1 and 2 in story, listen, and picture-description formats, at about a reading age of 8, in the voice from DESIGN.md. Send no personal data to the API."

**Done when:** Learn works with and without a key, and nothing on screen shows a score.

## Phase 6: Your path

**Prompt:** "Build the Your path screen as stepping stones along a gentle S-curve on the water, with comfortable, growing, and next states shown by shape and outline as well as color. Layer it over a real ordered list so screen readers get 'Animals, comfortable' style items. Tapping a stone opens or speaks what's in it. Connect it to the recommender so new related subjects appear as the person becomes comfortable."

**Done when:** the path visibly grows as lessons are completed.

## Phase 7: Onboarding, settings, caregiver

**Prompt:** "Build onboarding (name, voice speed, text size, one example step spoken aloud), settings (voice speed, text size, contrast, motion, format preferences, ease weights), and the caregiver view behind a simple PIN: plain-language sentences about how things are going, check-in windows, and the same settings. No charts and no numbers."

**Done when:** a caregiver can understand the person's progress in under a minute without seeing a single score.

## Phase 8: Demo mode

**Prompt:** "Add demo mode (settings button and ?demo=1) that fast-forwards several simulated days with a small control to step through them. In two minutes a visitor should see: a skipped step get split smaller, the starting point rise after three completions, a subject become comfortable, and a new related subject appear. Narrate each change in one quiet line of text."

**Done when:** a stranger who has never seen the app understands what it does from the demo alone.

## Phase 9: Polish, audit, and ship

**Prompt:** "Run a full accessibility pass: axe in Playwright on every route, keyboard-only walkthrough, 200% text and 320px width checks, contrast verification, and a screen reader review of the announcements. Fix everything found. Then run the DESIGN.md review checklist on every screen, light and dark, and remove one more decoration from each. Capture final screenshots into docs/, add them and a short demo GIF to the README, and make sure the README run instructions work from a fresh clone. Prepare a Vercel deployment with the ANTHROPIC_API_KEY as an optional environment variable."

**Done when:** every item in the Definition of done in CLAUDE.md is true.

## After it works

1. Show it to real people: someone who is blind, someone with ADHD or autism, a support worker. Watch them use it without helping. Write down where they hesitate. Fix that first.
2. Add the feedback and what you changed to the README. It's the most credible thing a project like this can show.
3. Post it with a short story of why you built it. The human reason is the real hook.
