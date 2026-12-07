# DESIGN.md: First Step, a soft illustrated story world

This file is the complete design brief: theme, components, screens, audio, motion and the
story. It is visual and narrative only; it never changes behaviour. Behaviour lives in
PRODUCT.md and ALGORITHMS.md, which win if there is a conflict.
The story is a required part of the product. Without it the design is not acceptable.

## 1. Mood references and how to use them
Two reference screenshots set the mood (the owner has them; do not ask for them):
- A soft lavender task app: a "Today" list of rounded cards, each with a small outlined
  illustration on the right, a duration chip ("1 min"), a check circle, pastel card colours
  (lavender, peach, mint, blush), a date strip at the top, a simple bottom tab bar.
- Pastel widgets and a lock screen: a grainy lavender-to-pink gradient background with
  small outlined illustrations, circular progress rings, "Start focus 5 / 10 / 15 / 30 min"
  options, a big friendly clock, a live focus card.
Take: soft pastel surfaces, large rounded corners, grain-textured gradients, outlined flat
illustration, duration chips, ring progress, one clear card per thing.
Do NOT copy their artwork, characters, icons, wording or exact layouts. All art is original.
Do NOT copy their weaknesses: pink-on-pink and light-on-pastel text fail contrast.

## 2. Who it is for, and what that means for design
Children and adults who freeze at starting tasks (ADHD, autism profiles, intellectual and
learning disabilities), and blind and low-vision users, plus their caregivers.
Design consequences (apply everywhere):
- Fast to first action: from opening the app to hearing or seeing a first small step takes
  at most 2 taps or one spoken word.
- One thing per screen and one primary action. Same position every time.
- Short text: one idea per sentence, verbs first, concrete nouns, no idioms or sarcasm.
- Time is made visible and optional: soft rings, never alarming countdowns.
- Immediate, gentle feedback after every step.
- No walls of text, no dense lists, no clutter, no surprise movement.
- Forgiving: any step can be made smaller, postponed or repeated without penalty.
- Predictable: the same layout, wording and sounds every day.
- Nothing is only visual and nothing is only audio.

## 3. Design tokens (use these exact values; verified contrast ratios shown)
```css
:root {
  /* surfaces (backgrounds only; never text colours) */
  --bg:        #FBF8F3;  /* cream page */
  --lavender:  #C9B6F2;
  --peach:     #F8D9BE;
  --mint:      #CDEBC8;
  --blush:     #F6C9D6;
  --sky:       #CFE3F5;
  --card:      #FFFFFF;

  /* text and UI */
  --ink:       #2A2140;  /* all body and heading text: 14.3:1 on cream, 8.2:1 on lavender, 10-12:1 on other pastels */
  --ink-muted: #4A4060;  /* secondary text: use on cream or lavender; 5.2:1 on lavender, higher elsewhere */
  --accent:    #5B3FA8;  /* primary buttons; white text on it is 7.7:1 */
  --on-accent: #FFFFFF;
  --focus-inner: #FFFFFF; --focus-outer: #2A2140; /* two-tone focus ring: works on any background */

  /* shape and space */
  --radius-card: 24px; --radius-lg: 28px; --radius-pill: 999px;
  --space: 4px;           /* use multiples of 4; common gaps 12, 16, 24, 32 */
  --tap: 56px;            /* minimum height of primary controls */

  /* motion */
  --ease: cubic-bezier(.4, 0, .2, 1);
  --dur-fast: 150ms; --dur: 250ms; --dur-slow: 400ms;
}
[data-theme="dark"] {
  --bg: #1B1530; --card: #2A2145; --ink: #F4EFFA; --ink-muted: #CFC6E0;
  --accent: #C9B6F2; --on-accent: #1B1530;   /* 9.6:1 */
  --focus-inner: #1B1530; --focus-outer: #F4EFFA;
  /* pastel surfaces become deep, muted versions of the same hues */
}
```
Rules:
- Never use a pastel for text, icons that carry meaning, or borders that carry meaning.
- Text 4.5:1 minimum, lesson and step text 7:1 where possible, UI components 3:1.
- Never carry state by colour alone: add an icon, a shape or a word.
- Each room (subject) and each job category owns one pastel plus one distinct icon shape.
- A high-contrast theme (black, white, one accent) is required in addition to light and dark.
- Gradients: only soft two-colour pastel gradients with a subtle grain overlay, as backdrops
  behind plain panels; text never sits directly on a gradient without a solid panel.
- Verify every colour pair with a contrast checker in CI or a test; list failures in the report.

## 4. Typography
- One family for everything: Atkinson Hyperlegible (free, designed for legibility).
  Optional soft serif (Fraunces) only for large story titles.
- Body 18px minimum, line height 1.6, 45-65 characters per line, left-aligned, never justified.
- Step text is larger: 28-32px, bold, centred or left, one to two lines.
- Scale: 14 (labels), 18 (body), 22, 28-32 (step), 40-56 (story title). Text size user-adjustable to 200%.
- Optional dyslexia-friendly font in settings (offer it; do not claim it helps).

## 5. Layout and components
- Phone-first single column, 20px side padding. Tablet and desktop: a calm centred column
  (max about 560px for task flow) with generous margins; a two-column layout only for Learn and Path.
- Bottom tab bar, five labelled tabs with icons: Today, Tasks, Learn, Path, More.
  Labels always visible. More holds Helper (caregiver), Story gallery, Settings, Help.
- Cards: 24px radius, pastel fill, 16-20px padding, small outlined illustration at the right,
  title (ink), one-line description (ink-muted), duration chip, state icon (not started,
  in progress, done), generous 12-16px gaps. Whole card is the tap target.
- Duration chip: pill, white fill, ink text, e.g. "2 min".
- Buttons: primary is accent fill, white text, 56px tall, 20px radius, full width on phones.
  Secondary is white fill with ink outline. Never more than one primary per screen.
- Progress ring: 8px stroke, accent on a pastel track, centre shows "3 of 7" in text; the ring
  has a text equivalent and never flashes or pulses.
- Focus with Wren (optional visual timer): soft ring with 5, 10, 15, 30 minute choices as pills
  (as in the reference); numbers can be hidden; finish is a gentle chime and a kind line.
- Chips and toggles: large, labelled, with clear on and off states (icon plus word).
- Empty states always include one friendly illustration, one sentence and one action.
- Errors are explained plainly with a recovery action, never red alone, never blaming.
- Skeletons and loading: a calm Wren idle, not spinners that flash.

## 6. Illustration style and art bible
- Flat shapes, dark-plum outline (2-3px), pastel fills, subtle grain, simple faces (dot
  eyes, small mouth). Warm, quiet, uncluttered. No photographs, no 3D, no neon.
- Wren: a small round bird, cream belly, lavender back, peach cheeks, dot eyes, a tiny
  scarf. Slightly nervous, curious, kind. Has expressions: calm, curious, cheering, worried,
  sleepy. Idle animation is a slow blink and a small head tilt.
- The Keeper (the learner): chooses a name and builds a character with respectful options
  (skin tones, hair, glasses, hearing aids, wheelchair or cane, comfort objects, clothes).
  Disabled consultants review the options. No faces generated by AI without human review.
- The House: a small cosy house on a hill. Cutaway views per room. Warm lamp light is the only
  strong colour accent in each scene.
- Neighbours: Baker, Gardener, Postie, Shopkeeper, each a simple, kind character.
- The Helper: the caregiver's character, who waves from the gate (see story).
- A starter Wren (five expressions, SVG) is in art/wren-sheet.svg. Build characters as layered,
  code-friendly SVG so they stay consistent, tiny and animatable. Start from that sheet.
- Produce a style guide and character sheet first. Strongly consider a human illustrator for
  Wren, the Keeper options and the house; use generation only for variants and backgrounds,
  with the sheet as reference. Curate by hand and reject drift. Cap spend; approve each batch.
- Every illustration has alt text, or is marked decorative. Scenes are layered files
  (background, middle, foreground) for gentle parallax. SVG or optimised WebP; under 300 KB each.

## 7. THE STORY (required): "The House That Was Waiting"
Working title; owners may rename. The story is delivered in short audio-first vignettes.
### 7.1 Premise and theme
The Keeper (the learner) arrives at a small house on a hill in a quiet village. Every lamp is
out. Wren, a small bird in the chimney who is also a little nervous about new things, has been
waiting a long time. Wren explains: the lamps did not go out because anyone stopped caring.
They went out because a house waits for someone to arrive. And the house does not need an
expert. It only needs someone who takes one small step.
Theme: small steps matter, and you can always start smaller. The emotional line:
"You are not behind. You are arriving."
### 7.2 Characters
- The Keeper: the learner, the hero. Chooses name and look.
- Wren: guide and friend. Makes small mistakes too, never scolds, never says "wrong".
  Signature lines: "Shall we start with something small?" and "That was tricky. Let's try it another way."
- The Neighbours: Baker (routines and food), Gardener (patience and growing), Postie
  (reading and letters), Shopkeeper (numbers and money). They appear as rewards, never as judges.
- The Helper: a kind friend who waves from the gate at times that suit both people. In the
  app this is the caregiver or support worker. They never enter without the Keeper's welcome.
### 7.3 The world and the product, in the story's words
- A task is a "little job" around the house. A step is "a small thing". Every job has a
  "doorstep", the very first small thing, which is where the Keeper begins.
- Wren picks what feels easiest to begin right now ("Wren thinks this is a good one to start with").
- When the Keeper finishes a step, a small thing happens: a lamp warms, Wren chirps, a window brightens.
- MVT escalation (the doorstep moves further in): after several good days, "Wren trusts you
  with a little more", and the doorstep for that job moves one small thing further in.
- A broken streak: the job's lamp dims to a soft glow, never dark, and Wren says "Let's start
  closer to the door today." The doorstep moves back. No loss message, no blame.
- Re-decomposition (smaller steps): when a step keeps being hard, "Wren cuts the step into
  smaller boards so it is easier to step on." The new smaller steps are read aloud.
- The Helper's check-ins: "A friend waves at the gate." The Keeper can wave back, wait, or
  say not now.
- Learn: each subject is a room. The house starts with the hallway; the baseline is the walk.
### 7.4 Acts (every act maps to real product steps)
**Act 0, The Door (setup, about 2 minutes).** Dawn, a closed door, a quiet street. Wren
calls from the chimney. "Come in. Let's make the house comfortable." Setup choices (voice,
brightness, how Wren talks, sounds) are framed as arranging the house. The plain-language
Setup and Settings labels are always visible too.
**Act 1, The First Little Job (Tasks mode; within the first 2 minutes of use).** Before any
assessment, the Keeper does one tiny real job with Wren (for example "get a glass of water" or
"open the curtains"), in one or two small steps. The first lamp lights. This proves the app works
and gives an immediate win. Then Today shows "Your next step".
**Act 2, The House Wakes (daily use of Tasks).** Each job the Keeper does lights a window or
warms a lamp. Streak and level changes happen through the story language above. Neighbours
send small notes after milestones ("The Baker left warm bread at the door").
**Act 3, The Hallway and the Rooms (Learn module opens).** When the Keeper first opens Learn,
Wren leads "Wren's Welcome Walk": the no-marks baseline, told as a walk down the hallway
with short "little questions to help the house get to know you". The content layer always says
plainly this is the baseline and that nothing can be failed. Afterwards the house lights the
doors of the rooms that suit the Keeper, and the Keeper chooses where to start.
**Act 4, The Rainy Day (the middle of the story, emotional turn).** A storm arrives. Wren is
frightened. The Keeper helps Wren calm down using the calming steps from the Emotions room
(slow breathing, naming feelings, a safe spot). Wren says "I could not have done that
alone." This shows the Keeper is capable, not only helped. It also teaches the skill.
**Act 5, The Neighbours Come (social payoff).** Letters pile up; the Keeper reads the first
invitation (Reading room); chooses a small gift (Money room); says hello at the door
(Communication room). The village starts to visit.
**Act 6, The Gathering (finale).** When enough lamps are lit, the house glows at night
and the neighbours gather. The Keeper sees the house from outside with lit windows: the Path
screen. Wren: "Look. You made a home out of small steps."
**Open House (ongoing).** New seasons and new rooms, with ongoing review framed as "tending the lamps".
Lamps rest, never go dark.
### 7.5 The rooms (Learn module subjects) and their arcs
Subjects shown here are the planned set; the first prototype only needs basic English and maths.
Each room: one problem Wren cannot solve alone, one sound signature, one neighbour reward.
- Kitchen, "The Morning Pot": routines and planning. Sound: kettle, soft clock. Reward: warm bread.
- Reading nook, "The Unread Letters": basic English, reading and language. Sound: pages. Reward: the first invitation.
- Workshop table, "The Little Shop": basic maths, numbers and money. Sound: coins, tape measure. Reward: a gift for a neighbour.
- Study, "The Quiet Desk": focus and organising. Sound: pen, room tone. Reward: papers settle.
- Living room, "Hello, Neighbour": communication and social skills. Sound: murmur of conversation. Reward: a first visitor.
- Window seat, "The Rainy Day": emotions and regulation. Sound: rain on glass. Reward: the window glows.
- Desk, "The Telephone on the Hill": digital skills. Sound: gentle keys. Reward: a message from the village.
### 7.6 Story moments (format and rules)
- A story moment is one illustrated panel, 5-15 seconds of narration, and one line of text.
  Always skippable, replayable in the Story gallery (More), and with a transcript.
- Moments occur at: finishing the first step of a job, finishing a job, level up, kind reset,
  new room, a neighbour visit, a finale. Keep them rare enough to feel special.
- Story setting: On (default), Light (only big moments), Off. The story is part of the product
  and ships on by default; the learner can turn it down.
- Instructions are never inside the story. The task screen and lesson text stay literal and plain.
  Metaphor lives only in story moments, because many people take figurative language literally.
- No failure states, no lives, no points, no "wrong". Rewards are story, not scores.
- A streak may be shown as positive encouragement ("3 days in a row, ready for a slightly bigger
  step"), optional and hideable. It is never shown as a loss.
- Co-design: neurodivergent, intellectually disabled and blind people and their families review
  story, sound and characters before release. Treat their feedback as a release gate.
- Language: respectful and current. Use "intellectual disability" or "learning disability"
  where a term is needed. Avoid "special needs", "suffering from", "inspiring" and pity tropes.
- Run the humanizer skill on any story or UI copy the model writes. Do not rewrite copy the
  owners supply.
### 7.7 Sample narration (tone reference; owners can rewrite)
- Act 0: "Hello. I'm Wren. This house has been quiet for a long time. Nobody is in a hurry here."
- First job: "There's one small thing to do. Just the first one. Ready?"
- First lamp: "Look. A lamp just came on. That was you."
- Level up: "You've done this a few days in a row. Shall we try a little further today?"
- Kind reset: "Today feels heavy, and that's all right. Let's start closer to the door."
- Smaller steps: "That step was a big one. I cut it into smaller boards."
- Helper: "A friend is waving at the gate. Would you like to wave back?"
- Baseline: "Let's walk down the hall. I'm just curious what you know. There are no marks."
- Finale: "Look at all those windows. You made a home out of small steps."

## 8. Audio design (audio-first, not audio-only)
- Voice: warm, calm, unhurried; user picks voice, rate (0.5x to 2x) and pitch. Wren's lines may
  use a distinct recorded or high-quality synthetic voice; step instructions use the plain voice.
- If a screen reader is on, the app does NOT speak automatically; it uses semantics and live
  regions. The app voice is offered only when no screen reader is running.
- Earcons (all optional, with volume): a soft chime on Done, a lower friendly tone for Make it
  smaller, a gentle two-note for "next step ready", a quiet rain-on-glass bed for calm time.
  Never harsh, never sudden, never the only signal.
- Each room has its own sound signature (section 7.5) so blind learners can navigate by sound.
- Mixing: voice always on top; background beds off by default; independent volume per layer.
- Every sound has a visual and text equivalent; every visual signal has an audio or text equivalent.

## 9. Motion
- Gentle: 150-400ms, ease in-out. One thing moves at a time. Text never moves while being read.
- Allowed: soft parallax between art layers, Wren's idle, a lamp warming, a card checking off.
- Forbidden: flashing, strobing, shaking, sudden zooms, looping motion that cannot be paused.
- Three adaptation settings (chosen in setup, changeable anytime):
  1. Tone: Younger (playful, larger art, simpler words) or Grown (quieter copy, adult-relevant
     examples such as appointments, bills and workplaces, less cartoonish). Same world.
  2. Reading support: Standard or Easy Read (very short sentences, one idea each, pictograms).
  3. Movement: Lively, Calm (still art only) or Step (buttons instead of scrolling).
  Adults with an intellectual disability use Grown plus Easy Read, never a childish skin.
- prefers-reduced-motion forces Calm unless the user explicitly chooses otherwise.

## 10. Screens
1. **Setup (Act 0).** Spoken and visual: how I like to interact (voice, touch, keyboard, switch),
   voice and speed, sounds and haptics, text size and contrast, the three adaptation settings.
   Each choice has a Test button. Skippable parts keep defaults. Saved locally.
2. **Today (home, audio-first).** One large card: "Your next step", chosen by the scheduler,
   read aloud on open. Contents: illustration, the step in large text, a "2 min" chip, a Done
   button, "Make it smaller", "Not now". A small "Why this step?" link. Optional hideable week
   strip. If the learning module is on, a second quiet card shows the next lesson. If nothing
   is due: "Nothing to start right now. That's okay." No overdue, no red, no missed counts.
3. **Step screen.** Current step in big text and spoken, one Done button, Make it smaller, Not now,
   Help, Repeat. A progress ring ("step 3 of 7"). A tiny Wren reaction on Done.
4. **Tasks.** My tasks and the task library as cards. Add a task by voice, text or library.
   Share a task as a template (personal details stripped). The demo library has 2-3 tasks
   (make breakfast, a morning hygiene routine, tidy a room); no medication content.
5. **Job complete.** A calm celebration: lamp warms, one story line, and the streak shown
   positively if turned on. Buttons: "Another small thing" or "That's enough for now".
6. **The Helper (caregiver, in More).** Plain-language progress, the check-in schedule, who can
   see what, and the Keeper's consent controls. Shown as the Helper at the gate.
7. **Learn: the hallway.** Doors for rooms; recommended doors glow softly; the rest are dim but
   never locked-looking. One lesson per screen with a large audio button.
8. **Wren's Welcome Walk (baseline).** Short chunks of 2-3 minutes with a rest between,
   pausable and resumable, "I need a break" always visible, audio-complete items, no marks.
   Results appear only as plain words ("you already know this", "let's learn this next").
9. **Lesson.** Short micro-lessons: Listen or look, Try, Reflect. Examples first. More than one
   way to explain. If a concept is not understood, Wren switches the explanation style.
10. **Path.** The house at night: lit windows for what is learned and done, a softly glowing next
    window, resting windows being reviewed. A semantic ordered list alongside with states
    ("lit, current, resting, ahead").
11. **Story gallery (More).** Replay any story moment with transcript.
12. **Settings.** Every setup option, plus data export and delete, accessibility statement, help.

## 11. Standards and testing (target, then verify; never claim compliance without an audit)
- WCAG 2.2 AA minimum, higher where practical; W3C cognitive accessibility guidance (COGA) and
  Easy Read practice; WAI-ARIA authoring practices.
- Test with VoiceOver, TalkBack, NVDA and JAWS; keyboard-only; switch access; 200% text zoom and
  400% reflow; high-contrast mode; reduced motion. Test with real users and families.
- Touch targets 48px or larger (primary 56px). Visible focus (two-tone ring) everywhere.
- Children's privacy: assume minors use it. Minimal data, guardian consent where required,
  local-first storage, no ads or tracking, easy export and delete. Check applicable law first.

## 12. Tech notes
- React, TypeScript, Vite, Tailwind, Framer Motion. Rive or Lottie for Wren (small files).
  Web Speech API for the prototype voice. No three.js and no video generation needed.
- Semantic HTML is the source of truth; the art layer is aria-hidden.
- All tokens in one file. Every screen uses the tokens. No ad-hoc colours.
- Algorithms live in src/core and have no UI imports (see ALGORITHMS.md).

## 13. Review gate (after each UI phase)
Screenshots at 375 and 1280 px in light, dark, high-contrast, and in each Movement setting; a
contrast report for every colour pair; screen-reader, keyboard and voice-only passes; a
reduced-motion pass; an Easy Read check; and a check that the story moments appear where
section 7.6 says. List failures against this file and PRODUCT.md, fix them, then continue.
