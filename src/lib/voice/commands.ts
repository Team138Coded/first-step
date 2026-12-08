/*
 * Voice commands from PRODUCT.md (start, done, next, repeat, make it smaller, not now, help,
 * pause, stop) plus "why", with the natural ways people say them.
 * Pure text matching: no network, no model. First match wins, in the order below,
 * so "not now" is never read as "now" and "make it smaller" never as "make it".
 */

export type VoiceCommand = "stop" | "notNow" | "smaller" | "help" | "why" | "again" | "readIt" | "start" | "done";

const PHRASES: [VoiceCommand, string[]][] = [
  ["stop", ["stop", "stop listening", "pause", "be quiet", "quiet", "shh", "cancel", "that's enough"]],
  ["notNow", ["not now", "not right now", "later", "maybe later", "skip", "skip it", "something else"]],
  ["smaller", ["smaller", "make it smaller", "too hard", "too big", "that's hard", "it's hard", "easier", "i can't", "i cannot"]],
  ["help", ["help", "help me", "what can i say", "what do i say"]],
  ["why", ["why", "why this step", "why this one", "why that"]],
  ["again", ["again", "say it again", "say that again", "another way", "repeat", "simpler", "what", "pardon", "i don't understand"]],
  ["readIt", ["read it", "read it to me", "read", "what's the step", "what's my step", "where am i"]],
  ["start", ["start", "begin", "let's go", "let's start"]],
  ["done", ["done", "i did it", "did it", "i've done it", "i'm done", "all done", "finished", "next", "next step"]],
];

// "I didn't do it" and "not done yet" must never count as done.
const NEGATED_DONE = /\b(didn't|did not|haven't|have not|not done|not yet|not finished)\b/;

/** Lowercase, curly apostrophes made straight, punctuation dropped, spaces collapsed. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function says(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

/** The command in one heard phrase, or undefined. */
export function matchCommand(heard: string): VoiceCommand | undefined {
  const text = normalize(heard);
  if (!text) return undefined;
  for (const [command, phrases] of PHRASES) {
    if (command === "done" && NEGATED_DONE.test(text)) continue;
    if (phrases.some((phrase) => says(text, phrase))) return command;
  }
  return undefined;
}

/** The recogniser offers a few guesses, best first. Take the first one that is a command. */
export function parseCommand(alternatives: readonly string[]): VoiceCommand | undefined {
  for (const heard of alternatives) {
    const command = matchCommand(heard);
    if (command) return command;
  }
  return undefined;
}

/** Anything a screen can do by voice: the phrases that mean it. */
export type Spoken = { say: readonly string[] };

/**
 * The action a phrase names, for screens with their own choices (setup, the baseline).
 * The longest phrase heard wins, so "not sure" beats "sure" and "sounds off" beats "sounds".
 * Takes the first of the recogniser's guesses that names anything.
 */
export function findSpoken<T extends Spoken>(alternatives: readonly string[], actions: readonly T[]): T | undefined {
  for (const heard of alternatives) {
    const text = normalize(heard);
    let best: { action: T; length: number } | undefined;
    for (const action of actions) {
      for (const phrase of action.say) {
        const p = normalize(phrase);
        if (p && says(text, p) && p.length > (best?.length ?? 0)) best = { action, length: p.length };
      }
    }
    if (best) return best.action;
  }
  return undefined;
}

/** The ways to say an option's label: as written, and without a leading "a", "an" or "the". */
export function optionPhrases(label: string): string[] {
  const text = normalize(label);
  const bare = text.replace(/^(a|an|the) /, "");
  return bare === text ? [text] : [text, bare];
}
