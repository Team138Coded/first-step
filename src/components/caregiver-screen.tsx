"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { tasks, topics } from "@/data";
import { checkinSentence, scheduleCheckins, timeInWords, type Window } from "@/lib/engine/checkins";
import { learnSentences, todaySentences } from "@/lib/engine/summary";
import { useLearn } from "@/lib/store/learn";
import { hashPin, useSettings, type CheckinPlan } from "@/lib/store/settings";
import { localDay, useTodaySnapshot } from "@/lib/store/today";
import { Button } from "./button";
import { SettingsForm } from "./settings-form";

const PIN = /^\d{4,8}$/;

/** The caregiver view: a simple PIN, then plain sentences, check-in windows, and settings. No charts, no numbers. */
export function CaregiverScreen() {
  const [settings] = useSettings();
  const [unlocked, setUnlocked] = useState(false);

  return (
    <div className="mx-auto w-full max-w-page px-6 pt-2 pb-16 sm:px-12">
      {unlocked ? <Overview onLock={() => setUnlocked(false)} /> : settings.pinHash ? <Unlock onOpen={() => setUnlocked(true)} /> : <SetPin onSet={() => setUnlocked(true)} />}
    </div>
  );
}

function SetPin({ onSet }: { onSet: () => void }) {
  const [, update] = useSettings();
  const [problem, setProblem] = useState("");

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const pin = String(form.get("pin") ?? "");
    const again = String(form.get("again") ?? "");
    if (!PIN.test(pin)) return setProblem("The PIN needs four to eight digits. Try again.");
    if (pin !== again) return setProblem("The two PINs don't match. Type the same PIN twice.");
    update({ pinHash: await hashPin(pin) });
    onSet();
  }

  return (
    <form onSubmit={save} className="grid grid-cols-1 gap-6">
      <h1 className="pt-6 font-stencil text-display font-bold uppercase">Caregiver view</h1>
      <p className="max-w-prose">
        Choose a PIN for this view. It keeps the caregiver page separate from the everyday screens. It isn&apos;t
        strong security: anyone who can use this device could clear it.
      </p>
      <PinField id="pin" label="New PIN" />
      <PinField id="again" label="Same PIN again" />
      <Problem text={problem} />
      <div>
        <Button type="submit" variant="primary">
          Save PIN
        </Button>
      </div>
    </form>
  );
}

function Unlock({ onOpen }: { onOpen: () => void }) {
  const [settings] = useSettings();
  const [problem, setProblem] = useState("");

  async function open(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const pin = String(new FormData(e.currentTarget).get("pin") ?? "");
    if ((await hashPin(pin)) === settings.pinHash) return onOpen();
    setProblem("That PIN didn't match. Try again.");
  }

  return (
    <form onSubmit={open} className="grid grid-cols-1 gap-6">
      <h1 className="pt-6 font-stencil text-display font-bold uppercase">Caregiver view</h1>
      <PinField id="pin" label="PIN" />
      <Problem text={problem} />
      <div>
        <Button type="submit" variant="primary">
          Open
        </Button>
      </div>
      <p className="max-w-prose text-small text-ink-soft">Forgot the PIN? Clearing this browser&apos;s data for First Step resets it, along with everything else.</p>
    </form>
  );
}

function PinField({ id, label }: { id: string; label: string }) {
  return (
    <label htmlFor={`caregiver-${id}`} className="grid max-w-xs gap-2">
      <span className="font-bold">{label}</span>
      <input
        id={`caregiver-${id}`}
        name={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        required
        className="min-h-14 w-full min-w-0 border-2 border-ink bg-paper px-4 text-body text-on-paper"
      />
    </label>
  );
}

/** Problems say what happened and what to do, in plain ink. No red, ever. */
function Problem({ text }: { text: string }) {
  return (
    <p role="status" className="max-w-prose font-bold">
      {text}
    </p>
  );
}

function Overview({ onLock }: { onLock: () => void }) {
  const [settings] = useSettings();
  const [learn] = useLearn();
  const today = useTodaySnapshot();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const name = settings.name.trim() || undefined;

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="grid grid-cols-1 gap-12">
      <div>
        <h1 ref={headingRef} tabIndex={-1} className="text-heading font-bold outline-none">
          How things are going{name ? ` for ${name}` : ""}
        </h1>
        <p className="mt-3 max-w-prose text-ink-soft">In plain words, from what&apos;s happened on this device.</p>
      </div>

      <Panel id="caregiver-steps" title="Everyday steps">
        <Sentences lines={todaySentences(today, tasks, localDay(), name)} />
      </Panel>

      <Panel id="caregiver-learning" title="Learning">
        <Sentences lines={learnSentences(topics, learn?.mastery ?? {}, learn?.formats ?? {}, name)} />
      </Panel>

      <Panel id="caregiver-checkins" title="Check-ins">
        <Checkins />
      </Panel>

      <section aria-labelledby="caregiver-settings-heading" className="grid grid-cols-1 gap-6">
        <h2 id="caregiver-settings-heading" className="font-stencil text-heading font-bold uppercase">
          Settings
        </h2>
        <SettingsForm idPrefix="caregiver" />
      </section>

      <div>
        <Button onClick={onLock}>Lock this view</Button>
      </div>
    </div>
  );
}

/** A calm raised surface for each part of the overview. */
function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="paper-lift">
      <div className="paper-cut bg-sheet px-6 py-8 [--notch:16px] sm:px-8">
      <h2 id={id} className="font-stencil text-heading font-bold uppercase">
        {title}
      </h2>
        <div className="mt-4">{children}</div>
      </div>
    </section>
  );
}

function Sentences({ lines }: { lines: string[] }) {
  return (
    <ul className="grid max-w-prose gap-3">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

// Half-hour choices across the day, labelled in words.
const TIMES = Array.from({ length: 33 }, (_, i) => 360 + i * 30); // six in the morning to ten at night
const GAPS = [
  { value: 30, label: "half an hour" },
  { value: 60, label: "an hour" },
  { value: 120, label: "two hours" },
  { value: 180, label: "three hours" },
];
const MAXES = [
  { value: 1, label: "one" },
  { value: 2, label: "two" },
  { value: 3, label: "three" },
  { value: 4, label: "four" },
];

function Checkins() {
  const [settings, update] = useSettings();
  const plan = settings.checkins;
  const set = (change: Partial<CheckinPlan>) => update({ checkins: { ...plan, ...change } });
  const times = scheduleCheckins({ caregiverFree: [plan.caregiver], personRoutine: [plan.routine], minGap: plan.gap, maxPerDay: plan.max });

  return (
    <div className="grid grid-cols-1 gap-6">
      <p className="max-w-prose text-ink-soft">
        First Step suggests check-in times that suit you both. It never sends anything: this is a plan for you.
      </p>
      <WindowPicker label="You're free" window={plan.caregiver} onChange={(caregiver) => set({ caregiver })} />
      <WindowPicker label="Their day" window={plan.routine} onChange={(routine) => set({ routine })} />
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Select label="No closer than" value={plan.gap} options={GAPS} onChange={(gap) => set({ gap })} />
        <Select label="No more than" value={plan.max} options={MAXES} onChange={(max) => set({ max })} suffix="a day" />
      </div>
      <p role="status" className="max-w-prose font-bold">
        {checkinSentence(times)}
      </p>
    </div>
  );
}

function WindowPicker({ label, window, onChange }: { label: string; window: Window; onChange: (w: Window) => void }) {
  const options = TIMES.map((t) => ({ value: t, label: timeInWords(t) }));
  return (
    <fieldset className="grid min-w-0 grid-cols-1 gap-2">
      <legend className="font-bold">{label}</legend>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <Select
          label="from"
          value={window.start}
          options={options.filter((o) => o.value < window.end)}
          onChange={(start) => onChange({ ...window, start })}
        />
        <Select
          label="until"
          value={window.end}
          options={options.filter((o) => o.value > window.start)}
          onChange={(end) => onChange({ ...window, end })}
        />
      </div>
    </fieldset>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  options: { value: number; label: string }[];
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <label className="grid min-w-0 max-w-full gap-1">
      <span className="text-small text-ink-soft">{label}</span>
      <span className="flex min-w-0 items-center gap-3">
        <select
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          // A select is as wide as its longest option; let it shrink with big text on small screens.
          className="min-h-12 min-w-0 max-w-full border-2 border-ink bg-paper px-3 text-body text-on-paper"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {suffix && <span>{suffix}</span>}
      </span>
    </label>
  );
}
