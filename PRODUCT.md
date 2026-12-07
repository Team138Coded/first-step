# PRODUCT.md: First Step, an audio-first task-initiation assistant

Source of truth, in order: ALGORITHMS.md (it contains the full project brief from the
proposal, so no PDF is needed), then this file, then DESIGN.md (look, story, theme).
If two files disagree, the earlier one wins.

## Context
A university Design & Analysis of Algorithms (CSC 301) group project with a semester
demo. Priorities, in order:
1. The algorithms are correct, deterministic, explainable and analysable (complexity, tests).
2. A working prototype of the full pipeline across 2-3 everyday tasks.
3. An audio-first experience that works for blind users and people who freeze at starting.
4. Polish, theme and story (DESIGN.md).
5. The learning add-on module, built only after the core pipeline works.

## The problem
Task paralysis is the gap between wanting to do something and starting it. It is common
with executive-function differences (ADHD, intellectual disabilities, some autism profiles)
and shows up in cooking, hygiene routines, medication schedules, chores and basic job
tasks. For blind users a second barrier stacks on top: most task apps are visual-first.
Existing reminder apps assume the hard part is remembering. For these users the hard part
is starting. A flat list ("make breakfast") gives no way in, and the size and ambiguity of
the task is often what causes the freeze.

## What First Step does
It breaks every task into its lowest-friction first move, walks the user through it one
step at a time, and re-sequences the day based on what the user is actually able to start
right now, not on a fixed importance or deadline. It reasons about task structure and user
state together. Nobody is handed a whole task at once.

## Users
Blind users; people with ADHD, intellectual or learning disabilities and some autism
profiles; their caregivers and support workers. Adults and children. Use respectful,
current language (never "mentally challenged" or "special needs"; avoid pity framing).

## Core pipeline (details and parameters in ALGORITHMS.md)
1. Task decomposition DAG: each task type is a dependency graph of micro-steps, built once
   per task type, reused and adapted per user.
2. Friction (activation-energy) scoring: each micro-step is scored (ambiguity, number of
   physical steps, novelty, sensory demand). The lowest-friction available step is surfaced first.
3. Momentum-optimised scheduler: picks the next step or task that maximises the user's
   likelihood of starting, from recent completion patterns. Deterministic, rule-based, no ML.
4. Decay-based re-decomposition: steps the user repeatedly fails to start are automatically
   broken into smaller, easier first steps.
5. Streak-based MVT (minimum viable task) escalation: the entry point for a task gets
   gradually harder with consistent success, and resets to a smaller, easier first step when
   the streak breaks. The user is never punished or locked out.
6. Caregiver check-in scheduler (optional): a lightweight CSP that places check-ins around
   caregiver availability and the user's routine without over-notifying either side.

## Motivation, not pressure, and not punishment
- The app encourages: immediate, small, calm feedback after each step, and positive
  recognition of progress (including a visible streak if the learner wants it).
- It never punishes: a broken streak is never shown as a loss or a failure. The app says
  something like "Let's start with something smaller today" and lowers the entry point.
- Nothing locks. The easiest first step is always available. Reminders are set by the user.
- Feedback style (chime, haptic, story beat, none) is the user's choice and can be turned off.
- Do not put neuroscience claims in the UI or copy (for example about dopamine or
  serotonin). Describe what the app does, not what it does to the brain.

## Audio-first (not audio-only)
- Voice is the default way to interact. Prompts are read aloud and steps are walked through
  one at a time. No dense visual lists are required. A visual/text interface exists as a
  fallback and for the semester demo, and is never the only way to do anything.
- Voice commands (minimum): start, done, next, repeat, make it smaller, not now, help,
  pause, stop. Large touch buttons and keyboard shortcuts mirror every voice command.
- Speech output via the Web Speech API in the prototype (speech recognition where the browser
  supports it, with a clear button fallback when it does not).
- If a screen reader is running, the app must NOT auto-speak with its own voice. It relies
  on semantics and aria-live. Offer the app voice only when no screen reader is on.
- Every sound or voice signal has a text and visual equivalent, and vice versa.
- Future extension (document, do not build): multi-language voice support.

## Task mode (the main experience)
- Create or pick a task: voice, text, or from the task library. Seed library for the demo: 2-3
  representative everyday tasks (for example make breakfast, a morning hygiene routine, tidy a
  room). Do not include medical or medication instructions in the demo library.
- Today (home) shows exactly one thing by default: "Your next step", chosen by the scheduler.
  A second line may show the next lesson if the learning module is enabled.
- A step screen: the step in plain words, spoken aloud, one Done action, "Make it smaller",
  "Not now", "Help", "Repeat". Optional progress ("step 3 of 7").
- "Make it smaller" and repeated failed starts feed the decay-based re-decomposition.
- Completing a task (or its MVT) feeds the streak escalation.
- Explainability: a "why this step?" answer in one sentence ("It is the easiest thing to start
  right now.") available by voice and on screen.
- Caregiver view (optional, learner consent): plain-language progress and check-in schedule.
  Learners can decline, edit or reorder tasks a caregiver suggests.
- Task-library sharing: save a user's decomposition as a reusable template others can adapt.
  Strip all personal data before export.
- The story (DESIGN.md) is a required part of the product, not an optional skin. Every
  mode has story moments that are short, skippable and audio-friendly. The functional
  screens stay plain and literal; the story never hides instructions.

## Learning add-on module (build after the core pipeline works)
Applies the same decomposition and adaptation ideas to school learning, for example basic
English and maths, and to uploaded course content or workshop notes.
1. Baseline assessment, no marks. It is not scored, graded or pass/fail. It finds which
   concepts the user already knows in each course so the system can adapt. Results are shown
   only in plain words ("you already know this", "let's learn this next"), never as numbers.
   It is short, chunked, pausable and fully usable by audio. Item types must have audio versions.
2. Concept graph: each course is a dependency graph of concepts (prerequisites). For the
   prototype, curate a small seed graph for basic English and one for basic maths, reviewed
   by a teacher. Uploaded notes to graph conversion is a stretch goal, labelled as such.
3. Adaptive diagnostic quizzing: choose questions that resolve the most unknown concepts;
   infer from answers along the graph (see ALGORITHMS.md). The output is a knowledge state.
4. Personalised path: teach the concepts the user is ready for, in topological order. As skills
   become secure the course opens deeper and more specific concepts. The level rises
   progressively with mastery, never by time passing.
5. Teach in a way the user understands: short audio and text micro-lessons, plain language,
   examples first, more than one explanation per concept. If a concept is not understood the
   system steps back or switches explanation style (the same decay and re-decomposition idea
   applied to lessons).
6. Content must be authored or reviewed by educators. Claude Code builds the structure,
   engine and clearly marked seed content only. No invented clinical or educational claims.

## Principles for every screen
1. Accessible by construction. Everything works with screen reader, voice, keyboard and touch.
2. One thing per screen, one primary action, predictable layout.
3. The user controls pace. No imposed countdowns. Optional learner-started visual timers
   are allowed.
4. No marks, grades or "wrong". Feedback is specific and kind.
5. Calm by default; motion, sound and haptics are optional and adjustable.
6. No clinical or diagnostic claims, anywhere.
7. Deterministic and explainable logic. No machine learning in the core.

## Setup (first run, about 2 minutes, spoken and visual)
Input (voice, touch, keyboard, switch; detect screen reader), speech voice and rate,
sensory options (reduced motion, calm mode, sound, haptics, chime volume), display (text
size, contrast, spacing, optional dyslexia-friendly font), and the three adaptation settings
in DESIGN.md (tone Younger/Grown, reading support Standard/Easy Read, movement
Lively/Calm/Step). All changeable later. Stored locally first.

## Data model (sketch)
user, interactionPrefs, taskType, task, microStep (DAG node and edges, granularity level,
friction features), userStepStats (attempts, decayed failure score, outcomes, time of day),
mvtState (per user per task type: level, streak), checkInRequest, caregiverAvailability,
checkInSchedule. Learning: course, concept (DAG), conceptState, baselineSession,
learningPath, lessonAttempt. Store locally first (IndexedDB). Accounts and sync later.

## Accessibility and safety requirements
- WCAG 2.2 AA minimum; test with VoiceOver, TalkBack, NVDA and JAWS, not only automated tools.
- Follow W3C cognitive accessibility guidance (COGA) and Easy Read practice. 200% text size,
  400% reflow. Palette and contrast rules are in DESIGN.md.
- Semantic structure, logical focus order, live regions for feedback, visible focus, touch
  targets 48px or larger, full keyboard use, voice control. No flashing. No autoplay with sound.
- Test with real disabled users and families before real-world use. Do not claim compliance
  without an audit. Publish an accessibility statement.
- Safety: the prototype gives no medical, medication or safety-critical instructions. Real
  medication or hazardous tasks (stove, knives) need caregiver-approved content and are out
  of scope for the demo.
- Assume children may use it: minimal data, guardian consent where required, local-first,
  no ads or tracking, export and delete. Check applicable law before real-world release.

## Build phases (stop and wait after each)
1. Plan and audit existing code: KEEP, REWORK or DELETE per part, against this file and ALGORITHMS.md.
2. Algorithms as a pure TypeScript library with tests and a CLI demo, no UI: DAG,
   friction scoring, scheduler, decay re-decomposition, MVT streak. Complexity notes.
3. Audio-first task UI on top of the library, with setup and the "why this step?" answer.
4. Caregiver check-in CSP scheduler and caregiver view.
5. Learning module: concept graph, no-marks baseline, adaptive path, one course end to end.
6. Theme and story pass (DESIGN.md), task-library sharing, hardening and real-user testing.

## Done when
A user can, by voice alone: finish setup, start a task, hear one step at a time, say "make it
smaller", watch repeated struggles produce smaller steps, build a streak that raises the entry
point, and see it fall back kindly when the streak breaks. A caregiver check-in schedule is
generated without over-notifying. Then a learner can take the no-marks baseline in basic
maths or English and receive a personalised, progressively harder path. All algorithms have
tests, documented complexity, and run on at least 2-3 demo tasks.
