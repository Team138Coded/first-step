/*
 * "Small Wings" story moments (DESIGN.md 7). SAMPLE CONTENT until a specialist reviews it.
 * Lines marked [D] are the owners' sample narration from DESIGN.md 7.8, used as written.
 * The rest are placeholders written for the prototype. Instructions never live here:
 * every moment is skippable and the task screen stays literal.
 */
import type { WrenMood } from "@/components/wren";

export type MomentId =
  | "chapter-0"
  | "chapter-1"
  | "chapter-2"
  | "chapter-3"
  | "chapter-4"
  | "chapter-5"
  | "chapter-6"
  | "first-step"
  | "job-done"
  | "level-up"
  | "kind-reset"
  | "smaller"
  | "helper"
  | "sparrow-visit"
  | "heron-visit"
  | "magpie-visit"
  | "new-branch";

export type Moment = {
  id: MomentId;
  /** Chapters show in Light; every moment shows in On. */
  chapter: boolean;
  title: string;
  /** The one line of text under the panel. */
  line: string;
  /** What is spoken, 5-15 seconds. "Read the words" shows it. */
  narration: string;
  /** Easy Read: very short sentences, one idea each. */
  easy: string;
  mood: WrenMood;
  lit: number;
  /** Rain and wind over the scene (DESIGN.md 7: the Storm). */
  rain?: boolean;
  /** A neighbour on the hill, back from the warm side of the valley (DESIGN.md 7.2). */
  neighbour?: Neighbour;
};

export type Neighbour = "sparrow" | "heron" | "magpie";

export const STORY_STATUS = "sample" as const;

export const MOMENTS: Record<MomentId, Moment> = {
  "chapter-0": {
    id: "chapter-0",
    chapter: true,
    title: "Chapter 0: The Lowest Branch",
    line: "Hello. I'm Wren. I can't fly yet. Nobody is in a hurry here.", // [D]
    narration: "An old tree stands on a lavender hill at dusk. On the lowest branch sits Wren. Hello. I'm Wren. I can't fly yet. Nobody is in a hurry here.",
    easy: "This is Wren. Wren is a small bird. Wren can't fly yet. Nobody is in a hurry.",
    mood: "calm",
    lit: 0,
  },
  "chapter-1": {
    id: "chapter-1",
    chapter: true,
    title: "Chapter 1: The First Hop",
    line: "Look. A lantern just came on. That was you.", // [D]
    narration: "You did one small thing, and a paper lantern on the tree begins to glow. Wren tries a hop. Look. A lantern just came on. That was you.",
    easy: "You did a small thing. A lantern came on. You did that.",
    mood: "cheering",
    lit: 1,
  },
  "chapter-2": {
    id: "chapter-2",
    chapter: true,
    title: "Chapter 2: Wind Practice",
    line: "You've done this a few days in a row. Shall we try a little further today?", // [D]
    narration: "Wren hops up one branch. You've done this a few days in a row. Shall we try a little further today? You can always move back down.",
    easy: "You did this a few days. Today you can start a little further on. You can always go back.",
    mood: "cheering",
    lit: 3,
  },
  "chapter-3": {
    id: "chapter-3",
    chapter: true,
    title: "Chapter 3: The Library Branch",
    line: "Let's walk along the branch. I'm just curious what you know. There are no marks.", // [D]
    narration: "Each branch of the tree is something to learn. Wren hops onto the first one. Let's walk along the branch. I'm just curious what you know. There are no marks.",
    easy: "Each branch is something to learn. We walk along it. Wren asks a few questions. There are no marks.",
    mood: "curious",
    lit: 3,
  },
  "chapter-4": {
    id: "chapter-4",
    chapter: true,
    title: "Chapter 4: The Storm",
    line: "The wind has passed. I couldn't have done that alone.",
    narration: "Rain and wind come over the hill, and Wren holds tight to the branch. You breathe slowly with her, in and out, until the wind goes quiet. The wind has passed. I couldn't have done that alone.",
    easy: "A storm comes. Wren is scared. You breathe slowly with Wren. The storm goes away. Wren says thank you.",
    mood: "worried",
    lit: 5,
    rain: true,
  },
  "chapter-5": {
    id: "chapter-5",
    chapter: true,
    title: "Chapter 5: Letters on the Wind",
    line: "A letter came on the wind. It's from Owl.",
    narration: "Something white floats down through the leaves and lands beside Wren. A letter came on the wind. It's from Owl. It says: I saw the lanterns from far away.",
    easy: "A letter comes. It is from Owl. Owl saw the lanterns.",
    mood: "curious",
    lit: 5,
  },
  "chapter-6": {
    id: "chapter-6",
    chapter: true,
    title: "Chapter 6: First Flight",
    line: "Look at all those lanterns. I didn't fly all at once. One hop at a time. So did you.", // [D]
    narration: "Every lantern on the tree is lit. Wren spreads her wings and flies one slow loop around the tree. Look at all those lanterns. I didn't fly all at once. One hop at a time. So did you.",
    easy: "All the lanterns are lit. Wren flies around the tree. Wren did it one hop at a time. So did you.",
    mood: "cheering",
    lit: 5,
  },
  "first-step": {
    id: "first-step",
    chapter: false,
    title: "A lantern warms",
    line: "One small thing done. A lantern warms on the branch.",
    narration: "One small thing done. A lantern warms on the branch, and Wren shuffles a little closer to watch.",
    easy: "One small thing is done. A lantern is warm.",
    mood: "cheering",
    lit: 1,
  },
  "job-done": {
    id: "job-done",
    chapter: false,
    title: "A little job, done",
    line: "That whole little job is done. Wren practised her hop while you worked.",
    narration: "That whole little job is done. Wren practised her hop while you worked, and she landed it twice.",
    easy: "The little job is done. Wren practised her hop too.",
    mood: "cheering",
    lit: 3,
  },
  "level-up": {
    id: "level-up",
    chapter: false,
    title: "A little further",
    line: "You've done this a few days in a row. Shall we try a little further today?", // [D]
    narration: "You've done this a few days in a row. Shall we try a little further today?",
    easy: "You did this a few days. Today you can start a little further on.",
    mood: "cheering",
    lit: 3,
  },
  "kind-reset": {
    id: "kind-reset",
    chapter: false,
    title: "The lower branch",
    line: "Today feels heavy, and that's all right. Let's start from the lower branch.", // [D]
    narration: "Today feels heavy, and that's all right. Let's start from the lower branch.",
    easy: "Today is a heavy day. That is all right. We start lower today.",
    mood: "calm",
    lit: 1,
  },
  smaller: {
    id: "smaller",
    chapter: false,
    title: "Little hops",
    line: "That was a big jump. I'll break it into little hops.", // [D]
    narration: "That was a big jump. I'll break it into little hops.",
    easy: "That was big. Wren makes it smaller.",
    mood: "curious",
    lit: 0,
  },
  helper: {
    id: "helper",
    chapter: false,
    title: "A friend at the foot of the tree",
    line: "A friend is waving from the foot of the tree. Would you like to wave back?", // [D]
    narration: "Down at the foot of the tree, a friend looks up and waves. A friend is waving from the foot of the tree. Would you like to wave back?",
    easy: "A friend is waving. Do you want to wave back?",
    mood: "curious",
    lit: 0,
  },
  // Neighbour visits (DESIGN.md 7.5 and 7.7): after Owl's letter, one returns every 15 finished
  // steps, each leaving a small note. Not chapters, so Light leaves them out.
  "sparrow-visit": {
    id: "sparrow-visit",
    chapter: false,
    title: "A visit from Sparrow",
    line: "Sparrow came back and left a note: Some seeds for your breakfast.",
    narration: "A small bird lands on the hill with a bundle of seeds. Sparrow came back from the warm side of the valley and left a note: Some seeds for your breakfast. I saw the lanterns.",
    easy: "Sparrow comes back. Sparrow leaves seeds and a note.",
    mood: "cheering",
    lit: 5,
    neighbour: "sparrow",
  },
  "heron-visit": {
    id: "heron-visit",
    chapter: false,
    title: "A visit from Heron",
    line: "Heron came back and left a note: Slow is a good speed.",
    narration: "A tall bird walks quietly up the hill and stands by the tree on one leg for a while. Heron came back and left a note: Slow is a good speed.",
    easy: "Heron comes back. Heron leaves a note. It says slow is good.",
    mood: "calm",
    lit: 5,
    neighbour: "heron",
  },
  "magpie-visit": {
    id: "magpie-visit",
    chapter: false,
    title: "A visit from Magpie",
    line: "Magpie came back and left a note: I counted every lantern.",
    narration: "A black and white bird lands on the hill, holding a shiny coin. Magpie came back and left a note: I counted every lantern. There are a lot.",
    easy: "Magpie comes back. Magpie leaves a note. Magpie counted the lanterns.",
    mood: "cheering",
    lit: 5,
    neighbour: "magpie",
  },
  // A subject opened for the first time (owners' choice, 2026-12-10). The first branch belongs
  // to Chapter 3, so this greets the second subject and later ones.
  "new-branch": {
    id: "new-branch",
    chapter: false,
    title: "A new branch",
    line: "A new branch to walk along. Wren hops on first.",
    narration: "Wren looks along a branch you haven't walked before, then hops onto it and looks back at you. A new branch to walk along. Wren hops on first.",
    easy: "You start something new. Wren hops onto a new branch.",
    mood: "curious",
    lit: 5,
  },
};

/** The same check-in in plain words, for when the story is Light or Off. */
export const HELPER_PLAIN = {
  title: "A check-in from your helper",
  line: "Your helper planned to check in now. Would you like to say hello?",
};

/** Chapter 1's tiny real job, done before any assessment (DESIGN.md 7.5). SAMPLE CONTENT. */
export const FIRST_HOP = {
  status: "sample" as const,
  intro: "There's one small thing to do. Just the first one. Ready?", // [D]
  steps: ["Go to a window.", "Open the curtains a little."],
};
