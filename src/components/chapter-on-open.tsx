"use client";

import { useEffect } from "react";
import type { MomentId } from "@/data/story";
import { due, openBranch, showMoment } from "@/lib/engine/story";
import { useSettings } from "@/lib/store/settings";
import { useStory } from "@/lib/store/story";
import { localDay } from "@/lib/store/today";
import type { VoiceAction } from "@/lib/voice/screen-voice";
import { StoryMoment } from "./story-moment";

/** What the screen's voice says and hears while a story moment is open (as on the first little job). */
export const MOMENT_LINE = "A story moment. Say skip to carry on.";
const SKIP: VoiceAction["say"] = ["skip", "skip it", "not now", "carry on", "go on", "close", "next"];

/**
 * A chapter that belongs to a screen opening (Chapter 3: Learn opened for the first time).
 * It shows once ever, only if the story setting allows it, and is always skippable by
 * button, Escape or voice: the screen swaps in `line` and `actions` while it is open.
 */
export function useChapterOnOpen(id: MomentId) {
  const [log, updateLog] = useStory();
  const [settings] = useSettings();

  useEffect(() => {
    if (!log || log.showing) return;
    const day = localDay();
    if (due(log, id, day, settings.story)) updateLog((l) => (l.showing ? l : showMoment(l, id, day)));
  }, [log, id, settings.story, updateLog]);

  const showing = log?.showing === id;
  const close = () => updateLog((l) => ({ ...l, showing: undefined }));
  return {
    showing,
    actions: [{ say: SKIP, run: close }] satisfies VoiceAction[],
    moment: showing ? <StoryMoment id={id} onClose={close} /> : null,
  };
}

/**
 * A subject's lessons opening: the "new branch" moment the first time a second or later
 * subject opens (lib/engine/story.ts openBranch). Skippable the same ways as a chapter.
 */
export function useBranchMoment(subjectId: string, open: boolean) {
  const [log, updateLog] = useStory();
  const [settings] = useSettings();

  useEffect(() => {
    if (!open || !log || log.branches?.includes(subjectId)) return;
    updateLog((l) => openBranch(l, subjectId, localDay(), settings.story));
  }, [open, log, subjectId, settings.story, updateLog]);

  const showing = log?.showing === "new-branch";
  const close = () => updateLog((l) => ({ ...l, showing: undefined }));
  return {
    showing,
    actions: [{ say: SKIP, run: close }] satisfies VoiceAction[],
    moment: showing ? <StoryMoment id="new-branch" onClose={close} /> : null,
  };
}
