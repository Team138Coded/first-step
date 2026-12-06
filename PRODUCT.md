# PRODUCT.md: First Step, progressive learning for neurodivergent, ADHD and blind learners

Read with DESIGN.md (visual language: stepping stones across still water).
Where this file and DESIGN.md conflict on behaviour, this file wins. Where they
conflict on visuals, DESIGN.md wins, except the sensory rules below, which always win.

## What the product is
A guided learning app. A learner sets up how they like to interact, completes a
short "getting to know you" baseline, is recommended subjects that fit, and then
learns them step by step, moving on only when ready. It is not a quiz app, not a
content library, and not a diagnostic tool.

## Non-negotiable principles
1. Accessible by construction, not retrofitted. Every screen, lesson and
   assessment item works with screen reader, voice, keyboard and touch alone.
2. One thing per screen. One primary action. Predictable layout every time.
3. The learner controls pace. No timers, no countdowns, no speed scoring,
   no streak loss, no shaming copy. Pause and resume anywhere.
4. Never show grades, percentages or "wrong". Show where the learner is and the
   next step. Feedback is specific and kind.
5. Calm by default. Motion, sound and haptics are optional and adjustable.
6. No clinical claims. The baseline places learners in the curriculum. It does
   not diagnose or measure disability, and the copy must never imply otherwise.

## Flow (this is the main navigation spine)

### 0. Welcome and setup (required, ~2 min, spoken and visual)
Collect interaction preferences first, so everything after is usable:
- Input: touch, voice, keyboard, switch. Detect screen reader and offer to tune for it.
- Speech: voice, rate, pitch; read-aloud on or off; test button.
- Sensory: reduced motion, calm mode, sound on/off, haptics, chime volume.
- Display: text size, spacing, contrast, dyslexia-friendly font, focus mode (hides everything but the task).
- All changeable at any time from Settings. Stored locally first.

### 1. Baseline: "Getting to know you" (required before Learn unlocks)
- Why it is required is said plainly on the first screen: "This helps us start you in the right place. Nothing here is a test you can fail."
- Total ~10-15 min, split into chunks of 2-3 min with a rest step between. Pausable and resumable. "I need a break" is always visible. Progress is saved after every item.
- Adaptive: item difficulty rises or falls based on responses, so no one sits through
  items that are far too easy or too hard.
- Covers the domains listed under Subjects. Each domain gets a short item set.
- Every item type has an audio-complete version. No visual-only items. Item types
  must be reviewed so that none depends on colour, drawing or sight alone.
- Output: a learner profile per domain on four named levels, never numbers:
  Starting out, Building, Confident, Ready to move on. Plus interaction
  observations (e.g. prefers audio, needs more time).
- Can be repeated per subject later as a check-in. Never blocks existing progress.

### 2. Recommendation
- Top 3 suggested subjects with one plain sentence of reason each, e.g. "You're
  already comfortable with this, so we'll start a step further on."
- Learner chooses 1 to begin. They can add more later. Recommendations are
  suggestions, never locks.

### 3. Learn (progressive)
Hierarchy: Subject, Unit, Lesson (micro-lesson of ~5 min), Step (single action).
- Lesson shape: Listen or look, Try, Reflect. Each lesson has audio, text and,
  where it helps, a visual alternative.
- Mastery-based progression: the next lesson unlocks when the learner shows
  understanding across a few attempts, not after a time period.
- If a learner struggles, the app steps back to an easier lesson or switches
  modality (more audio, smaller steps, an example first). It never repeats the
  same failing format a third time.
- If a learner finds it easy, offer a short checkpoint to skip ahead.
- Spaced review: older skills return briefly, as one short "warm-up" at the start
  of a session, never as a wall of reviews.
- End of every session: a clear stop point and a one-line "next time".

### 4. Your path
- The stepping-stones map from DESIGN.md. Each stone is a skill. Crossed stones
  show progress. Must be fully navigable by screen reader as an ordered list
  with state ("crossed, current, ahead"), not as an image.
- Shows current unit, what is next, and what is being reviewed. No leaderboards.

### 5. Today
- At most 3 items: continue your lesson, a short warm-up, an optional extra.
  One primary button. If the learner is done for the day, say so.

### 6. Caregiver view (separate, learner consent required)
- Progress by domain in plain words, recent focus, and suggested ways to support.
- Can adjust settings the learner has allowed. Cannot see raw answers by default.
- Clear privacy statement, data export and delete.

## Subjects (the baseline recommends from these)
Each subject is a real curriculum with units and lessons, not a placeholder.
CONTENT MUST BE AUTHORED AND REVIEWED BY EDUCATORS OR SPECIALISTS.
Claude Code may build the structure, engine and a small, clearly marked seed of
sample lessons per subject. It must not invent therapeutic or clinical claims.
Proposed set (confirm with Sarah before building):
1. Everyday routines and planning: time, sequencing, starting tasks, breaking tasks down.
2. Focus and executive skills: attention strategies, working memory, organising.
3. Reading and language: comprehension, vocabulary, listening, expressing ideas.
4. Numbers and money: counting, measuring, budgeting, daily maths.
5. Communication and social skills: conversation, asking for help, boundaries.
6. Emotions and regulation: naming feelings, calming strategies, handling change.
7. Digital skills: using devices, screen readers, safe use of the internet.
Each subject: 3-5 units, 4-8 lessons per unit, with named prerequisite skills.

## Engine (keep it simple and explainable)
- Rule-based mastery model per skill: states unseen, learning, secure.
  Move up after N correct and consistent attempts, down after repeated difficulty.
- Item bank: items tagged by domain, skill, difficulty and available modalities.
- No ML in v1. Every recommendation must be explainable in one sentence.

## Data model (sketch)
learner, interactionPrefs, baselineSession, baselineItem, domainProfile,
subject, unit, lesson, step, skill, skillState, sessionLog, caregiverLink.
Store locally first (IndexedDB). Cloud sync and accounts are a later phase.

## Accessibility and sensory requirements
- WCAG 2.2 AA minimum; test with VoiceOver, TalkBack and NVDA. Not just automated tools.
- Semantic structure, logical focus order, live regions for feedback, visible
  focus, touch targets 48px or larger, full keyboard use, voice control.
- Audio descriptions of any visual content. Transcripts for any audio.
- No flashing. No autoplay with sound. Animations must be gentle and always
  have a calm-mode alternative; "live" motion from DESIGN.md is OFF in calm mode
  and when reduced motion is set.
- Chime and speech are controllable and never the only way to receive information.
- Short sentences, plain language, consistent labels, no idioms in instructions.

## Product polish (what makes it feel real)
- First-run onboarding, empty states, loading states, error states that explain and recover.
- Settings, help, "contact support", privacy and terms pages.
- Installable PWA, works offline for downloaded lessons.
- Consistent speech and chime design across the whole app.

## Build phases (stop and wait after each)
1. Plan: information architecture, data model, content schema, item types, accessibility plan.
2. Setup flow and the interaction-preferences system, with speech working end to end.
3. Baseline engine and the baseline experience; learner profile output.
4. Recommendation screen and Learn flow for ONE subject, fully working.
5. Your path map, Today, and spaced review.
6. Remaining subjects (structure plus clearly marked seed content), caregiver view.
7. Hardening: screen-reader testing, offline, performance, privacy, build and lint.

## Done when
A new learner can: finish setup by voice only, complete the baseline with a screen
reader only, receive recommendations, learn a full lesson sequence in one subject,
see progress on the path, and resume later exactly where they stopped.
