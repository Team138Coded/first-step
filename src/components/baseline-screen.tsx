"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SceneLayer } from "@/experience/scene-layer";
import { Story } from "@/experience/story";
import { useExperience } from "@/experience/use-experience";
import { baselineBank } from "@/data";
import { baselineReturn, baselineView, type AnsweredBy, type BaselineView } from "@/lib/engine/baseline";
import { replaceBaseline, useBaseline } from "@/lib/store/baseline";
import { useSettings } from "@/lib/store/settings";
import { buzz, chime } from "@/lib/voice/chime";
import { optionPhrases } from "@/lib/voice/commands";
import { useScreenVoice, type VoiceAction } from "@/lib/voice/screen-voice";
import { useCanListen } from "@/lib/voice/use-voice";
import { Announcer } from "./announcer";
import { Button } from "./button";
import { VoiceButton } from "./voice-button";

const NOT_SURE = ["not sure", "i'm not sure", "i don't know", "don't know", "skip", "pass"];
const BREAK = ["break", "i need a break", "a break", "pause", "rest"];
const CARRY_ON = ["carry on", "continue", "next", "ready", "i'm ready", "go on", "start"];

const orList = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")}, or ${words.at(-1)}`);

function lineFor(view: BaselineView): string {
  switch (view.kind) {
    case "intro":
      return "Getting to know you. This helps us start you in the right place. Nothing here is a test you can fail. Say start when you're ready.";
    case "item":
      return `${view.item.prompt.spoken} You can say ${orList(view.item.options.map((o) => o.spoken))}. Or say not sure, or I need a break.`;
    case "rest":
      return "Time for a rest. Say carry on when you're ready.";
    case "break":
      return "Take your time. Your place is saved. Say carry on when you're ready.";
    case "done":
      return "That's all the questions for now. Thank you. Say today to go to Today.";
  }
}

/**
 * The baseline: the hallway intro (a story screen), then calm questions, one at a time,
 * over a still, blurred hallway. Which question comes next is the engine's choice
 * (lib/engine/baseline.ts). "I need a break" is always on screen with a question, and
 * the place is saved after every answer. Nothing is ever marked right or wrong, and the
 * profile it builds is not shown here. The questions are SAMPLES, and say so.
 */
export function BaselineScreen() {
  const [state, act] = useBaseline();
  const [settings] = useSettings();
  const { experience } = useExperience();
  const canTalk = useCanListen();
  const router = useRouter();
  const [beat, setBeat] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const view = state ? baselineView(state, baselineBank) : undefined;
  const item = view?.kind === "item" ? view.item : undefined;
  const viewKey = view ? `${view.kind}/${item?.id ?? ""}` : "";
  // Whether this question was asked for again, kept with the answer as an interaction observation.
  const heardAgain = useRef(false);

  // Coming back to an unfinished baseline opens on "your place is saved", once per visit.
  const returned = useRef(false);
  useEffect(() => {
    if (!state || returned.current) return;
    returned.current = true;
    const back = baselineReturn(state, baselineBank);
    if (back !== state) replaceBaseline(back);
  }, [state]);

  function run(action: Parameters<typeof act>[0]) {
    moved.current = true;
    const next = act(action);
    if (baselineView(next, baselineBank).kind === "rest") {
      if (settings.chime) chime(settings.volume);
      if (settings.haptics) buzz();
    }
  }

  const answer = (choice: number | "notSure", by: AnsweredBy) =>
    item && run({ type: "answer", itemId: item.id, choice, by, heardAgain: heardAgain.current });

  const actions: VoiceAction[] =
    view?.kind === "intro"
      ? [
          { say: ["start", "begin", "ready", "i'm ready"], run: () => run({ type: "start" }) },
          ...(experience === "step"
            ? [
                { say: ["next"], run: () => setBeat((b) => Math.min(b + 1, 1)) },
                { say: ["back", "go back"], run: () => setBeat((b) => Math.max(b - 1, 0)) },
              ]
            : []),
        ]
      : view?.kind === "item" && item
        ? [
            ...item.options.map((o, i) => ({ say: optionPhrases(o.spoken), run: () => answer(i, "voice") })),
            { say: NOT_SURE, run: () => answer("notSure", "voice") },
            { say: BREAK, run: () => run({ type: "takeBreak" }) },
          ]
        : view?.kind === "rest" || view?.kind === "break"
          ? [{ say: CARRY_ON, run: () => run({ type: "carryOn" }) }]
          : view?.kind === "done"
            ? [{ say: ["today", "go to today", ...CARRY_ON], run: () => router.push("/today") }]
            : [];

  const line = view ? lineFor(view) : "";
  const voice = useScreenVoice({
    line,
    actions,
    help: "Say again to hear it once more.",
    onRepeat: () => (heardAgain.current = true),
  });
  const sayAgain = () => {
    heardAgain.current = true;
    voice.tell(line, true);
  };

  useEffect(() => {
    heardAgain.current = false; // a new question starts unheard
  }, [viewKey]);

  // Each new screen: focus its heading so a screen reader reads it, and say it aloud when read-aloud is on.
  const say = voice.say;
  useEffect(() => {
    if (!viewKey || viewKey.startsWith("intro")) return;
    if (moved.current) headingRef.current?.focus();
    say(line);
    // The line belongs to the view; speak once per new view, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, say]);

  if (!state || !view) return null;

  const talk = canTalk && <VoiceButton listening={voice.listening} onClick={voice.toggle} />;

  if (view.kind === "intro") {
    return (
      <>
        <Story
          beat={beat}
          onBeat={setBeat}
          beats={[
            {
              id: "why",
              scene: "hallway",
              heading: "Getting to know you",
              children: <p>This helps us start you in the right place. Nothing here is a test you can fail.</p>,
            },
            {
              id: "how",
              scene: "hallway",
              heading: "How it works",
              children: (
                <>
                  <p>A few short questions at a time, with a rest in between. Take a break whenever you like. Your place is saved after every answer.</p>
                  <p className="mt-4 text-small text-ink-soft">These are sample questions for now. The real ones will be written and checked by specialists.</p>
                  <div className="mt-8 flex flex-wrap items-center gap-6">
                    <Button variant="primary" onClick={() => run({ type: "start" })}>
                      Start
                    </Button>
                    {talk}
                  </div>
                </>
              ),
            },
          ]}
        />
        <Announcer text={voice.spoken} />
      </>
    );
  }

  return (
    <div className="relative flex flex-1 flex-col px-6 py-8 sm:px-12">
      <SceneLayer scene="hallway" backdrop />
      <div className="mx-auto w-full max-w-prose rounded-xl bg-sheet px-6 py-8 text-ink sm:px-10">
        {view.kind === "item" && item && (
          <>
            <p className="mb-3 text-small font-bold text-ink-soft">Sample question</p>
            <Heading refTo={headingRef}>{item.prompt.text}</Heading>
            <div role="group" aria-label="Answers" className="mt-8 grid gap-3 sm:max-w-md">
              {item.options.map((o, i) => (
                <Button key={o.text} onClick={() => answer(i, "hand")} className="justify-start text-left">
                  {o.text}
                </Button>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button variant="quiet" onClick={() => answer("notSure", "hand")}>
                I&apos;m not sure
              </Button>
              <Button variant="quiet" onClick={sayAgain}>
                Say it again
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 border-t-2 border-ink/20 pt-6">
              <Button onClick={() => run({ type: "takeBreak" })}>I need a break</Button>
              {talk}
            </div>
          </>
        )}

        {view.kind === "rest" && (
          <Pause heading="Time for a rest" refTo={headingRef} onCarryOn={() => run({ type: "carryOn" })} talk={talk}>
            That&apos;s a group of questions done. Rest as long as you like.
          </Pause>
        )}

        {view.kind === "break" && (
          <Pause heading="Take your time" refTo={headingRef} onCarryOn={() => run({ type: "carryOn" })} talk={talk}>
            Your place is saved. Come back whenever you&apos;re ready, even another day.
          </Pause>
        )}

        {view.kind === "done" && (
          <>
            <Heading refTo={headingRef}>That&apos;s all the questions for now</Heading>
            <p className="mt-4">Thank you. Your answers will help suggest where to start. Suggested subjects come next; that part isn&apos;t built yet.</p>
            <div className="mt-8">
              <Button variant="primary" onClick={() => router.push("/today")}>
                Go to Today
              </Button>
            </div>
          </>
        )}
      </div>
      <Announcer text={voice.spoken} />
    </div>
  );
}

function Heading({ refTo, children }: { refTo: React.RefObject<HTMLHeadingElement | null>; children: ReactNode }) {
  return (
    <h1 ref={refTo} tabIndex={-1} className="text-heading font-bold outline-none">
      {children}
    </h1>
  );
}

function Pause({
  heading,
  refTo,
  onCarryOn,
  talk,
  children,
}: {
  heading: string;
  refTo: React.RefObject<HTMLHeadingElement | null>;
  onCarryOn: () => void;
  talk: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <Heading refTo={refTo}>{heading}</Heading>
      <p className="mt-4">{children}</p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <Button variant="primary" onClick={onCarryOn}>
          Carry on
        </Button>
        {talk}
      </div>
    </>
  );
}
