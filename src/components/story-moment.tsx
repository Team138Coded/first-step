"use client";

import { useEffect, useRef, useState } from "react";
import { MOMENTS, type MomentId } from "@/data/story";
import { useSettings } from "@/lib/store/settings";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { Button } from "./button";
import { DuskScene } from "./dusk-scene";

/**
 * One story moment (DESIGN.md 7.7, screen 11): a panel, a line of text, and short narration.
 * Skip, Play again and Read the words are always there. It speaks by itself only when the
 * app voice is on and no screen reader is in use. Placeholder art: the dusk scene.
 */
export function StoryMoment({
  id,
  onClose,
  choices,
  plain,
}: {
  id: MomentId;
  onClose: () => void;
  /** Answers that replace Skip (the helper check-in). The first is the main one. Each also closes. */
  choices?: { label: string; onChoose: () => void }[];
  /** Plain words instead of the story (story Light or Off): no narration, no sample label. */
  plain?: { title: string; line: string };
}) {
  const m = MOMENTS[id];
  const [settings] = useSettings();
  const [words, setWords] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const easy = settings.reading === "easy";
  const narration = plain ? plain.line : easy ? m.easy : m.narration;
  const playAgain = () => void speak(narration, { rate: settings.rate });

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    if (settings.speak && !settings.screenReader) void speak(narration, { rate: settings.rate });
    return () => cancelSpeech();
    // Speak once when the moment opens, not again when settings change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function close() {
    cancelSpeech();
    ref.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={`moment-${id}`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="m-auto w-[min(100%-2rem,560px)] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[var(--radius-lg)] bg-card p-0 text-ink shadow-[0_8px_32px_var(--shadow-ink)] sheet-edge backdrop:bg-[rgb(27_21_48/0.55)]"
    >
      <DuskScene lit={m.lit} mood={m.mood} idle={settings.motion !== "less"} helper={id === "helper"} rain={m.rain} neighbour={m.neighbour} />
      <div className="flex flex-col gap-4 px-5 pt-4 pb-5 sm:px-7">
        {!plain && <p className="w-fit rounded-[var(--radius-pill)] border-2 border-ink px-3 text-label font-bold">Sample story</p>}
        <h2 id={`moment-${id}`} className="text-heading font-bold">
          {plain ? plain.title : m.title}
        </h2>
        <p className="text-body">{plain ? plain.line : easy ? m.easy : m.line}</p>
        {words && (
          <p className="rounded-[var(--radius-card)] bg-lavender px-4 py-3 text-body" aria-live="polite">
            {narration}
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {choices ? (
            choices.map((c, i) => (
              <Button
                key={c.label}
                variant={i === 0 ? "primary" : "secondary"}
                autoFocus={i === 0}
                onClick={() => {
                  cancelSpeech();
                  ref.current?.close();
                  c.onChoose();
                }}
              >
                {c.label}
              </Button>
            ))
          ) : (
            <Button variant="primary" autoFocus onClick={close}>
              Skip
            </Button>
          )}
          {!plain && <Button onClick={playAgain}>Play again</Button>}
          {!plain && (
            <Button aria-expanded={words} onClick={() => setWords((w) => !w)}>
              {words ? "Hide the words" : "Read the words"}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
