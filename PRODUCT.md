# PRODUCT.md

## The problem

Most task and reminder apps assume the hard part is *remembering*. For many people with executive-function differences, intellectual disabilities, or blindness, the hard part is *starting*: the task feels too big or too vague, and the app is often too visual to use anyway. Most learning apps add a second problem: scores and levels that make people feel measured and behind.

## Who it's for

- People who freeze at the start of everyday tasks (cooking, hygiene, chores, medication routines)
- People who are blind or have low vision and need an app that works by sound
- People who learn best without pressure, marks, or comparison
- Caregivers and support workers who want to help without hovering

## Principles

1. Start smaller than feels necessary.
2. One thing at a time.
3. Never judge. Never measure out loud.
4. Adapt to the person, not the schedule.
5. Sound first, screen second.

## The two modules

### Today: a gentle first step

**Flow.** The person opens the app and hears: "Good morning, Sam. Your first step is: open the fridge." One large card shows the same words. They can say or tap:

- **I did it** → the next step appears (or a quiet "That's breakfast done" if finished).
- **Make it smaller** → the step is split into an easier one ("Walk to the kitchen").
- **Not now** → the app picks a different easy task, with no comment.
- **Say it again** → repeats in a different, simpler wording.

**What's underneath (rules, in plain language).**

- **Break it down.** Each task is a set of small steps, some depending on others (you open the fridge before taking out milk). Steps that aren't blocked are "ready".
- **Ease score.** Each step has four ratings from 0 to 5: how vague it is, how many physical actions it needs, how new it is, how demanding it is on the senses. Lower total means easier to start. The person can tune the weights in settings (for example, noise-sensitive users weight sensory demand higher).
- **Pick next.** From all ready steps, choose the one most likely to get started: easy to begin, from a task the person has recently managed to start. Ties go to the easiest.
- **Make it smaller.** Every step can have finer sub-steps. If a person asks for smaller, or skips the same step 2 times, the finer version replaces it. No comment, no penalty.
- **Steady steps.** After 3 steps in a row completed on the same task, its starting point moves one level up (open the fridge → wash the vegetables → cook them). If the person misses 2 days or taps "make it smaller" twice in a row, the starting point drops back one level. It never locks them out.
- **Check-ins (optional).** For people with a caregiver: pick check-in times that fit the caregiver's free windows and the person's routine, never too close together, never more than the agreed number per day. Rule-based scheduling with constraints, in `checkins.ts`.

### Learn: teaching without marks

**Flow.**

1. **Getting to know you.** The first time, the app offers a few short, playful activities across subjects ("Can you tell me which of these animals lives in water?"). It's never called a test. There is no right or wrong sound. It quietly learns which subjects feel familiar.
2. **Today's lesson.** One small lesson of 4 short ideas, one at a time, read aloud. After each idea there's a light check ("Want to try one?") that feels like play.
3. **Always gentle.** If something is hard, the app says "Let's look at it another way" and gives a simpler explanation. If it's easy, it moves a little deeper next time.
4. **Opening doors.** As a subject becomes comfortable, related subjects appear on the person's path ("Since you know animals well, want to see where they live?").
5. **Learning how you like to learn.** The app notices which format the person chooses or finishes (story, listening, pictures, little games) and offers that first.

**What's underneath (rules).**

- **Topic map.** Topics have prerequisites (Counting to 10 → Adding small numbers) and "related" links (Habitats ↔ Seasons).
- **Hidden knowing.** Each topic has an internal number from 0 to 1. After a good moment, it moves toward 1 (`m += 0.25 * (1 - m)`). After a hard moment, it drops a little (`m -= 0.15 * m`). Never shown to the learner.
- **What's next.** A topic is ready when its prerequisites are at 0.7 or above. Choose among ready topics by: the person's format preferences, closeness to what they already know, and low difficulty. 
- **Related subjects.** Starting from comfortable topics, follow "related" links up to two steps to find new areas to offer.
- **Lessons.** Lesson text for a (topic, level, format) comes from Claude when an API key exists, and is cached. Otherwise from `src/data/lessons`. Lessons must be short, concrete, kind, and use plain language (aim for a reading age of around 8).

### Caregiver view (simple)

A separate screen, protected by a simple PIN, that shows in words (not numbers) how things are going: "Sam has been starting breakfast most mornings. Brushing teeth is getting easier." It lets caregivers set check-in windows, tune the ease weights, and see which subjects are comfortable. This keeps the hidden scores honest and transparent: nothing hidden from the learner is hidden from their trusted people.

## Screens

1. **Welcome / onboarding:** name, voice speed, text size, one example step spoken aloud.
2. **Today:** the current step stone, "I did it", "Make it smaller", voice button.
3. **Learn:** one idea at a time, "Read it to me", "Another way".
4. **Your path:** the map of subjects as stepping stones (Known, Growing, Next).
5. **Caregiver:** plain-language summary and settings.
6. **Settings:** voice speed, text size, contrast, motion, format preferences.

## Demo mode

A button in settings (and `?demo=1` URL flag) that fast-forwards several simulated days: steps complete, a few get skipped and split, a streak raises the starting point, a lesson moves a subject to comfortable and a new related subject appears. Purpose: a visitor to the GitHub repo sees the adaptation in two minutes.

## Seed content

### Tasks

**Make breakfast (cereal)**
- Walk to the kitchen *(finer: Stand up · Take one step toward the door)*
- Open the fridge (needs: walk to the kitchen)
- Take out the milk (needs: open the fridge)
- Get a bowl (needs: walk to the kitchen)
- Pour cereal into the bowl (needs: get a bowl)
- Pour in the milk (needs: take out the milk, pour cereal)
- Sit down and eat
- Put the bowl in the sink

**Brush teeth**
- Go to the bathroom *(finer: Stand up · Walk to the door)*
- Pick up your toothbrush
- Put a small dab of toothpaste on it
- Brush for the length of one song
- Rinse your mouth
- Put the toothbrush back

**Get dressed** (3 to 5 steps, author's choice, same schema)

Each step needs: `id`, `label` (what is spoken), `alt` (a simpler wording), `ease` {vague, physical, novel, sensory} each 0 to 5, `needs` [ids], `finer` [step ids or inline sub-steps].

### Topics (3 subjects, 15 topics, levels 1 to 3 each)

- **Animals:** Animal names → Where animals live → What animals eat → Habitats (needs: where they live) → Food chains (needs: what they eat, habitats)
- **Numbers:** Counting to 10 → Counting to 100 → Adding small numbers (needs: counting to 10) → Telling time (needs: counting to 100) → Money basics (needs: counting to 100, adding)
- **Weather:** Sun and rain → Clouds → Seasons → Weather and clothes (needs: seasons) → The water cycle (needs: clouds)
- **Related links:** Habitats ↔ Seasons · Food chains ↔ The water cycle · Telling time ↔ Seasons

Write fallback lessons for every topic at levels 1 and 2 in the formats: story, listen, and picture-description (so screen reader users also get a "picture" format as vivid description). Level 3 can use Claude only.

## Voice and copy

Warm, plain, short. Spoken lines under 12 words where possible. See `DESIGN.md` for the full voice guide.

## Non-goals

No accounts, cloud sync, social features, notifications to the learner, gamification, or medical claims.
