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
  doneLine: string; // the quiet line when the whole task is done
  steps: Step[]; // listed so every step comes after the steps it needs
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
