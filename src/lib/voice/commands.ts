/*
 * Voice commands from PRODUCT.md (start, done, next, repeat, make it smaller, not now, help,
 * pause, stop) plus "why", with the natural ways people say them.
 * Pure text matching: no network, no model. First match wins, in the order below,
 * so "not now" is never read as "now" and "make it smaller" never as "make it".
 * Exact words are tried first; only then near-misses (see `near`), so a clear phrase
 * always beats a guessed one.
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

/** Words the recogniser often writes for a short command word that sounds the same. */
const SOUNDS_LIKE: Record<string, string> = { dun: "done", don: "done", necks: "next", neck: "next", hep: "help", stahp: "stop" };

/** Same length, same first letter, one letter different: "nest" for "next", "reed" for "read". */
function oneSlip(a: string, b: string): boolean {
  if (a.length !== b.length || a[0] !== b[0]) return false;
  let diffs = 0;
  for (let i = 1; i < a.length; i++) if (a[i] !== b[i] && ++diffs > 1) return false;
  return diffs === 1;
}

/**
 * Whether a heard word is close enough to a wanted word: a known sound-alike, or one slip
 * (see `oneSlip`) when both are 4 letters or more. A heard word that is itself one of the words the
 * screen listens for (`known`) is taken as meant, so "step" never turns into "stop".
 */
function near(heard: string, wanted: string, known: ReadonlySet<string>): boolean {
  if (heard === wanted || SOUNDS_LIKE[heard] === wanted) return true;
  return !known.has(heard) && heard.length >= 4 && oneSlip(heard, wanted);
}

/** Whether the heard text holds the phrase as whole words, exactly or (with `known`) as near-misses. */
function says(text: string, phrase: string, known?: ReadonlySet<string>): boolean {
  if (` ${text} `.includes(` ${phrase} `)) return true;
  if (!known) return false;
  const heard = text.split(" ");
  const wanted = phrase.split(" ");
  for (let start = 0; start + wanted.length <= heard.length; start++) {
    if (wanted.every((w, k) => near(heard[start + k], w, known))) return true;
  }
  return false;
}

const wordsOf = (phrases: Iterable<string>) => new Set([...phrases].flatMap((p) => p.split(" ")));
const COMMAND_WORDS = wordsOf(PHRASES.flatMap(([, phrases]) => phrases));

/** The command in one heard phrase, or undefined. `nearToo: false` takes exact words only. */
export function matchCommand(heard: string, nearToo = true): VoiceCommand | undefined {
  const text = normalize(heard);
  if (!text) return undefined;
  for (const known of nearToo ? [undefined, COMMAND_WORDS] : [undefined]) {
    for (const [command, phrases] of PHRASES) {
      if (command === "done" && NEGATED_DONE.test(text)) continue;
      if (phrases.some((phrase) => says(text, phrase, known))) return command;
    }
  }
  return undefined;
}

/** The recogniser offers a few guesses, best first. Take the first one that is a command. */
export function parseCommand(alternatives: readonly string[]): VoiceCommand | undefined {
  // An exact command in any guess beats a near-miss in an earlier one.
  for (const nearToo of [false, true]) {
    for (const heard of alternatives) {
      const command = matchCommand(heard, nearToo);
      if (command) return command;
    }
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
  const known = wordsOf(actions.flatMap((a) => a.say.map(normalize)));
  // Exact words in every guess first; near-misses only if no guess names anything exactly.
  for (const fuzzy of [undefined, known]) {
    for (const heard of alternatives) {
      const text = normalize(heard);
      let best: { action: T; length: number } | undefined;
      for (const action of actions) {
        for (const phrase of action.say) {
          const p = normalize(phrase);
          if (p && says(text, p, fuzzy) && p.length > (best?.length ?? 0)) best = { action, length: p.length };
        }
      }
      if (best) return best.action;
    }
  }
  return undefined;
}

/** The ways to say an option's label: as written, and without a leading "a", "an" or "the". */
export function optionPhrases(label: string): string[] {
  const text = normalize(label);
  const bare = text.replace(/^(a|an|the) /, "");
  return bare === text ? [text] : [text, bare];
}
