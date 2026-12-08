"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FIRST_HOP } from "@/data/story";
import { due, showMoment } from "@/lib/engine/story";
import { useLessMotion, useSettings } from "@/lib/store/settings";
import { useStory } from "@/lib/store/story";
import { localDay } from "@/lib/store/today";
import { chime } from "@/lib/voice/chime";
import { useScreenVoice } from "@/lib/voice/screen-voice";
import { useCanListen } from "@/lib/voice/use-voice";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { DuskScene } from "./dusk-scene";
import { StoryMoment } from "./story-moment";
import { VoiceButton } from "./voice-button";

/**
 * Chapter 1, The First Hop (DESIGN.md 7.5): one tiny real job in two small steps, before
 * any assessment. The first lantern lights, then the app carries on as before (home picks
 * the next screen). It can be skipped; nothing locks. Voice works throughout.
 */
export function FirstHopScreen() {
  const router = useRouter();
  const [settings] = useSettings();
  const [log, updateLog] = useStory();
  const reduce = useLessMotion();
  const [done, setDone] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const canTalk = useCanListen();
  const finished = done >= FIRST_HOP.steps.length;
  const text = FIRST_HOP.steps[Math.min(done, FIRST_HOP.steps.length - 1)];
  const showing = log?.showing === "chapter-1";
  const closeMoment = () => updateLog((l) => ({ ...l, showing: undefined }));

  const line = showing
    ? "A story moment. Say skip to carry on."
    : finished
      ? "That's it. The first little job is done. Say carry on."
      : `${done === 0 ? `${FIRST_HOP.intro} ` : ""}${text} Say done when it's done, or skip.`;
  const voice = useScreenVoice({
    line,
    help: finished ? "Try saying carry on." : "Try saying done, or skip.",
    actions: [
      { say: ["done", "i did it", "next", "finished"], run: () => (showing ? closeMoment() : finished ? leave() : stepDone()) },
      { say: ["skip", "skip it", "not now", "carry on", "go on", "close"], run: () => (showing ? closeMoment() : leave()) },
    ],
  });

  // Each new step: focus it, so a screen reader reads it, and say it when read-aloud is on.
  const sayLine = voice.say;
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
    if (!showing) sayLine(line);
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  function leave() {
    updateLog((l) => ({ ...l, firstHop: true, showing: undefined }));
    router.push("/");
  }

  function stepDone() {
    if (settings.chime) chime(settings.volume);
    moved.current = true;
    setDone(done + 1);
    if (done + 1 < FIRST_HOP.steps.length) return;
    const day = localDay();
    if (log && due(log, "chapter-1", day, settings.story)) updateLog((l) => ({ ...showMoment(l, "chapter-1", day), firstHop: true }));
    else updateLog((l) => ({ ...l, firstHop: true }));
  }

  return (
    <div className="flex flex-1 flex-col">
      <DuskScene
        lit={finished ? 1 : 0}
        mood={finished ? "cheering" : "curious"}
        idle={!reduce}
        bubble={settings.story === "off" ? undefined : finished ? "Look. A lantern just came on. That was you." : FIRST_HOP.intro}
      />
      <div className="relative z-10 -mt-5 flex flex-1 flex-col rounded-t-[var(--radius-lg)] bg-card px-5 pt-6 pb-8 shadow-[0_-4px_16px_var(--shadow-ink)] sm:px-8">
        <div className="mx-auto flex w-full max-w-page flex-col gap-5">
          <p className="text-label font-bold text-ink-muted">Your first little job (sample)</p>
          {finished ? (
            <>
              <h1 ref={headingRef} tabIndex={-1} className="text-step font-bold text-balance outline-none">
                That&apos;s it. The first little job is done.
              </h1>
              <div>
                <Button variant="primary" onClick={leave}>
                  Carry on
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-label text-ink-muted">
                Step {done + 1} of {FIRST_HOP.steps.length}
              </p>
              <h1 ref={headingRef} tabIndex={-1} className="text-step font-bold text-balance outline-none">
                {text}
              </h1>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button variant="primary" onClick={stepDone}>
                  Done
                </Button>
              </div>
              <div>
                <Button variant="quiet" onClick={leave}>
                  Skip this for now
                </Button>
              </div>
            </>
          )}
          {canTalk && (
            <div className="flex justify-end">
              <VoiceButton listening={voice.listening} onClick={voice.toggle} />
            </div>
          )}
        </div>
      </div>
      <Announcer text={voice.spoken} />
      {showing && <StoryMoment id="chapter-1" onClose={closeMoment} />}
    </div>
  );
}
