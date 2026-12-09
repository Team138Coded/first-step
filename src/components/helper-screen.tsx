"use client";

import Link from "next/link";
import { topics } from "@/data";
import { allTasks } from "@/lib/store/library";
import { weekSentences } from "@/lib/engine/checkins";
import { learnSentences, todaySentences } from "@/lib/engine/summary";
import { useWeekPlan } from "@/lib/store/checkins";
import { useLearn } from "@/lib/store/learn";
import { useSettings, type Share } from "@/lib/store/settings";
import { localDay, useTodaySnapshot } from "@/lib/store/today";
import { DuskScene } from "./dusk-scene";
import { Check } from "./pref-controls";

const CHOICES: { key: keyof Share; label: string }[] = [
  { key: "steps", label: "How my everyday steps are going" },
  { key: "learning", label: "How my learning is going" },
  { key: "checkins", label: "Check-in times" },
];

/**
 * The Helper (DESIGN.md 10, screen 6): the Keeper's side of the caregiver view. What the helper
 * can see, in the same plain words they see, the week's check-ins, and the Keeper's say over
 * each part. The friend at the foot of the tree is the story layer; everything else is literal.
 */
export function HelperScreen() {
  const [settings, update] = useSettings();
  const [learn] = useLearn();
  const today = useTodaySnapshot();
  const week = useWeekPlan();
  const share = settings.share;
  // Only read the clock in the browser, once the saved state is there.
  const day = today ? localDay() : "";
  // The exact words the helper reads, name and all.
  const name = settings.name.trim() || undefined;
  const seen = [
    ...(share.steps ? todaySentences(today, allTasks(), day, name) : []),
    ...(share.learning ? learnSentences(topics, learn?.mastery ?? {}, learn?.formats ?? {}, name) : []),
  ];

  return (
    <div className="flex flex-1 flex-col">
      <DuskScene helper bubble={settings.story === "on" ? "A friend waves from the foot of the tree." : undefined} />
      <div className="relative z-10 -mt-5 flex-1 rounded-t-[var(--radius-lg)] bg-card px-5 pt-6 pb-10 text-ink shadow-[0_-4px_16px_var(--shadow-ink)] sm:px-8">
        <div className="mx-auto grid w-full max-w-page gap-8">
          <div>
            <h1 className="text-heading font-bold">The Helper</h1>
            <p className="mt-2 max-w-prose">
              A caregiver or support worker can see a little of how things are going, only the parts you choose. They see it
              in the caregiver view, on this device. Nothing is sent anywhere.
            </p>
          </div>

          <section aria-labelledby="helper-choose" className="grid gap-2">
            <h2 id="helper-choose" className="text-heading font-bold">
              What your helper can see
            </h2>
            {CHOICES.map(({ key, label }) => (
              <Check key={key} id={`share-${key}`} label={label} checked={share[key]} onChange={(on) => update({ share: { ...share, [key]: on } })} />
            ))}
            <p className="max-w-prose text-ink-muted">You can change this at any time.</p>
          </section>

          <section aria-labelledby="helper-sees" className="grid gap-3">
            <h2 id="helper-sees" className="text-heading font-bold">
              What they see now
            </h2>
            {seen.length ? (
              <ul className="grid max-w-prose gap-3">
                {seen.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p>Nothing about your steps or learning is shared right now.</p>
            )}
          </section>

          <section aria-labelledby="helper-checkins" className="grid gap-3">
            <h2 id="helper-checkins" className="text-heading font-bold">
              Check-ins this week
            </h2>
            {!settings.pinHash ? (
              <p>No helper is set up yet. Once someone sets up the caregiver view, check-ins show here.</p>
            ) : !share.checkins ? (
              <p>Check-ins are off. Your helper won&apos;t see any times.</p>
            ) : (
              week && (
                <div className="grid max-w-prose gap-1">
                  {(week.ok ? weekSentences(week.days) : [week.message]).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  <p className="mt-2 text-ink-muted">At a check-in time, Today asks if you&apos;d like to say hello. You can always say not now.</p>
                </div>
              )
            )}
          </section>

          <div>
            <Link href="/caregiver" className="inline-flex min-h-12 items-center font-bold text-accent underline decoration-2 underline-offset-4">
              Open the caregiver view
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
