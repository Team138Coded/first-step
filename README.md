# First Step

*Every big thing starts with something small enough to begin.*

First Step is a calm, voice-first web app for people who find it hard to *start*: people with ADHD, autism, intellectual disabilities, and people who are blind or have low vision. It does two things.

**Today** takes an everyday task (making breakfast, brushing teeth) and gives you only the smallest first move. Not the whole list. If that move still feels too big, you say so, and it gets smaller. If things are going well, the first move slowly grows with you.

**Learn** teaches gently, with no marks, no scores, and no timers. It starts with a few friendly activities to find what you already know well, then teaches those subjects a little deeper, and slowly opens up related ones. It notices how you like to learn (listening, stories, pictures) and leans that way.

> Built because most task apps assume the hard part is remembering. For a lot of people, the hard part is starting.

## Why it's different

- **Voice first, not voice only.** Everything works by speaking and listening. Buttons and keyboard work too.
- **One thing at a time.** You never see a long list.
- **No judgment.** No scores, red marks, countdowns, or streak guilt. A missed day just means tomorrow starts smaller.
- **It adapts.** Decisions come from simple, transparent rules you can read in `src/lib/engine`. No black box decides what you see.
- **Works without an account or an API key.** Your data stays in your browser.

## See it

![A simulated week in demo mode: a skipped step comes back smaller, breakfast starts further along, animal names becomes familiar, and a new subject appears on the path.](docs/demo.gif)

Open `/demo` (or add `?demo=1` to any page) for this walkthrough: a simulated week, built by the same rules the app uses, one quiet line at a time.

| Today | Learn | Your path |
| --- | --- | --- |
| ![Today: one gold stone reading "Open the fridge", with I did it, Make it smaller, Say it again, Not now, and Talk.](docs/screenshots/today-390-light.png) | ![Learn: one idea on a lilac stone, with Want to try one?, Read it to me, Another way, and Next idea.](docs/screenshots/learn-390-light.png) | ![Your path: subjects as stepping stones down the page, filled for familiar, outlined for growing, dashed for next.](docs/screenshots/path-390-light.png) |

| Caregiver view (dark) | Onboarding (dark) |
| --- | --- |
| ![The caregiver view: plain sentences about how things are going, with no numbers or charts.](docs/screenshots/caregiver-1280-dark.png) | ![Onboarding: the example step "Open the fridge", spoken aloud.](docs/screenshots/onboarding-1280-dark.png) |

More in [docs/screenshots](docs/screenshots), every screen in light at phone size and dark at desktop size.

## Run it

You need Node.js 20.9 or newer.

```bash
git clone <your-repo-url>
cd first-step
npm install
npm run dev
```

Open http://localhost:3000. A first visit starts with a short welcome; after that it opens on Today. Use Chrome or Edge for voice input; everything also works by touch and keyboard.

Optional: copy `.env.example` to `.env.local` and add your `ANTHROPIC_API_KEY` to have Claude write fresh lessons. Without a key, First Step uses the hand-written lessons in `src/data/lessons`. Only the topic, level, and format are ever sent, never anything about the person.

## Test it

```bash
npm test                          # engine and rule tests (Vitest)
npm run build                     # production build
npx playwright install chromium   # once, before the browser tests
npm run test:e2e                  # Playwright: flows by touch, keyboard, and voice; axe on every route
```

With the app running (`npm run build && npm run start`):

```bash
npm run lighthouse    # Lighthouse accessibility audit on every route; fails below 100
npm run screenshots   # regenerates docs/screenshots and docs/demo.gif
```

## Deploy it

First Step deploys to [Vercel](https://vercel.com) with no configuration:

1. Push this repository to GitHub, then choose **Add New → Project** in Vercel and import it. Vercel detects Next.js; keep the defaults.
2. Optional: under **Settings → Environment Variables**, add `ANTHROPIC_API_KEY` for Production (and Preview if you like). Leave it out and the app runs on the hand-written lessons.
3. Deploy. Generated lessons are cached per topic, level, and format, so each one is written once.

With the Vercel CLI instead: `npx vercel`, then optionally `npx vercel env add ANTHROPIC_API_KEY`, then `npx vercel --prod`.

## Built with

Next.js, TypeScript, Tailwind CSS, Radix UI, Motion, the Web Speech API, and the Claude API (lesson wording only).

## Accessibility

Designed to WCAG 2.2 AAA contrast where possible, with 48px minimum targets, full keyboard support, screen reader announcements for every step, reduced motion support, and adjustable voice speed and text size. See [DESIGN.md](DESIGN.md).

Checked in code on every change: axe on every route in light and dark, a Lighthouse accessibility score of 100 on every route, a visible focus ring on every tab stop, 48px targets, no sideways scrolling at 320px wide with text at 200%, and token contrast in both modes.

## Honest limits

First Step is a supportive tool, not a medical or therapeutic product. It has not yet been tested with a broad group of real users, and that is the most important next step. If you use it, or work with people who might, please open an issue and tell us what helped and what didn't.

## Roadmap

- User testing with blind, neurodivergent, and intellectually disabled people and their caregivers
- More tasks and subjects, and a shared library of task breakdowns
- Check-in reminders for caregivers and support workers (today the caregiver view plans times; it never sends anything)
- More languages for voice

## Docs

[PRODUCT.md](PRODUCT.md) · [DESIGN.md](DESIGN.md) · [CLAUDE.md](CLAUDE.md) · [BUILD_PLAN.md](BUILD_PLAN.md)

## License

MIT
