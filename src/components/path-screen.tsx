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
import { STONE_RADIUS, Stone, stoneShape } from "./stone";

const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);
const joinNames = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What a stone holds, in one plain line. */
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
      <ol className="mx-auto mt-8 grid max-w-4xl gap-y-5">
        {stones.map((stone, i) => {
          const id = `stone-${stone.topic.id}`;
          const isOpen = open === stone.topic.id;
          const shape = stoneShape(i);
          return (
            <li key={stone.topic.id} style={{ paddingLeft: curve(i) }}>
              <button
                type="button"
                // Starts with the visible name, so "click Animal names" works for voice control too.
                aria-label={stoneLabel(stone)}
                aria-expanded={isOpen}
                aria-controls={`${id}-detail`}
                onClick={() => tap(stone)}
                className={cn("block text-left", STONE_RADIUS[shape])}
              >
                <Stone inline size="small" shape={shape} state={stone.now ? "now" : stone.state === "comfortable" ? "known" : stone.state}>
                  {stone.topic.name}
                </Stone>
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
      <h1 className="text-small text-ink-soft">Your path</h1>
      <p className="mt-3 max-w-prose text-ink-soft">
        Filled stones feel familiar. Outlined ones are growing. Dashed ones are next. Tap a stone to hear what&apos;s in it.
      </p>
      {children}
    </div>
  );
}
