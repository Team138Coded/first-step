/*
 * "Small Wings" story moments (DESIGN.md 7). SAMPLE CONTENT until a specialist reviews it.
 * Lines marked [D] are the owners' sample narration from DESIGN.md 7.8, used as written.
 * The rest are placeholders written for the prototype. Instructions never live here:
 * every moment is skippable and the task screen stays literal.
 */
import type { WrenMood } from "@/components/wren";

export type MomentId = "chapter-0" | "chapter-1" | "chapter-2" | "first-step" | "job-done" | "level-up" | "kind-reset" | "smaller" | "helper";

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
};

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
