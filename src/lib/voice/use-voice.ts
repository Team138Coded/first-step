"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { parseCommand } from "./commands";
import { canListen, listenOnce, listenProblem } from "./listen";
import { canSpeak, onSpeechStart, speechIdle } from "./speak";

const never = () => () => {};

/** False on the server and on the first client render, so hydration always matches. */
export const useCanSpeak = () => useSyncExternalStore(never, canSpeak, () => false);
export const useCanListen = () => useSyncExternalStore(never, canListen, () => false);

/** After an answer, the screen gets this long to start its reply before the microphone opens again. */
const REPLY_GAP_MS = 250;

/** The microphone was on when the screen changed: the next screen keeps listening, with no new tap. */
let resumeListening = false;

type Handlers = {
  onHeard: (alternatives: string[]) => void;
  onProblem: (message: string) => void;
  /** Whether an early guess already names something this screen does. Default: a voice command. */
  understands?: (alternatives: string[]) => boolean;
};

/**
 * Hands-free listening: listen for a phrase, hand it over, wait until the app has
 * finished speaking, listen again. Recognition stops whenever the app speaks, so it
 * never hears itself. Silence never switches it off: it stays on, across screens, until
 * stop() or a microphone problem.
 */
export function useVoiceLoop(handlers: Handlers) {
  const [listening, setListening] = useState(false);
  const active = useRef(false);
  const session = useRef<{ stop: () => void } | undefined>(undefined);
  const latest = useRef(handlers);

  // The loop outlives renders; always call the newest handlers.
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => onSpeechStart(() => session.current?.stop()), []);

  const stop = useCallback(() => {
    active.current = false;
    session.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(async () => {
    if (active.current) return;
    active.current = true;
    setListening(true);
    while (active.current) {
      await speechIdle();
      if (!active.current) break;
      const turn = listenOnce(undefined, (alts) => (latest.current.understands ?? ((a) => parseCommand(a) !== undefined))(alts));
      session.current = turn;
      const heard = await turn.result;
      session.current = undefined;
      if (!active.current) break;

      if (heard.kind === "heard") {
        latest.current.onHeard(heard.alternatives);
        // Opening the microphone can cut off speech that is just starting (on phones especially),
        // so let the reply or the next question begin first; speechIdle then waits for its end.
        await new Promise((ok) => setTimeout(ok, REPLY_GAP_MS));
      } else if (heard.kind === "stopped" || heard.kind === "silence") {
        continue; // the app spoke, or nobody did; listen again
      } else {
        stop();
        latest.current.onProblem(listenProblem(heard.kind));
      }
    }
  }, [stop]);

  const everListened = useRef(false);
  useEffect(() => {
    if (listening) everListened.current = true;
  }, [listening]);

  // Leaving the screen with the microphone on hands it to the next screen.
  // `took` covers a remount before listening began (React's dev double-mount).
  useEffect(() => {
    let took = false;
    if (resumeListening) {
      resumeListening = false;
      took = true;
      void start();
    }
    return () => {
      resumeListening = active.current || (took && !everListened.current);
      stop();
    };
  }, [start, stop]);

  return { listening, start, stop };
}
