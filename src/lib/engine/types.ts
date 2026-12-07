/** Four ratings from 0 to 5. Higher means harder to start. */
export type Ease = {
  vague: number; // how unclear the step is
  physical: number; // how many physical actions it needs
  novel: number; // how new it is
  sensory: number; // how demanding it is on the senses
};

/** How much each rating counts. A noise-sensitive person might weight `sensory` higher. */
export type EaseWeights = Ease;

/** A finer piece of a step. Sub-steps are done in order and have no finer pieces of their own. */
export type SubStep = {
  id: string;
  label: string; // what is spoken
  alt: string; // a simpler wording
  ease: Ease;
};

export type Step = SubStep & {
  needs: string[]; // ids of steps that must be done first
  finer?: SubStep[];
};

export type Task = {
  id: string;
  name: string;
  activity: string; // the task as an -ing phrase, for plain sentences: "making breakfast"
  doneLine: string; // the quiet line when the whole task is done
  steps: Step[]; // listed so every step comes after the steps it needs
  status?: "sample" | "reviewed"; // tests/data.test.ts requires it on real tasks; sample until a specialist reviews the steps
};

export type Format = "story" | "listen" | "picture" | "game";

export type Topic = {
  id: string;
  name: string;
  subject: string;
  needs: string[]; // prerequisite topic ids
  related: string[]; // related topic ids (links go both ways)
  difficulty: 1 | 2 | 3;
  formats: Format[];
};

/** A light check after an idea. It feels like play: there is no wrong sound or colour. */
export type Check = {
  question: string;
  options: string[]; // 2 or 3 short options
  answer: number; // index of the option that fits; never shown as right or wrong
};

/** One idea of a lesson, shown on its own stone. */
export type Idea = {
  text: string;
  simpler: string; // "Another way": the same idea said more simply
  check: Check;
};

/** A lesson is always four short ideas, one at a time. */
export type Lesson = { ideas: Idea[] };

export type Level = 1 | 2 | 3;

/** Words for one thing, written to read and written to be heard. */
export type Said = { text: string; spoken: string };

/**
 * One baseline question in the item bank. `fits` is internal only: it is never shown,
 * and nothing is ever marked right or wrong. Every item must work by sound alone
 * (`modalities` includes "audio", `sightFree` is true) and says whether a specialist
 * has reviewed it.
 */
export type Item = {
  id: string;
  status: "sample" | "reviewed";
  domain: string;
  skillId: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  type: "choose";
  prompt: Said;
  options: Said[];
  fits: number[];
  modalities: ("audio" | "text" | "visual")[];
  sightFree: boolean;
};

/* ---------- The curriculum ---------- */

/** One question in a lesson's Try part, with two other ways in for when it doesn't land. */
export type TryItem = {
  prompt: Said;
  options: Said[];
  fits: number[]; // internal only, never shown
  smaller: Said; // a smaller first step toward the answer
  example: Said; // a worked example of the same idea
};

/** A micro-lesson: Listen (or read), Try, Reflect. Reflect has no answer that fits better than another. */
export type CourseLesson = {
  id: string;
  title: string;
  skillId: string;
  status: "sample" | "reviewed";
  needs: string[]; // lessons that come before this one
  listen: Said;
  tries: TryItem[];
  reflect: { prompt: Said; options: Said[] };
};

export type Unit = { id: string; name: string; lessons: CourseLesson[] };

/** A subject, matched to a baseline domain by id. Units and lessons are in teaching order. */
export type Subject = { id: string; name: string; status: "sample" | "reviewed"; units: Unit[] };
