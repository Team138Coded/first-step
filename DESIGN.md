# DESIGN.md

## The idea: stepping stones across still water

First Step is about taking one small step and having somewhere solid to put your foot. The whole design grows from that image. The person is standing at the edge of calm water. There is one stone in front of them. When they step, the water ripples once, softly, and the next stone is there.

- **The stone is the memorable thing.** Everything else stays quiet so the stone can carry the moment.
- **Water is calm and flat.** No gradients, no decorative waves. A single thin ripple ring is the only ornament, and it appears only when the person acts (tap, step, or scroll).
- **Stones are never identical.** Each has its own slightly irregular, pebble-like outline, so the screen feels hand-placed and human, not templated.

## Do not design these defaults

Avoid: cream background with terracotta accent; dark mode with one neon accent; rows of identical rounded cards with the same grey shadow; gradient washes; all-caps tracked eyebrow labels; numbered 01/02/03 markers on things that aren't a sequence; one word accented in a headline; arrows appended to button text; confetti, badges, mascots, stars. If something looks like a generic app template, redo it.

## Color

Light ("Morning") and dark ("Night tide"). Define as CSS variables. Always verify contrast in code; text must reach 7:1 where possible and never below 4.5:1.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--water` | `#E8F0F1` | `#0B1F25` | Page background |
| `--ink` | `#0F2E35` | `#E6F1F2` | Body and headline text |
| `--ink-soft` | `#3F5A61` | `#A9C3C8` | Secondary text (check 7:1) |
| `--stone` | `#CFCBE3` | `#2A3B4A` | Learning stones, surfaces |
| `--stone-now` | `#F4B942` | `#F4C25B` | The one current stone |
| `--lagoon` | `#1B6B73` | `#7CC5CB` | Primary buttons, links, focus |
| `--lagoon-deep` | `#134F56` | `#A8DDE1` | Text-on-water links |
| `--pool` | `#F6FAFA` | `#12323A` | Raised surfaces (caregiver view, dialogs) |

Rules: gold is used **only** for the current stone, never for buttons, links, or decoration. There is **no red** anywhere. For "needs attention" in the caregiver view, use a quiet outlined stone and plain words. Never rely on color alone: state is also shown by shape, outline, and text.

## Type

One family: **Atkinson Hyperlegible Next** (made by the Braille Institute for maximum character distinction). Load with `next/font`. Using one family keeps it calm; hierarchy comes from size and weight.

| Role | Size | Weight | Notes |
|---|---|---|---|
| Step text (the stone) | clamp(2.25rem, 7vw, 3.5rem) | 700 | tracking -0.02em, line-height 1.1 |
| Heading | 1.75rem | 700 | |
| Body | 1.25rem (20px base) | 400 | line-height 1.55, max 60 characters wide |
| Small | 1rem | 400 | never smaller than 16px |

Sentence case everywhere. Left-aligned text. Text scales to 200% with no loss of content. Respect the user's text-size setting by changing the root size.

## Shape and space

- Base spacing unit 8px. Generous: 24 to 48px between major things.
- **Stone (large):** `border-radius: 58% 42% 52% 48% / 46% 54% 46% 54%`. Make 4 or 5 variants of this irregular radius and rotate through them so no two consecutive stones match.
- **Pebble (buttons):** fully rounded ends with slightly different heights of left and right curve is unnecessary; use a plain pill, minimum 56px tall, 48px wide minimum. Primary = lagoon fill with `--water` text. Secondary = 2px lagoon outline, no fill. One primary action per screen.
- **No box shadows.** Depth comes from fill difference and a 2px outline in `--ink-soft` at low emphasis. The current stone gets two concentric thin rings (1.5px, lagoon at 40% and 20% opacity) drawn behind it.
- Page max width 720px for Today and Learn, centered. Your path uses the full width.

## Screens

**Today**

```
 ┌──────────────────────────────┐
 │  Good morning, Sam           │   (small, ink-soft, top-left)
 │                              │
 │       ╭──────────────╮       │
 │      (                )      │   one large gold stone,
 │      (  Open the      )      │   step text inside, centered
 │      (  fridge        )      │   in the stone only
 │       ╰──────────────╯       │
 │                              │
 │   [   I did it   ]           │   primary pebble
 │   [ Make it smaller ]        │   secondary pebble
 │                       (mic)  │   voice button, bottom-right
 └──────────────────────────────┘
```

**Learn**

```
 ┌──────────────────────────────┐
 │  Colours and shapes          │
 │                              │
 │  A circle has no corners.    │   one idea in large body text,
 │  Can you find one in the     │   on a lilac stone
 │  room?                       │
 │                              │
 │  ● ● ○ ○                     │   quiet progress dots, not a bar
 │  [ Read it to me ]           │
 │  [ Another way ]             │
 └──────────────────────────────┘
```

**Your path**

```
        ( Animals )               filled lilac stone  = comfortable
              \
         ( Habitats )◎            gold-ringed stone   = growing now
                \
           ( Weather )            outlined, dashed    = next, when ready
```

Stones follow a gentle S-curve down the water. Tap a stone to hear what's in it. For screen readers, this is a real ordered list in the DOM, with the visual map layered on top, and each item reads like "Animals, comfortable" / "Habitats, growing now" / "Weather, next when you're ready".

**Caregiver:** a calmer, more informational layout on `--pool` surfaces. Plain-language sentences, not charts or numbers. Settings use large, labeled controls.

## Motion

One rule: the person causes the motion. Three kinds of input count as a person's action. Nothing else moves.

### 1. Taps and steps (discrete)

- **I did it:** the stone settles (scale 1 → 0.97 → 1, 180ms), one ripple ring expands and fades (500ms), the next stone slides in from the right (350ms, ease-out).
- **Make it smaller:** the stone divides. A ghost of it peels away to the lower left and fades while the stone shrinks to the smaller step (300ms total).
- **Tap on bare water:** one ripple ring from the touch point (500ms). Nothing else. This is the only response the background gives.
- **Tap a stone on Your path:** one ring around that stone, then its description is spoken.

### 2. Scroll and drag (continuous, live)

Motion is bound 1:1 to the person's movement and stops the moment they stop. Nothing keeps running on its own, and it always reverses when they scroll back.

- **Your path:** stones sit slightly off their slot along the S-curve (±24px sideways, opacity 0.6) and drift into place as each one passes the middle of the screen, driven by scroll position, not by a timer. The stone nearest the middle gets its one ripple ring when it arrives.
- **Learn:** ideas are a horizontal swipe row with scroll-snap. The stone follows the finger 1:1, then springs into place (350ms, `cubic-bezier(.2,.8,.2,1)`). Position is shown by the progress dots and the words "2 of 4".
- **Today:** pulling the current stone down a little and letting go behaves like "make it smaller" (a keyboard and voice equivalent always exists).

### 3. Living water (optional, off by default)

A caregiver or the person can turn this on in settings. It adds no new ornament. The two existing rings behind the current stone breathe slowly (scale 1 → 1.04, 6s, sine, opacity 40% and 20% unchanged). Off when reduced motion is on, when the tab is hidden, and in battery saver. Never on by default, because a calm screen has to stay calm for people who are easily overwhelmed.

### Motion tokens

| Token | Value |
|---|---|
| Settle | 180ms, ease-in-out |
| Ripple | 500ms, ease-out, ring scales 0.4 → 1.8 and fades from 0.7 to 0 |
| Slide-in | 350ms, ease-out, 48px from the right |
| Divide | 300ms (150 shrink, 150 settle) |
| Spring | 350ms, `cubic-bezier(.2,.8,.2,1)` |
| Crossfade | 150ms |

Animate only `transform` and `opacity`. Use the Web Animations API for steps and CSS scroll-driven animation (`animation-timeline`) for scroll, with an IntersectionObserver fallback. Hold 60fps on a mid-range phone.

### What we take from the reference site, and what we leave

Reference: tengilemalamala.com. Its structure is one dominant image per moment, a swipe gallery with a plain "1 / 6" counter, and staggered, offset layouts that feel hand-placed.

- **Take:** one dominant focal element per screen (our stone); the swipe row with a plain counter (Learn); the staggered, offset placement (Your path).
- **Leave:** the autoplaying hero video (auto-advancing content breaks the accessibility floor); mosaics of many images; parallax; entrance animations on page load.

### Reduced motion

Replace every motion above with a 150ms crossfade. Scroll-linked drift becomes static stones in their slots. Living water is off. Dragging still works, without the spring. Check `prefers-reduced-motion` and the in-app setting.

### Never

No idle animation unless Living water is switched on. No parallax. No hover effects on non-interactive things. No flashing. No motion on page load.

## Sound and voice

- Speech rate default 0.9, user-adjustable from 0.6 to 1.4. Pitch default.
- On a completed step: a soft two-note chime (generated with the Web Audio API, under 600ms, optional in settings). No buzzers, no failure sounds. Nothing happens in audio when someone taps "make it smaller" except the new step being spoken.
- Voice commands: "done", "I did it", "smaller", "too hard", "again", "next", "read it", "another way", "stop". Accept natural variants.
- Always announce state changes through an `aria-live="polite"` region so screen readers match what's spoken.

## Voice of the words

Warm, plain, short, and never judging. The UI speaks as the product ("Your first step"), not as a person.

| Say | Don't say |
|---|---|
| Your first step is: open the fridge. | You have 6 tasks to complete today. |
| Let's make that smaller. | You didn't finish. |
| That's breakfast done. | Great job!! You earned 10 points! |
| Want to try another way? | Wrong, try again. |
| Tomorrow starts small. | You lost your streak. |
| Nothing here yet. Pick a first step. | No data. |

Rules: sentence case, contractions, no "please", no "simply" or "just", no exclamation marks in system copy, no ampersands, errors say what happened and what to do. Each line does one job. Spoken lines under 12 words where possible.

## Accessibility floor

- WCAG 2.2 AA minimum, AAA text contrast where possible
- Visible focus ring: 3px lagoon outline with 3px offset, on every interactive element
- Minimum target 48x48px, 56px for primary actions
- Full keyboard use with a logical order; no keyboard traps; Esc closes dialogs
- Semantic HTML first, ARIA only to fill gaps; landmarks on every page
- Voice, touch, and keyboard each complete every task
- No time limits, auto-advancing content, or flashing
- Works at 200% text size and 320px width
- Test with VoiceOver and NVDA; run axe in Playwright on every route

## Review checklist (run after every UI phase)

1. Screenshot at 390px and 1280px, in light and dark. Does the stone remain the clear focus?
2. Is there exactly one primary action per screen?
3. Did anything slip in from the "do not design" list? Remove it.
4. Remove one more decoration. Then look again.
5. Read all copy aloud. Does any line sound like an app, not a kind person?
6. Operate it with eyes closed using voice and keyboard only.
7. Scroll slowly, then fast, then reverse. Does every movement stop when you stop and run backwards when you do? Turn on reduced motion. Is anything still moving?
