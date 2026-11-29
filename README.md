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

## Screenshots

*(Add screenshots of Today, Learn, and Your path here once built.)*

## Run it

```bash
git clone <your-repo-url>
cd first-step
npm install
npm run dev
```

Open http://localhost:3000. Use Chrome or Edge for voice input.

Optional: add `ANTHROPIC_API_KEY` to `.env.local` to have Claude write fresh lessons. Without a key, First Step uses the hand-written lessons in `src/data/lessons`.

```bash
npm test        # engine tests
npm run build   # production build
```

## Built with

Next.js, TypeScript, Tailwind CSS, Radix UI, Motion, the Web Speech API, and the Claude API (lesson wording only).

## Accessibility

Designed to WCAG 2.2 AAA contrast where possible, with 48px minimum targets, full keyboard support, screen reader announcements for every step, reduced motion support, and adjustable voice speed and text size. See [DESIGN.md](DESIGN.md).

## Honest limits

First Step is a supportive tool, not a medical or therapeutic product. It has not yet been tested with a broad group of real users, and that is the most important next step. If you use it, or work with people who might, please open an issue and tell us what helped and what didn't.

## Roadmap

- User testing with blind, neurodivergent, and intellectually disabled people and their caregivers
- More tasks and subjects, and a shared library of task breakdowns
- Check-in scheduling for caregivers and support workers
- More languages for voice

## Docs

[PRODUCT.md](PRODUCT.md) · [DESIGN.md](DESIGN.md) · [CLAUDE.md](CLAUDE.md) · [BUILD_PLAN.md](BUILD_PLAN.md)

## License

MIT
