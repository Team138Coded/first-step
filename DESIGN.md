---
name: First Step
description: One small step at a time, on a hand-cranked paper stage.
colors:
  fold: "#2b3a8c"
  fold-night: "#a3adf0"
  fold-deep: "#1d2766"
  fold-deep-night: "#c4cbf6"
  on-fold: "#f5efe3"
  on-fold-night: "#1d1914"
  board: "#cfac7c"
  board-night: "#2b2118"
  sheet: "#f5efe3"
  sheet-night: "#2c261f"
  paper: "#fcf9f2"
  paper-night: "#ece3d1"
  on-paper: "#1b1713"
  ink: "#1b1713"
  ink-night: "#f2e9da"
  ink-soft: "#3d332a"
  ink-soft-night: "#cdbfa8"
  shadow-ink: "rgb(43 39 36 / 0.45)"
  shadow-ink-night: "rgb(0 0 0 / 0.6)"
  lamp: "rgb(255 248 230 / 0.35)"
  lamp-night: "rgb(255 196 120 / 0.2)"
typography:
  display:
    fontFamily: "Big Shoulders Stencil, Atkinson Hyperlegible Next, sans-serif"
    fontSize: "clamp(2.5rem, 9vw, 5.5rem)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "0.01em"
  step:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 7vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Big Shoulders Stencil, Atkinson Hyperlegible Next, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
rounded:
  none: "0px"
  notch: "10px"
  notch-small: "6px"
  notch-panel: "16px"
spacing:
  gutter: "24px"
  gutter-wide: "48px"
  page: "760px"
  prose: "60ch"
components:
  button-primary:
    backgroundColor: "{colors.fold}"
    textColor: "{colors.on-fold}"
    rounded: "{rounded.notch}"
    typography: "{typography.body}"
    height: "56px"
    padding: "8px 20px 8px 32px"
  button-primary-hover:
    backgroundColor: "{colors.fold-deep}"
    textColor: "{colors.on-fold}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.notch}"
    typography: "{typography.body}"
    height: "56px"
    padding: "8px 32px"
  button-secondary-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.on-paper}"
  button-quiet:
    textColor: "{colors.fold-deep}"
    typography: "{typography.body}"
    height: "48px"
    padding: "0 20px"
  piece-now:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.on-paper}"
    rounded: "{rounded.notch}"
    typography: "{typography.step}"
    padding: "36px 28px"
  piece-known:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.notch}"
  choice-on:
    backgroundColor: "{colors.fold}"
    textColor: "{colors.on-fold}"
    rounded: "{rounded.notch-small}"
    typography: "{typography.small}"
    height: "48px"
  input-text:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.on-paper}"
    rounded: "{rounded.none}"
    typography: "{typography.body}"
    height: "56px"
    padding: "0 16px"
  nav-tab-current:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.on-paper}"
    typography: "{typography.label}"
    height: "48px"
  voice-button:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.notch}"
    size: "64px"
---

# Design System: First Step

## Overview

**Creative North Star: "The Paper Procession"**

First Step is a hand-cranked paper theatre. Each step is one cut-paper figure on a lit kraft stage, and it comes alive when the person turns the crank. They see one folded figure and its step, press "I did it", and watch the figure fly off and the next one rise out of the ledge. Asking for smaller folds the figure into two small ones. Your path is the procession of subjects hanging off one crank line. The world refuses the wellness-app checklist of rounded cards: every surface is a notched paper piece with a lift shadow, placed by hand at a slight tilt, on a kraft board with real fibre.

**The cinematic decision is the user's, and it is settled.** The user chose this live, animated, 3D world for every screen, replacing the earlier calm, minimal-motion stepping-stones world and its rule that nothing moves unless the person moves it. The paper stage breathes at rest, figures rise, fly and fold, and the crank turns. Later work must not quietly strip the stage, flatten the pieces, or reinstate the old "nothing moves" rule. What stays binding is the accessibility floor: everything the stage shows is decorative and hidden from screen readers, every word lives in the page, and with less motion (device setting or the in-app "Less motion") the stage stands still and every transition becomes a 150ms crossfade.

The procession still serves the one-line test: one step on screen, no scores, no red, no failure states. The theatre is how the step arrives, never a reward for finishing it.

**Key Characteristics:**
- Kraft board ground, pulp-white paper, charcoal shadow ink, one deep indigo fold.
- Notched eight-point paper pieces, tilted a degree or less, lifted by a soft drop shadow.
- The indigo tab marks the one current piece; the indigo crank is the one primary action.
- A live three.js paper stage above the step on Today, Learn and onboarding.
- Stencil caps for short labels and page names; Atkinson Hyperlegible Next for everything read.
- Light and dark as a workshop by day and the same workshop at night under a lamp.

## Colors

A workshop palette: warm kraft and paper, charcoal ink, and a single indigo fold that never turns red. Every token is a `light-dark()` pair in `src/app/globals.css` (by day, at night); the theme follows the device, and `data-theme` on `<html>` pins it.

### Primary
- **Indigo Fold** (by day #2b3a8c, at night #a3adf0): the crank (primary button), the tab on the current piece, chosen options, focus rings, selection, `accent-color`. The source world's crimson, translated, because First Step never uses red.
- **Deep Fold** (#1d2766 / #c4cbf6): crank hover, links and quiet buttons on paper and kraft. Under "More contrast" it replaces the fold everywhere.
- **On Fold** (#f5efe3 / #1d1914): words on the crank and on chosen options.

### Neutral
- **Kraft Board** (#cfac7c / #2b2118): the ground of every page, with an inline SVG fibre texture (fractal noise, 240px tile) so there is no image to load. Also the fill of the sticky crank band.
- **Sheet** (#f5efe3 / #2c261f): paper pieces that are not current: panels, secondary buttons, the choice-group tray, comfortable subjects.
- **Pulp White** (#fcf9f2 / #ece3d1): the current step's strip, the current nav tab, inputs. Always pale, so at night it reads as paper under a lamp.
- **On Paper** (#1b1713 in both modes): text on pulp white stays dark at night.
- **Charcoal Ink** (#1b1713 / #f2e9da): body and headline text, borders on secondary controls, the crank line on Your path.
- **Pressed Ash** (#3d332a / #cdbfa8): secondary text. Under "More contrast" it becomes full ink.
- **Shadow Ink** (rgb 43 39 36 / 0.45 by day, black / 0.6 at night): the colour of every lift shadow and the stage fallback's cast shadow.
- **Lamp** (warm white / 0.35 by day, amber / 0.2 at night): the radial pool of light behind the paper stage.

### Contrast (tested in `tests/tokens.test.ts`, by day / at night)
- Ink on board 8.35 / 13.08; ink on sheet 15.56 / 12.42; on-paper on paper 16.95 / 13.98.
- Ink-soft on sheet 10.75 / 8.27; ink-soft on board 5.77 / 8.71 (AA floor on kraft).
- On-fold on fold 8.79 / 8.15; on-fold on fold-deep 11.95 / 11.00.
- Fold-deep on sheet 11.95 / 9.42; fold-deep on board 6.42 / 9.91 (links on kraft are bold).
- Fold on board 4.72 / 7.34 and on sheet 8.79 / 6.97 (focus rings and outlines, non-text floor 3:1).

### Named Rules
**The One Indigo Rule.** Indigo means "this one, now": the crank, the current piece's tab, the chosen option, the figure's fold in motion, focus. It is never decoration.

**The No Red Rule.** There is no red, crimson or warning hue anywhere, including the stage. Problems are said in plain ink in bold, with what happened and what to do.

**The Fixed Fold Rule.** On the 3D stage the indigo fold is one fixed #2b3a8c in both modes: it carries no text, so it needs no night variant. Page tokens follow the mode; the stage's fold does not.

## Typography

**Display Font:** Big Shoulders Stencil (SIL OFL, self-hosted from `assets/fonts`, with Atkinson Hyperlegible Next as fallback)
**Body Font:** Atkinson Hyperlegible Next (self-hosted variable, 200 to 800, with system-ui fallback)

**Character:** Condensed stencil caps are the theatre's painted signage; Atkinson Hyperlegible Next, made for maximum character distinction, carries every word a person has to read.

### Hierarchy
- **Display** (stencil, 700, clamp(2.5rem, 9vw, 5.5rem), 0.92, uppercase): page names only ("Learn", "Your path", "Settings", "Caregiver view", "Demo").
- **Step** (Atkinson, 700, clamp(2.25rem, 7vw, 3.75rem), 1.08, -0.02em): the current step on its pulp-white strip. The only poster-scale reading text.
- **Headline** (Atkinson, 700, 1.75rem, 1.2): finished lines, lesson ideas, caregiver headings. Stencil caps at this size only for short panel names.
- **Body** (Atkinson, 400, 1.25rem / 20px, 1.55, max 60ch): everything read. Buttons use it bold.
- **Small** (Atkinson, 400, 1rem, 1.5): never smaller than 16px.
- **Label** (stencil, 700, 1rem, 0.08em, uppercase): nav tabs, the greeting placard, the "Talk" / "Listening" word, the wordmark.

Sentence case for everything read. Left-aligned text. All sizes are rem, so the text-size setting (Usual, Large 112.5%, Larger 125%) scales the root and every size follows to 200% without breaking.

### Named Rules
**The Signage Rule.** Stencil caps are for short labels and page names only, a few words at most. Never a sentence, a step, a lesson, or a button label.

## Layout

- Today and Learn sit in a centered column, max 760px, with 24px side gutters (48px from 640px up). Your path uses the full width up to 56rem.
- Top to bottom on Today: the greeting placard, the paper stage (clamp(8.5rem, 22vh, 22rem), taller from 640px up), the current piece overlapping the stage's ledge by 24px, then the crank band.
- **The crank band** on Today and Learn is sticky to the bottom of the screen, on kraft, with a 2px ink rule above it, respecting the safe-area inset and scrolling inside itself up to 55vh at large text. It holds the crank first, then the secondary button, then quiet text buttons, with Talk pushed to the right. Actions keep the same place on every step.
- The header is a row of paper tabs standing on a 2px crank line; the tab row never wraps and scrolls inside itself at large text sizes.
- Base unit 8px; 24 to 48px between major things.

## Elevation & Depth

Depth is paper lifted off a board, plus one real light source on the stage. Pieces cast a soft shadow down and away from the board; the stage casts a long charcoal shadow from a lamp at the upper left onto a transparent canvas, so the page's own kraft shows through.

### Shadow Vocabulary
- **Paper lift** (`filter: drop-shadow(0 6px 10px var(--shadow-ink))`): every paper piece, button, voice button and panel except dashed "next" pieces. A drop-shadow on the wrapper, because the clip-path would cut a box-shadow off.
- **Stage cast** (three.js directional light at (-3.2, 4.2, 4), PCF soft shadows, shadow-only wall and ledge at 0.34 / 0.26 opacity by day, 0.85 / 0.7 at night): the figure's shadow on the kraft.
- **Fallback cast** (`drop-shadow(22px 10px 8px var(--shadow-ink))`): the flat SVG figure's long shadow.

### Named Rules
**The Soft Shadow Rule.** Every shadow has offset and blur. No hard offset shadows.

## Shapes

- **The notch.** Paper pieces are cut with an eight-point `clip-path` polygon (`--notched`) that clips each corner by `--notch`: 10px by default, 6px on small choices and the greeting placard, 16px on panels. Eight points, never more. No rounded corners on paper.
- **The tilt.** Pieces rotate through five hand-placed tilts of a degree or less (-1deg, 0.6deg, -0.4deg, 1deg, -0.7deg) so no two in a row sit the same. Never more than a degree: placed by hand, still easy to read.
- **Edges by state.** Filled sheet = familiar. Sheet with a 3px ink edge = growing. 2px dashed ash edge on bare board, no lift = next. Pulp white with the indigo tab = now. State always reads by fill, edge and tab, not colour alone.
- Round shapes appear only as mechanism: the pin joints on Your path and the crank's disc and knob.

## Components

### Buttons (Pebble)
Paper tabs that press like a mechanism.
- **Shape:** notched paper (10px), at least 56px tall (48px for quiet), bold 20px text, with the paper lift.
- **Primary, the crank:** indigo fold with on-fold text and an SVG crank (disc, axle, arm, knob) after the label. The crank turns once per press (600ms, cubic-bezier(0.23, 1, 0.32, 1)), still with less motion. Hover deepens to fold-deep. One crank per screen.
- **Secondary:** sheet fill with a 2px ink border; hover turns to pulp white.
- **Quiet:** no fill, fold-deep text with a 2px underline that thickens on hover. For "Say it again", "Not now", "Another way".
- **Press:** lifts 2px on hover and sinks 2px on press (150ms), only when motion is allowed.
- The notch and fill sit on an inner span so the focus ring and shadow are never clipped.

### The Piece
The cut paper piece holding a step, an idea, or a subject. Large (min 160px tall, step type) on Today and Learn; small (min 80px, bold body) on Your path. States: now, known, growing, next (see Shapes). The current piece carries **the indigo tab**: a small notched indigo slip (56 by 24px) pinned above its top-left edge. Only one piece on any screen has the tab.

### The Paper Stage
A live three.js scene above the step on Today, Learn and onboarding, decorative and `aria-hidden`.
- One folded figure, alternating a paper crane and a paper boat, flat-shaded paper with crease edges, its wings or sail in the fixed indigo fold.
- Lit by a warm lamp from the upper left (amber at night) over a radial pool of lamp light on the kraft, with a 3px ink ledge line along the bottom.
- **Arrives** by rising out of the ledge (700ms, ease-out cubic). **At rest** it breathes slowly. **Done:** the wings beat once and it flies off up and to the right (800ms). **Smaller:** it folds shut and sinks, and two small figures unfold from the middle in its place. **Other changes:** it sinks away.
- **Less motion:** the new figure replaces the old with no movement, and the canvas renders on demand only.
- **Fallback:** a flat SVG folded figure with its cast shadow when WebGL is missing or software-only (SwiftShader, llvmpipe, Basic Render), and while the scene loads.
- The step's strip enters 250ms after the figure (350ms, 18px rise) so the figure leads; the step text alone crossfades (150ms) on "Say it again".

### Choice groups
A sheet tray with a 2px ink border holding small notched (6px) options, 48px tall. Hover turns an option pulp white; the chosen one is indigo with on-fold text. Radix toggle group gives radio semantics and arrow keys. Used for every setting and the Colours choice (Auto, Light, Dark).

### Inputs
Pulp white, 2px ink border, square corners, 48 to 56px tall, body-size on-paper text, the shared 3px indigo focus ring.

### Navigation
Paper tabs standing on the header's crank line, stencil label caps. The current page's tab is pulp white with a 2px ink border open at the bottom, rising flush with the line, plus `aria-current`. Others are fold-deep underlined text. The wordmark is a notched ink slip with board-coloured stencil caps. Navigation is hidden during onboarding.

### Voice button
A 64px square notched sheet piece with a 2px ink border and a microphone; listening fills it indigo. A visible stencil word beside it ("Talk" / "Listening") and `aria-pressed` carry the state, and the accessible name stays "Talk".

### Your path
Subjects hang off **one crank line**: a 4px ink rail down the left, a 4px ink arm out to each piece, and a round pin joint (20px, pulp white, 3px ink ring) where arm meets rail. Arms lengthen along a gentle sine sway so the procession wanders. Underneath it is an ordered list of buttons; tapping one opens its plain-line detail and speaks it.

### Caregiver and settings panels
Notched (16px) sheet panels with the paper lift and stencil panel names. Plain-language sentences, not charts or numbers. Settings use large, labeled controls: name, read each step aloud, speech rate, chime, text size (Usual, Large, Larger), contrast (Usual, More contrast), motion (Follow my device, Less motion), colours (Auto, Light, Dark), and how lessons start.

## Do's and Don'ts

### Do:
- **Do** cut every paper surface with the eight-point notch and give it the paper lift.
- **Do** keep exactly one indigo tab and one indigo crank per screen.
- **Do** keep the paper stage on Today and Learn, and keep it alive: rise, breathe, fly off on done, fold into two on smaller.
- **Do** keep the stage's fold fixed at #2b3a8c in both modes, and read every other stage colour from the CSS tokens.
- **Do** make the stage still under less motion and fall back to the flat SVG figure without hardware WebGL.
- **Do** keep the crank band sticky at the bottom of Today and Learn, with actions in the same order every time.
- **Do** show state by fill, edge, tab and words, never colour alone.

### Don't:
- **Don't** use red, crimson or any warning hue, anywhere, including the stage.
- **Don't** set sentences, steps, lessons or button labels in stencil caps.
- **Don't** tilt a piece more than one degree, or round a paper corner.
- **Don't** use hard offset shadows; every shadow has blur.
- **Don't** put words, state or meaning only in the stage; it is hidden from screen readers.
- **Don't** reinstate the old calm water-and-stones world or its "nothing moves on its own" rule; the cinematic world is the user's decision.
- **Don't** use confetti, badges, mascots, stars, scores, or numbered 01/02/03 markers on things that aren't a sequence.

## Sound and voice

* Speech rate default 0.9, user-adjustable from 0.6 to 1.4. Pitch default.
* On a completed step: a soft two-note chime (generated with the Web Audio API, under 600ms, optional in settings). No buzzers, no failure sounds. Nothing happens in audio when someone taps "make it smaller" except the new step being spoken.
* Voice commands: "done", "I did it", "smaller", "too hard", "again", "next", "read it", "another way", "stop". Accept natural variants.
* Always announce state changes through an `aria-live="polite"` region so screen readers match what's spoken.

## Voice of the words

Warm, plain, short, and never judging. The UI speaks as the product ("Your first step"), not as a person.

|Say|Don't say|
|-|-|
|Your first step is: open the fridge.|You have 6 tasks to complete today.|
|Let's make that smaller.|You didn't finish.|
|That's breakfast done.|Great job!! You earned 10 points!|
|Want to try another way?|Wrong, try again.|
|Tomorrow starts small.|You lost your streak.|
|Nothing here yet. Pick a first step.|No data.|

Rules: sentence case, contractions, no "please", no "simply" or "just", no exclamation marks in system copy, no ampersands, errors say what happened and what to do. Each line does one job. Spoken lines under 12 words where possible.

## Accessibility floor

* WCAG 2.2 AA minimum, AAA text contrast where possible
* Visible focus ring: 3px indigo fold outline with 3px offset, on every interactive element
* Minimum target 48x48px, 56px for primary actions
* Full keyboard use with a logical order; no keyboard traps; Esc closes dialogs
* Semantic HTML first, ARIA only to fill gaps; landmarks on every page
* Voice, touch, and keyboard each complete every task
* No time limits, auto-advancing content, or flashing
* Works at 200% text size and 320px width
* Test with VoiceOver and NVDA; run axe in Playwright on every route

## As built (the paper procession)

What the running app does today, so the doc and the app stay in step.

* **Next.js app, fonts self-hosted.** Atkinson Hyperlegible Next and Big Shoulders Stencil load through `next/font/local`, so builds need no network. Settings and progress persist in the browser.
* **Today:** four steps (open the fridge, take out one thing to eat, put it on a plate, sit down and eat). "Make it smaller" has two levels below each step, then "Take one slow breath". Finishing a smaller step returns to the bigger one. Finishing the last step shows "That's breakfast done." and "Tomorrow starts small."
* **Paper stage:** three.js through React Three Fiber, loaded on demand. A double tap within 400ms counts once, so a key bounce never skips a step.
* **Voice:** one mic button. Commands: stop, smaller, too hard, another way, read it, again, done, I did it, next. If the microphone is blocked, the app says what happened and what to do.
* **Contrast, checked in code:** every pair in Colors is asserted by `tests/tokens.test.ts`, which reads the tokens straight from `globals.css`. Secondary text on kraft reaches AA (5.77:1 by day), not 7:1.

## Review checklist (run after every UI phase)

1. Screenshot at 390px and 1280px, in light and dark. Does the current piece remain the clear focus?
2. Is there exactly one primary action per screen?
3. Did anything slip in from the "do not design" list? Remove it.
4. Remove one more decoration outside the paper stage. Everything left should carry words, mark the current step, or belong to the stage. Then look again.
5. Read all copy aloud. Does any line sound like an app, not a kind person?
6. Operate it with eyes closed using voice and keyboard only.
7. Watch the stage for a minute without touching anything. Does it only breathe slowly while it waits, and move on purpose only when the person answers? Turn on reduced motion. Is anything still moving?
