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
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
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

/** Listen for one phrase. `result` always resolves; `stop()` ends it early. */
export function listenOnce(lang = deviceEnglish()): { result: Promise<Heard>; stop: () => void } {
  const Recognizer = recognitionClass();
  if (!Recognizer) return { result: Promise.resolve({ kind: "failed" }), stop: () => {} };

  const rec = new Recognizer();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = false;
  rec.maxAlternatives = 5; // more guesses give the matcher more chances to find a command

  let outcome: Heard = { kind: "silence" };
  let stopped = false;
  const result = new Promise<Heard>((resolve) => {
    rec.onresult = (event) => {
      const guesses = event.results[0];
      outcome = { kind: "heard", alternatives: Array.from(guesses, (g) => g.transcript) };
    };
    rec.onerror = ({ error }) => {
      if (error === "not-allowed" || error === "service-not-allowed") outcome = { kind: "blocked" };
      else if (error === "audio-capture") outcome = { kind: "noMic" };
      else if (error !== "no-speech" && error !== "aborted") outcome = { kind: "failed" };
    };
    rec.onend = () => resolve(stopped ? { kind: "stopped" } : outcome);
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
