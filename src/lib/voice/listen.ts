/*
 * Listening for one short phrase with the Web Speech API. Feature-detected: where the
 * browser has no SpeechRecognition, canListen() is false and the app hides the Talk
 * button. Every action still works by touch and keyboard.
 */

/** Only the parts of SpeechRecognition we use. TypeScript's DOM types don't ship it. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};

export type Heard =
  | { kind: "heard"; alternatives: string[] }
  | { kind: "silence" } // nothing said before the browser gave up
  | { kind: "stopped" } // we stopped it, e.g. because the app started speaking
  | { kind: "blocked" } // microphone permission refused
  | { kind: "noMic" } // no microphone found
  | { kind: "failed" }; // anything else (network, service down)

function recognitionClass(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => Recognition) | undefined;
}

export function canListen(): boolean {
  return recognitionClass() !== undefined;
}

/** The device's own English (en-IN, en-GB, ...) suits the speaker's accent better; US English otherwise. */
export function deviceEnglish(languages: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages): string {
  return languages.find((l) => /^en-[A-Za-z]{2}$/.test(l)) ?? "en-US";
}

/** How long a guess must stay the same before it is acted on, without waiting for the pause. */
export const STEADY_MS = 300;

/**
 * Listen for one phrase. `result` always resolves; `stop()` ends it early.
 * The browser only calls a phrase finished after about a second of quiet. With `accept`,
 * a guess it accepts (a command the screen knows) is acted on once it has stayed the same
 * for STEADY_MS, so the app answers while the person is still near the microphone.
 */
export function listenOnce(lang = deviceEnglish(), accept?: (alternatives: string[]) => boolean): { result: Promise<Heard>; stop: () => void } {
  const Recognizer = recognitionClass();
  if (!Recognizer) return { result: Promise.resolve({ kind: "failed" }), stop: () => {} };

  const rec = new Recognizer();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = !!accept; // early guesses, so a known command needn't wait for the pause
  rec.maxAlternatives = 5; // more guesses give the matcher more chances to find a command

  let outcome: Heard = { kind: "silence" };
  let stopped = false;
  let steady: ReturnType<typeof setTimeout> | undefined;
  const result = new Promise<Heard>((resolve) => {
    rec.onresult = (event) => {
      const guesses = event.results[event.results.length - 1];
      const alternatives = Array.from(guesses, (g) => g.transcript);
      const same = outcome.kind === "heard" && outcome.alternatives[0] === alternatives[0];
      outcome = { kind: "heard", alternatives };
      if (guesses.isFinal || same) return;
      clearTimeout(steady);
      if (accept?.(alternatives)) steady = setTimeout(() => rec.abort(), STEADY_MS); // onend then hands over `outcome`
    };
    rec.onerror = ({ error }) => {
      if (error === "not-allowed" || error === "service-not-allowed") outcome = { kind: "blocked" };
      else if (error === "audio-capture") outcome = { kind: "noMic" };
      else if (error !== "no-speech" && error !== "aborted") outcome = { kind: "failed" };
    };
    rec.onend = () => {
      clearTimeout(steady);
      resolve(stopped ? { kind: "stopped" } : outcome);
    };
  });

  try {
    rec.start();
  } catch {
    return { result: Promise.resolve({ kind: "failed" }), stop: () => {} };
  }
  return {
    result,
    stop: () => {
      stopped = true;
      rec.abort();
    },
  };
}

/** What to say when listening can't go on. Says what happened and what to do. */
export function listenProblem(kind: Heard["kind"]): string {
  switch (kind) {
    case "blocked":
      return "The microphone is blocked. Allow it in the browser, then tap Talk.";
    case "noMic":
      return "No microphone was found. The buttons still work.";
    case "silence":
      return "Stopped listening. Tap Talk to start again.";
    default:
      return "Listening stopped. Tap Talk to try again.";
  }
}
