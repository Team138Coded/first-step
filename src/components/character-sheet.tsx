"use client";

import { useState } from "react";
import { ChoiceGroup } from "./choice-group";
import { Heron, Magpie, Owl, Sparrow } from "./characters/neighbours";
import { CLOTHES, COMFORTS, HAIRS, HAIR_COLOURS, Helper, KEEPER_DEFAULT, Keeper, MOBILITY, NAMES, SKINS, describe, type Look } from "./characters/person";
import { Check } from "./pref-controls";
import { Wren, type WrenMood } from "./wren";

const MOODS: { mood: WrenMood; name: string; when: string }[] = [
  { mood: "calm", name: "Calm", when: "Most of the time." },
  { mood: "curious", name: "Curious", when: "A new job or a new branch." },
  { mood: "cheering", name: "Cheering", when: "A step is done." },
  { mood: "worried", name: "Worried", when: "Only in the Storm chapter, about the storm." },
  { mood: "sleepy", name: "Sleepy", when: "In the evening." },
];

const NEIGHBOURS = [
  { Art: Owl, name: "Owl", role: "Reading and letters. Brings the first letter." },
  { Art: Sparrow, name: "Sparrow", role: "Routines and food. Brings breakfast seeds." },
  { Art: Heron, name: "Heron", role: "Patience and focus. Stays a while." },
  { Art: Magpie, name: "Magpie", role: "Numbers and money. Keeps the little shop." },
];

const options = <K extends keyof typeof NAMES>(key: K, values: readonly (keyof (typeof NAMES)[K] & string)[]) =>
  values.map((v) => ({ value: v, label: (NAMES[key] as Record<string, string>)[v] }));

/**
 * The character sheet, for the owners' review (Prompt G): Wren in her five moods, the four
 * Neighbours, the Helper, and the Keeper builder. Placeholder art. The builder is here only:
 * it stays out of setup until disabled consultants have reviewed its options (DESIGN.md 6).
 */
export function CharacterSheet() {
  const [look, setLook] = useState<Look>(KEEPER_DEFAULT);
  const set = (part: Partial<Look>) => setLook((l) => ({ ...l, ...part }));

  return (
    <div className="mx-auto grid w-full max-w-page grid-cols-1 gap-12 px-5 py-8 text-ink sm:px-8">
      <div>
        <h1 className="text-heading font-bold">Characters</h1>
        <p className="mt-2 max-w-prose">
          Everyone in the story, drawn in code in the colours of the app. This is placeholder art for review. Nothing here has been checked
          by the people it is for yet.
        </p>
      </div>

      <section aria-labelledby="chars-wren" className="grid grid-cols-1 gap-4">
        <h2 id="chars-wren" className="text-heading font-bold">
          Wren
        </h2>
        <p className="max-w-prose">A small round bird who can&apos;t fly yet. She blinks slowly and tilts her head, unless movement is turned down.</p>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(9rem,100%),1fr))] gap-6">
          {MOODS.map(({ mood, name, when }) => (
            <li key={mood} className="grid content-start justify-items-center gap-2 text-center">
              <Wren mood={mood} idle label={`Wren, ${name.toLowerCase()}`} className="h-auto w-full max-w-36" />
              <span className="font-bold">{name}</span>
              <span className="text-small text-ink-muted">{when}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-end gap-6" aria-label="Wren at three sizes" role="group">
          {[48, 80, 128].map((n) => (
            <Wren key={n} size={n} still label={`Wren, ${n} pixels wide, still`} />
          ))}
        </div>
      </section>

      <section aria-labelledby="chars-neighbours" className="grid grid-cols-1 gap-4">
        <h2 id="chars-neighbours" className="text-heading font-bold">
          The Neighbours
        </h2>
        <p className="max-w-prose">They come back one at a time as rewards. They never judge.</p>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(11rem,100%),1fr))] gap-6">
          {NEIGHBOURS.map(({ Art, name, role }) => (
            <li key={name} className="grid content-start justify-items-center gap-2 text-center">
              <Art label={name} className="h-auto w-full max-w-44" />
              <span className="font-bold">{name}</span>
              <span className="text-small text-ink-muted">{role}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="chars-helper" className="grid grid-cols-1 gap-4">
        <h2 id="chars-helper" className="text-heading font-bold">
          The Helper
        </h2>
        <div className="flex flex-wrap items-center gap-6">
          <Helper label="The Helper, a friend waving" className="h-auto w-full max-w-48" />
          <p className="max-w-prose">A kind friend who waves from the foot of the tree. In the app this is the caregiver or support worker.</p>
        </div>
      </section>

      <section aria-labelledby="chars-keeper" className="grid grid-cols-1 gap-4">
        <h2 id="chars-keeper" className="text-heading font-bold">
          The Keeper builder
        </h2>
        <p className="max-w-prose font-bold">Sample options for review by disabled consultants. Not in the app yet.</p>
        <div className="grid gap-8 lg:grid-cols-[auto_1fr] lg:items-start">
          <figure className="grid justify-items-center gap-2 rounded-[var(--radius-card)] bg-lavender p-6">
            <Keeper look={look} label={describe(look)} className="h-auto w-full max-w-60" />
            <figcaption className="max-w-60 text-center text-small" aria-live="polite">
              {describe(look)}
            </figcaption>
          </figure>
          <div className="grid gap-5">
            <Row label="Skin tone">
              <ChoiceGroup label="Skin tone" value={look.skin} options={options("skin", SKINS)} onChange={(skin) => set({ skin })} />
            </Row>
            <Row label="Hair">
              <ChoiceGroup label="Hair" value={look.hair} options={options("hair", HAIRS)} onChange={(hair) => set({ hair })} />
            </Row>
            <Row label="Hair colour">
              <ChoiceGroup label="Hair colour" value={look.hairColour} options={options("hairColour", HAIR_COLOURS)} onChange={(hairColour) => set({ hairColour })} />
            </Row>
            <Row label="Getting around">
              <ChoiceGroup label="Getting around" value={look.mobility} options={options("mobility", MOBILITY)} onChange={(mobility) => set({ mobility })} />
            </Row>
            <Row label="Comfort object">
              <ChoiceGroup label="Comfort object" value={look.comfort} options={options("comfort", COMFORTS)} onChange={(comfort) => set({ comfort })} />
            </Row>
            <Row label="Clothes">
              <ChoiceGroup label="Clothes" value={look.clothes} options={options("clothes", CLOTHES)} onChange={(clothes) => set({ clothes })} />
            </Row>
            <div className="grid gap-1">
              <Check id="keeper-glasses" label="Glasses" checked={look.glasses} onChange={(glasses) => set({ glasses })} />
              <Check id="keeper-hearing" label="Hearing aid" checked={look.hearingAid} onChange={(hearingAid) => set({ hearingAid })} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <p className="font-bold" aria-hidden="true">
        {label}
      </p>
      {children}
    </div>
  );
}
