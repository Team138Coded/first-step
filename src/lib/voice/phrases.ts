/** Phrases more than one screen listens for. */
export const NOT_SURE = ["not sure", "i'm not sure", "i don't know", "don't know", "skip", "pass"];
export const BREAK = ["break", "i need a break", "a break", "pause", "rest"];
export const CARRY_ON = ["carry on", "continue", "next", "ready", "i'm ready", "go on", "start"];

/** "a, b, or c", for reading choices aloud. */
export const orList = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")}, or ${words.at(-1)}`);
