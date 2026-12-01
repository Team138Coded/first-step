"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { topics } from "@/data";
import { pathStones, stoneLabel, type PathStone } from "@/lib/engine/path";
import { useLearn } from "@/lib/store/learn";
import { useSettings } from "@/lib/store/settings";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { cn } from "@/lib/utils";
import { Pebble } from "./pebble";
import { PIECE_TILT, Piece, pieceShape } from "./piece";

const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);
const joinNames = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What a piece holds, in one plain line. */
function detailFor(stone: PathStone): string {
  if (stone.state === "comfortable") return `You know ${lower(stone.topic.name)} well.`;
  if (stone.now) return "This is your next lesson.";
  if (stone.ready) return `Want to learn about ${lower(stone.topic.name)}?`;
  return `This opens once you know ${joinNames(stone.waitingOn.map((t) => lower(t.name)))} well.`;
}

/**
 * The stones follow a gentle S-curve down the water. The curve is only CSS: underneath
 * it's an ordered list of buttons, so screen readers hear "Animals, comfortable" in order.
 */
function curve(index: number): string {
  const along = (Math.sin(index * 0.6 - 0.8) + 1) / 2; // 0 to 1, a slow sway back and forth
  return `max(0px, calc((100% - 15rem) * ${along.toFixed(3)}))`;
}

export function PathScreen() {
  const [learn, update] = useLearn();
  const [settings] = useSettings();
  const router = useRouter();
  const [open, setOpen] = useState<string | undefined>(undefined);

  useEffect(() => () => cancelSpeech(), []);

  if (!learn) return <Frame />;
  const stones = pathStones(topics, learn.mastery, learn.formats);

  function tap(stone: PathStone) {
    const closing = open === stone.topic.id;
    setOpen(closing ? undefined : stone.topic.id);
    if (!closing && settings.speak) void speak(`${stoneLabel(stone)}. ${detailFor(stone)}`, { rate: settings.rate });
  }

  function learnAbout(stone: PathStone) {
    update((s) => ({ ...s, nextTopic: stone.topic.id }));
    router.push("/learn");
  }

  return (
    <Frame>
      {/* One crank line runs the length of the procession; each subject hangs off it on an arm. */}
      <ol className="relative mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-y-5 overflow-x-clip pb-3 before:absolute before:inset-y-3 before:left-3 before:w-1 before:bg-ink before:content-['']">
        {stones.map((stone, i) => {
          const id = `stone-${stone.topic.id}`;
          const isOpen = open === stone.topic.id;
          const shape = pieceShape(i);
          return (
            <li key={stone.topic.id} className="relative pr-2" style={{ paddingLeft: `calc(2.75rem + ${curve(i)})` }}>
              <span
                aria-hidden
                className={cn("absolute left-3 h-1 bg-ink", stone.now ? "top-[3.4rem]" : "top-[2.4rem]")}
                style={{ width: `calc(1.75rem + ${curve(i)})` }}
              />
              <span
                aria-hidden
                className={cn("absolute left-[0.3rem] size-5 rounded-full border-[3px] border-ink bg-paper", stone.now ? "top-[2.9rem]" : "top-[1.9rem]")}
              />
              <button
                type="button"
                // Starts with the visible name, so "click Animal names" works for voice control too.
                aria-label={stoneLabel(stone)}
                aria-expanded={isOpen}
                aria-controls={`${id}-detail`}
                onClick={() => tap(stone)}
                className={cn("block max-w-full text-left", PIECE_TILT[shape])}
              >
                <Piece inline size="small" shape={shape} state={stone.now ? "now" : stone.state === "comfortable" ? "known" : stone.state}>
                  {stone.topic.name}
                </Piece>
              </button>
              <div id={`${id}-detail`} hidden={!isOpen} className="mt-3 max-w-xs">
                <p>{detailFor(stone)}</p>
                {stone.ready && (
                  <Pebble className="mt-3" onClick={() => learnAbout(stone)}>
                    {stone.now ? "Start it" : `Learn about ${lower(stone.topic.name)}`}
                  </Pebble>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Frame>
  );
}

function Frame({ children }: { children?: React.ReactNode }) {
  return (
    <div className="w-full px-6 pt-2 pb-16 sm:px-12">
      <h1 className="pt-6 font-stencil text-display font-bold uppercase">Your path</h1>
      <p className="mt-3 max-w-prose text-ink-soft">
        Filled pieces feel familiar. Outlined ones are growing. Dashed ones are next. The one with the indigo tab is up now.
      </p>
      {children}
    </div>
  );
}
