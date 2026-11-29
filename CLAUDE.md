# CLAUDE.md

You are building **First Step**, a voice-first web app that helps people who struggle to start things (ADHD, autism, intellectual disabilities, blindness or low vision). It is an open-source portfolio project that the author wants to be genuinely good and genuinely useful, not a demo. Build it with care.

Read these first, in order: `PRODUCT.md` (what and why), `DESIGN.md` (how it looks and sounds), `BUILD_PLAN.md` (the order of work).

## The one-line test

Every decision should make it easier for a person to take **one small step without feeling judged**. If a feature adds pressure, clutter, or a score, cut it.

## Hard rules (never break these)

1. **No scores, percentages, grades, timers, countdowns, red colors, or failure states shown to the learner or task user.** Ever. Internal numbers exist, but they stay internal. The caregiver view is the only place trends appear.
2. **One thing on screen at a time.** Never show a long list to the person doing the task or lesson.
3. **Voice first, never voice only.** Every action works by voice, by touch, and by keyboard.
4. **Works with zero setup.** The app must run fully without an API key, using hand-written fallback lessons. The Claude API only improves lesson wording.
5. **Decisions are rule-based and readable.** All adaptation logic lives in `src/lib/engine` as pure TypeScript with unit tests. The LLM never decides what the user sees next. It only writes lesson text.
6. **No guilt copy.** Never write "you missed", "you failed", "streak lost", or "try harder". See the voice section in `DESIGN.md`.
7. **Accessibility is the floor, not polish.** Screen reader announcements, visible focus, 48px minimum targets, AAA contrast for text where possible, `prefers-reduced-motion` respected, text scaling to 200% without breaking.
8. **Privacy by default.** Data stays in the browser (localStorage). No analytics, no tracking. The API route sends only topic, level, and format, never personal data.

## Stack

- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS with design tokens from `DESIGN.md` as CSS variables
- Radix UI primitives (via shadcn/ui if useful) for accessible behavior, restyled to match `DESIGN.md`
- Motion (framer-motion) for the few animations that matter
- Web Speech API: `speechSynthesis` for speaking, `SpeechRecognition` for listening (feature-detect, always provide fallback)
- Vitest for engine tests, Playwright for one end-to-end smoke test and screenshots
- Claude API through a Next.js route handler (`app/api/lesson/route.ts`), key from `ANTHROPIC_API_KEY`, with cached results and fallback

## Structure

```
src/
  app/            routes: /, /today, /learn, /path, /caregiver, /settings, /onboarding, api/lesson
  components/     UI (stone, voice-button, step-card, lesson-card, path-map, ...)
  lib/engine/     pure logic: graph.ts, ease.ts, picker.ts, smaller.ts, steady.ts, mastery.ts, recommend.ts, checkins.ts
  lib/voice/      speak.ts, listen.ts, commands.ts
  lib/store/      localStorage-backed state (zustand or a small custom store)
  data/           tasks.json, topics.json, lessons/*.json
tests/            engine unit tests + e2e
docs/             screenshots, notes
```

## How to work

- **Plan before coding.** For each phase in `BUILD_PLAN.md`, write a short plan, then build, then verify.
- **Use design skills.** If the `frontend-design` skill (or other installed design skills such as Impeccable or a taste/UI-polish skill) is available, use it for every UI phase and follow `DESIGN.md` where they overlap. `DESIGN.md` wins on any conflict, because it was written for this subject.
- **Look at what you build.** Run the dev server, take Playwright screenshots at 390px and 1280px, in light and dark mode, and critique them against `DESIGN.md`. Fix before moving on.
- **Test the engine first.** Write the engine and its tests before any UI that depends on it.
- **Commit small** with clear messages after each working step.
- **Do not add features** that aren't in `PRODUCT.md`. If you think something is missing, add it to a `IDEAS.md` file and move on.
- **Ask before** adding new dependencies beyond the stack above.

## Definition of done

- `npm run build` and `npm test` pass with no warnings
- The whole app works offline-from-the-API (no key) and with a key
- Complete a task and a lesson using only voice, only keyboard, and only a screen reader (VoiceOver or NVDA) without getting stuck
- Lighthouse accessibility score of 100 on every route
- Demo mode shows adaptation within two minutes
- README has real screenshots, and the repo has an MIT license

## Anti-goals

No gamification, leaderboards, points, badges, confetti, mascots, or childish styling. The people using this are often adults. The tone is warm, calm, and respectful.
