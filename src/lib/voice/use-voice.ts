"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { parseCommand } from "./commands";
import { canListen, listenOnce, listenProblem } from "./listen";
import { canSpeak, onSpeechStart, speechIdle } from "./speak";

const never = () => () => {};

/** False on the server and on the first client render, so hydration always matches. */
export const useCanSpeak = () => useSyncExternalStore(never, canSpeak, () => false);
export const useCanListen = () => useSyncExternalStore(never, canListen, () => false);

/** Six silent turns in a row (about 40 seconds) and the microphone switches off. */
const QUIET_TURNS = 6;

type Handlers = {
  onHeard: (alternatives: string[]) => void;
  onProblem: (message: string) => void;
  /** Whether an early guess already names something this screen does. Default: a voice command. */
  understands?: (alternatives: string[]) => boolean;
};

/**
 * Hands-free listening: listen for a phrase, hand it over, wait until the app has
 * finished speaking, listen again. Recognition stops whenever the app speaks, so it
 * never hears itself. Ends on stop(), on repeated silence, or on a microphone problem.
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
    let quiet = 0;
    while (active.current) {
      await speechIdle();
      if (!active.current) break;
      const turn = listenOnce(undefined, (alts) => (latest.current.understands ?? ((a) => parseCommand(a) !== undefined))(alts));
      session.current = turn;
      const heard = await turn.result;
      session.current = undefined;
      if (!active.current) break;

      if (heard.kind === "heard") {
        quiet = 0;
        latest.current.onHeard(heard.alternatives);
      } else if (heard.kind === "stopped") {
        continue; // the app started speaking; listen again once it's done
      } else if (heard.kind !== "silence" || ++quiet >= QUIET_TURNS) {
        stop();
        latest.current.onProblem(listenProblem(heard.kind));
      }
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { listening, start, stop };
}
