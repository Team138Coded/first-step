"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { topics } from "@/data";
import { lanternWord, pathStones, stoneLabel, type LanternWord, type PathStone } from "@/lib/engine/path";
import { useLearn } from "@/lib/store/learn";
import { useSettings } from "@/lib/store/settings";
import { cancelSpeech, speak } from "@/lib/voice/speak";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { DuskScene } from "./dusk-scene";

const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);
const joinNames = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What a lantern means, in one plain line. */
function detailFor(stone: PathStone): string {
  if (stone.state === "comfortable") return `You know ${lower(stone.topic.name)} well.`;
  if (stone.now) return "This is your next lesson.";
  if (stone.ready) return `Want to learn about ${lower(stone.topic.name)}?`;
  return `This opens once you know ${joinNames(stone.waitingOn.map((t) => lower(t.name)))} well.`;
}

/** A small lantern beside each subject, matching the tree. The word next to it says the same. */
export function Lantern({ word }: { word: LanternWord }) {
  const on = word === "lit" || word === "current";
  return (
    <svg viewBox="0 0 40 48" aria-hidden="true" focusable="false" className="size-10 shrink-0">
      {word === "current" && <circle cx="20" cy="26" r="19" fill="var(--lantern-lit)" opacity="0.35" />}
      <line x1="20" y1="2" x2="20" y2="12" stroke="var(--ink)" strokeWidth="2" />
      <rect
        x="11"
        y="12"
        width="18"
        height="26"
        rx="8"
        fill={on ? "var(--lantern-lit)" : word === "resting" ? "var(--lantern-rest)" : "none"}
        stroke="var(--ink)"
        strokeWidth="2"
        strokeDasharray={word === "ahead" ? "4 3" : undefined}
      />
    </svg>
  );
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
    <Frame lit={stones.filter((s) => s.state === "comfortable").length}>
      {/* An ordered list of buttons, so screen readers hear "Animal names, lit" in order. */}
      <ol className="mt-8 grid grid-cols-1 gap-3">
        {stones.map((stone) => {
          const id = `stone-${stone.topic.id}`;
          const isOpen = open === stone.topic.id;
          const word = lanternWord(stone);
          return (
            <li key={stone.topic.id}>
              <button
                type="button"
                // Starts with the visible name and holds the visible word, so voice control and axe agree.
                aria-label={stoneLabel(stone)}
                aria-expanded={isOpen}
                aria-controls={`${id}-detail`}
                onClick={() => tap(stone)}
                className={cn(
                  "flex min-h-14 w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-[var(--radius-card)] px-4 py-2 text-left",
                  word === "ahead" ? "border-2 border-dashed border-ink-soft" : "sheet-edge bg-card shadow-[0_2px_8px_var(--shadow-ink)]",
                )}
              >
                <Lantern word={word} />
                <span className="min-w-0 font-bold">{stone.topic.name}</span>{" "}
                <span className="ml-auto text-ink-soft">{word}</span>
              </button>
              <div id={`${id}-detail`} hidden={!isOpen} className="mt-3 px-4">
                <p>{detailFor(stone)}</p>
                {stone.ready && (
                  <Button className="mt-3" onClick={() => learnAbout(stone)}>
                    {stone.now ? "Start it" : `Learn about ${lower(stone.topic.name)}`}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Frame>
  );
}

/** The tree at night (DESIGN.md 10.10): a lantern lit for each subject that feels familiar, and the list on the sheet. */
function Frame({ lit = 0, children }: { lit?: number; children?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <DuskScene night lit={lit} />
      <div className="relative z-10 -mt-5 flex-1 rounded-t-[var(--radius-lg)] bg-card px-5 py-8 text-ink shadow-[0_-4px_16px_var(--shadow-ink)] sm:px-10">
        <div className="mx-auto w-full max-w-prose">
          <h1 className="text-display font-bold">Your path</h1>
          <p className="mt-3 text-ink-soft">
            Each lantern is a subject. Lit ones feel familiar. Current is your next lesson. Resting ones are growing. Ahead ones come later.
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}
