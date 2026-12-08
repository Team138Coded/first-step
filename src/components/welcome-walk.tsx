"use client";

import { useEffect, useRef } from "react";
import { pathOf } from "@/lib/engine/course";
import type { Subject } from "@/lib/engine/types";
import { KNOWN, walkKnown, walkResults, walkView, type WalkState, type WalkView } from "@/lib/engine/walk";
import { useSettings } from "@/lib/store/settings";
import { useWalk } from "@/lib/store/walks";
import { optionPhrases } from "@/lib/voice/commands";
import { BREAK, CARRY_ON, NOT_SURE, orList } from "@/lib/voice/phrases";
import { useScreenVoice, type VoiceAction } from "@/lib/voice/screen-voice";
import { useCanListen } from "@/lib/voice/use-voice";
import { CONFIG } from "@/core/config.ts";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { DuskScene } from "./dusk-scene";
import { Eyebrow, FocusHeading } from "./scene-card";
import { VoiceButton } from "./voice-button";

const WREN = "Let's walk along the branch. I'm just curious what you know. There are no marks."; // [D] DESIGN.md 7.8
const SAMPLE_NOTE = "Sample questions. They haven't been checked by a teacher yet.";

/** The walk's result in the order it will be taught: the path first, then what is already known. */
function results(walk: WalkState, subject: Subject) {
  const words = new Map(walkResults(walk, subject).map((r) => [r.lessonId, r]));
  const path = pathOf(subject, walkKnown(walk));
  const known = walkResults(walk, subject).filter((r) => r.words === KNOWN);
  return { list: [...path.map((l) => words.get(l.id)!), ...known], first: path[0] };
}

/** A rest the walk asked for, or a break the learner took. */
const tookBreak = (walk: WalkState) => walk.sinceRest < CONFIG.learning.chunk;

function lineFor(view: WalkView, walk: WalkState, subject: Subject, story: boolean): string {
  switch (view.kind) {
    case "intro":
      return `${story ? `${WREN} ` : ""}Wren's Welcome Walk. A few short questions to find what you already know in ${subject.name}, so lessons start in the right place. Nothing here is marked. Say start when you're ready, or say skip to start at the beginning.`;
    case "ask":
      return `${view.question.prompt.spoken} You can say ${orList(view.question.options.map((o) => o.spoken))}. Or say not sure, or I need a break.`;
    case "rest":
      return tookBreak(walk)
        ? "Take your time. Your place is saved. Say carry on when you're ready."
        : "Time for a rest. Say carry on when you're ready.";
    case "done": {
      const { list, first } = results(walk, subject);
      const found = list.map((r) => `${r.title}: ${r.words}`).join(" ");
      return `That's the end of the walk. Here's what Wren found. ${found} ${first ? `Say start learning to begin with ${first.title}.` : "Say start learning to carry on."}`;
    }
  }
}

/**
 * Wren's Welcome Walk (DESIGN.md 10, screen 8): the no-marks baseline for one course.
 * Which question comes next is the engine's choice (lib/engine/walk.ts). "I need a break" is
 * always on screen with a question. The result is plain words and the path that follows from
 * them; `onPlaced` hands the known lessons to the course.
 */
export function WelcomeWalk({ subject, onPlaced }: { subject: Subject; onPlaced: (known: string[]) => void }) {
  const [settings] = useSettings();
  const [walk, act] = useWalk(subject.id);
  const canTalk = useCanListen();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const story = settings.story === "on";

  const view = walk ? walkView(walk, subject) : undefined;
  const viewKey = view && walk ? `${view.kind}/${walk.asked}` : "";

  function run(action: Parameters<typeof act>[0]) {
    moved.current = true;
    act(action);
  }
  const answer = (choice: number | "notSure") => walk && run({ type: "answer", choice, item: walk.asked });
  const skip = () => (run({ type: "skip" }), onPlaced([]));
  const place = () => walk && onPlaced(walkKnown(walk));

  let actions: VoiceAction[] = [];
  if (view?.kind === "intro")
    actions = [
      { say: ["start", "begin", "ready", "i'm ready", "start the walk"], run: () => run({ type: "start" }) },
      { say: ["skip", "skip it", "start at the beginning"], run: skip },
    ];
  if (view?.kind === "ask")
    actions = [
      ...view.question.options.map((o, i) => ({ say: optionPhrases(o.spoken), run: () => answer(i) })),
      { say: NOT_SURE, run: () => answer("notSure") },
      { say: BREAK, run: () => run({ type: "rest" }) },
    ];
  if (view?.kind === "rest") actions = [{ say: CARRY_ON, run: () => run({ type: "carryOn" }) }];
  if (view?.kind === "done") actions = [{ say: ["start learning", "start", "begin", ...CARRY_ON], run: place }];

  const line = view && walk ? lineFor(view, walk, subject, story) : "";
  const voice = useScreenVoice({ line, actions, help: "Say again to hear it once more." });

  // Each new screen: focus its heading so a screen reader reads it, and say it aloud when read-aloud is on.
  const say = voice.say;
  useEffect(() => {
    if (!viewKey) return;
    if (moved.current) heading.current?.focus();
    say(line);
    // The line belongs to the view; speak once per new view, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, say]);

  if (!walk || !view) return null;

  const talk = canTalk && <VoiceButton listening={voice.listening} onClick={voice.toggle} />;
  const again = (
    <Button variant="quiet" onClick={() => voice.tell(line, true)}>
      Say it again
    </Button>
  );

  return (
    <div className="flex flex-1 flex-col">
      <DuskScene mood="curious" bubble={story && view.kind === "intro" ? WREN : undefined} />
      <div className="relative z-10 -mt-5 flex-1 rounded-t-[var(--radius-lg)] bg-card px-5 pt-6 pb-10 text-ink shadow-[0_-4px_16px_var(--shadow-ink)] sm:px-8">
        <div className="mx-auto w-full max-w-prose">
          {view.kind === "intro" && (
            <>
              <Eyebrow>{subject.name}</Eyebrow>
              <FocusHeading refTo={heading}>Wren&apos;s Welcome Walk</FocusHeading>
              <p className="mt-4">
                A few short questions to find what you already know in {subject.name}, so lessons start in the right place. Nothing here is
                marked.
              </p>
              <p className="mt-4">Questions come a few at a time, with a rest in between. Take a break whenever you like. Your place is saved after every answer.</p>
              <p className="mt-4 text-small text-ink-soft">{SAMPLE_NOTE}</p>
              <Actions talk={talk}>
                <Button variant="primary" onClick={() => run({ type: "start" })}>
                  Start the walk
                </Button>
                <Button variant="quiet" onClick={skip}>
                  Skip it and start at the beginning
                </Button>
              </Actions>
            </>
          )}

          {view.kind === "ask" && (
            <>
              <Eyebrow>Sample question</Eyebrow>
              <FocusHeading refTo={heading}>{view.question.prompt.text}</FocusHeading>
              <div role="group" aria-label="Answers" className="mt-8 grid gap-3 sm:max-w-md">
                {view.question.options.map((o, i) => (
                  <Button key={o.text} onClick={() => answer(i)} className="justify-start text-left">
                    {o.text}
                  </Button>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
                <Button variant="quiet" onClick={() => answer("notSure")}>
                  I&apos;m not sure
                </Button>
                {again}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-6 border-t-2 border-ink/20 pt-6">
                <Button onClick={() => run({ type: "rest" })}>I need a break</Button>
                {talk}
              </div>
            </>
          )}

          {view.kind === "rest" && (
            <>
              <FocusHeading refTo={heading}>{tookBreak(walk) ? "Take your time" : "Time for a rest"}</FocusHeading>
              <p className="mt-4">
                {tookBreak(walk)
                  ? "Your place is saved. Come back whenever you're ready, even another day."
                  : "That's a few questions done. Rest as long as you like."}
              </p>
              <Actions talk={talk}>
                <Button variant="primary" onClick={() => run({ type: "carryOn" })}>
                  Carry on
                </Button>
              </Actions>
            </>
          )}

          {view.kind === "done" && <Results walk={walk} subject={subject} headingRef={heading} onPlace={place} talk={talk} again={again} />}
        </div>
      </div>
      <Announcer text={voice.spoken} />
    </div>
  );
}

function Results({
  walk,
  subject,
  headingRef,
  onPlace,
  talk,
  again,
}: {
  walk: WalkState;
  subject: Subject;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onPlace: () => void;
  talk: React.ReactNode;
  again: React.ReactNode;
}) {
  const { list, first } = results(walk, subject);
  return (
    <>
      <FocusHeading refTo={headingRef}>That&apos;s the end of the walk</FocusHeading>
      <p className="mt-4">Here&apos;s what Wren found, in the order you&apos;ll learn it.</p>
      <ol aria-label="What Wren found" className="mt-6 grid gap-3">
        {list.map((r) => (
          <li key={r.lessonId} className="rounded-[var(--radius-card)] border-2 border-ink/20 px-4 py-3">
            <span className="font-bold">{r.title}</span>
            <span className="block">{r.words}</span>
          </li>
        ))}
      </ol>
      <Actions talk={talk}>
        <Button variant="primary" onClick={onPlace}>
          {first ? `Start learning: ${first.title}` : "Carry on"}
        </Button>
        {again}
      </Actions>
    </>
  );
}

function Actions({ talk, children }: { talk: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
      {children}
      {talk}
    </div>
  );
}
