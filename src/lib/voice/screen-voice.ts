"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "@/lib/store/settings";
import { findSpoken, type Spoken } from "./commands";
import { cancelSpeech, speak } from "./speak";
import { useVoiceLoop } from "./use-voice";

/** A thing the current screen can do, and the phrases that ask for it. */
export type VoiceAction = Spoken & { run: () => void };

const REPEAT = ["again", "say it again", "say that again", "repeat", "what", "pardon", "read it", "where am i"];
const STOP = ["stop", "stop listening", "be quiet", "quiet", "cancel", "that's enough"];

/**
 * Voice for screens with their own choices (setup, the baseline). The screen gives
 * its spoken line, its actions, and a short help line. "Again" repeats the line,
 * "stop" ends listening, and anything else unheard gets the help line.
 *
 * - `say` speaks a line when read-aloud is on, or while the person is talking.
 * - `tell` also puts the line in a polite live region, for changes that don't move focus.
 */
export function useScreenVoice({
  line,
  actions,
  help,
  onRepeat,
}: {
  line: string;
  actions: VoiceAction[];
  help: string;
  onRepeat?: () => void; // the person asked to hear the line again
}) {
  const [settings] = useSettings();
  const [spoken, setSpoken] = useState({ text: "", n: 0 });
  const loop = useVoiceLoop({ onHeard, onProblem: (message) => tell(message, true), understands: (alts) => findSpoken(alts, allActions()) !== undefined });

  // Leaving the screen stops the voice mid-sentence rather than talking over the next page.
  // The microphone itself carries on to the next screen (useVoiceLoop).
  useEffect(() => () => cancelSpeech(), []);

  // Clear the announcement once read, so browsing the page doesn't meet it twice.
  useEffect(() => {
    if (!spoken.text) return;
    const timer = setTimeout(() => setSpoken((s) => ({ ...s, text: "" })), 5000);
    return () => clearTimeout(timer);
  }, [spoken.n, spoken.text]);

  const aloudByDefault = settings.speak || loop.listening;
  const say = useCallback(
    (text: string, aloud = aloudByDefault) => {
      if (aloud) void speak(text, { rate: settings.rate });
    },
    [aloudByDefault, settings.rate],
  );

  function tell(text: string, aloud = aloudByDefault) {
    setSpoken((s) => ({ text, n: s.n + 1 }));
    say(text, aloud);
  }

  function stop() {
    loop.stop();
    cancelSpeech();
    tell("Stopped listening.", false);
  }

  function allActions(): VoiceAction[] {
    return [{ say: STOP, run: stop }, { say: REPEAT, run: () => (onRepeat?.(), tell(line, true)) }, ...actions];
  }

  // The help line is said once; more misses in a row only show it, so it never loops.
  const missed = useRef(false);
  function onHeard(alternatives: string[]) {
    const hit = findSpoken(alternatives, allActions());
    if (hit) {
      missed.current = false;
      return hit.run();
    }
    tell(help, !missed.current);
    missed.current = true;
  }

  function toggle() {
    if (loop.listening) return stop();
    // Say where things are first; listening starts once that line has been spoken.
    tell(line, true);
    void loop.start();
  }

  return { listening: loop.listening, toggle, say, tell, spoken: spoken.text };
}
