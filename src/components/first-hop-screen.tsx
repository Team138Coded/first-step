"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FIRST_HOP } from "@/data/story";
import { due, showMoment } from "@/lib/engine/story";
import { useLessMotion, useSettings } from "@/lib/store/settings";
import { useStory } from "@/lib/store/story";
import { localDay } from "@/lib/store/today";
import { chime } from "@/lib/voice/chime";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { DuskScene } from "./dusk-scene";
import { StoryMoment } from "./story-moment";

/**
 * Chapter 1, The First Hop (DESIGN.md 7.5): one tiny real job in two small steps, before
 * any assessment. The first lantern lights. Then Today. It can be skipped; nothing locks.
 */
export function FirstHopScreen() {
  const router = useRouter();
  const [settings] = useSettings();
  const [log, updateLog] = useStory();
  const reduce = useLessMotion();
  const [done, setDone] = useState(0);
  const [said, setSaid] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const autoSpeak = settings.speak && !settings.screenReader;
  const finished = done >= FIRST_HOP.steps.length;
  const text = FIRST_HOP.steps[Math.min(done, FIRST_HOP.steps.length - 1)];

  useEffect(() => {
    if (autoSpeak) void speak(`${FIRST_HOP.intro} ${FIRST_HOP.steps[0]}`, { rate: settings.rate });
    return () => cancelSpeech();
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function leave() {
    updateLog((l) => ({ ...l, firstHop: true, showing: undefined }));
    router.push("/today");
  }

  function stepDone() {
    if (settings.chime) chime(settings.volume);
    const n = done + 1;
    setDone(n);
    headingRef.current?.focus();
    if (n < FIRST_HOP.steps.length) {
      const line = `Next: ${FIRST_HOP.steps[n]}`;
      setSaid(line);
      if (autoSpeak) void speak(line, { rate: settings.rate });
      return;
    }
    const day = localDay();
    setSaid("That's it. The first little job is done.");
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
                  Go to Today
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
        </div>
      </div>
      <Announcer text={said} />
      {log?.showing === "chapter-1" && <StoryMoment id="chapter-1" onClose={() => updateLog((l) => ({ ...l, showing: undefined }))} />}
    </div>
  );
}
