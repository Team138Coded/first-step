import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Pebble } from "@/components/pebble";
import { PIECE_TILT, Piece, pieceShape } from "@/components/piece";
import { VoiceButton } from "@/components/voice-button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Design system · First Step",
  robots: { index: false },
};

const MODES = [
  { scheme: "light", name: "By day", className: "scheme-light" },
  { scheme: "dark", name: "At night", className: "scheme-dark" },
] as const;

const PATH = [
  { name: "Animals", state: "known", note: "Comfortable: filled" },
  { name: "Habitats", state: "growing", note: "Growing: a solid ink edge" },
  { name: "Seasons", state: "now", note: "Up now: the indigo tab" },
  { name: "Weather", state: "next", note: "Next, when ready: dashed edge" },
] as const;

const COLOURS = [
  { token: "board", use: "Kraft board: the page", swatch: "bg-board border-2 border-ink" },
  { token: "sheet", use: "Paper pieces: panels and controls", swatch: "bg-sheet border-2 border-ink" },
  { token: "paper", use: "Pulp white: the current step", swatch: "bg-paper border-2 border-ink" },
  { token: "ink", use: "Body and headline text", swatch: "bg-ink" },
  { token: "ink-soft", use: "Secondary text", swatch: "bg-ink-soft" },
  { token: "fold", use: "Indigo: the crank, links, focus", swatch: "bg-fold" },
  { token: "fold-deep", use: "Links, pressed states", swatch: "bg-fold-deep" },
];

// Offsets so the five pieces sit as if placed by hand, not on a grid.
const DRIFT = ["mt-0", "mt-6", "mt-2", "mt-8", "mt-3"];

export default function DesignPage() {
  return (
    <>
      <div className="px-6 pt-6 pb-10 sm:px-12">
        <h1 className="pt-6 font-stencil text-display font-bold uppercase">Design system</h1>
        <p className="mt-3 max-w-prose text-ink-soft">
          Every part of First Step, by day and at night. Tab through to see the focus ring.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {MODES.map((mode) => (
          <Pool key={mode.scheme} {...mode} />
        ))}
      </div>
    </>
  );
}

function Pool({ scheme, name, className }: (typeof MODES)[number]) {
  const id = (part: string) => `${scheme}-${part}`;
  return (
    <section aria-labelledby={id("mode")} className={cn(className, "overflow-x-clip bg-board px-6 py-12 text-ink sm:px-12")}>
      <h2 id={id("mode")} className="text-heading font-bold">
        {name}
      </h2>

      <Part id={id("today")} pool={id("mode")} title="The current step">
        <Piece state="now" shape={1}>
          Open the fridge
        </Piece>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col items-start gap-4">
            <Pebble variant="primary">I did it</Pebble>
            <Pebble>Make it smaller</Pebble>
          </div>
          <VoiceButton />
        </div>
      </Part>

      <Part id={id("controls")} pool={id("mode")} title="Focus and listening">
        <dl className="grid grid-cols-1 gap-8">
          <Specimen term="Focus ring: 3px indigo, 3px away">
            <Pebble tabIndex={-1} className="outline-[3px] outline-offset-[3px] outline-fold">
              Not now
            </Pebble>
          </Specimen>
          <Specimen term="Voice button, resting and listening">
            <div className="flex flex-wrap items-center gap-10">
              <VoiceButton />
              <VoiceButton listening />
            </div>
          </Specimen>
        </dl>
      </Part>

      <Part id={id("shapes")} pool={id("mode")} title="Five hand-placed tilts">
        <ul className="flex flex-col gap-4">
          {/* Three pieces, then two set off to the side: a procession, not a gallery row. */}
          {[DRIFT.slice(0, 3), DRIFT.slice(3)].map((row, r) => (
            <li key={r} className={cn(r === 1 && "sm:ml-16")}>
              <ul className="flex flex-wrap items-start gap-4">
                {row.map((drift, j) => {
                  const i = r * 3 + j;
                  return (
                    <li key={drift} className={drift}>
                      <Piece size="small" shape={pieceShape(i)}>
                        Shape {i + 1}
                      </Piece>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </Part>

      <Part id={id("path")} pool={id("mode")} title="Pieces on the path">
        <ol className="grid grid-cols-1 gap-6">
          {PATH.map((stone, i) => (
            <li key={stone.name} className={cn("flex flex-wrap items-center gap-x-6 gap-y-2", i === 1 && "sm:ml-16")}>
              <Piece size="small" state={stone.state} shape={pieceShape(i + 2)}>
                {stone.name}
              </Piece>
              <span className="text-small text-ink-soft">{stone.note}</span>
            </li>
          ))}
        </ol>
      </Part>

      <Part id={id("type")} pool={id("mode")} title="Type">
        <div className="grid grid-cols-1 gap-5">
          <p className="text-step font-bold">Pick up your toothbrush</p>
          <p className="text-heading font-bold">Your path</p>
          <p className="max-w-prose">
            A circle has no corners. Can you find one in the room? Body text is 20px with room between the lines.
          </p>
          <p className="text-small text-ink-soft">Small text never goes below 16px.</p>
        </div>
      </Part>

      <Part id={id("colour")} pool={id("mode")} title="Colour">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {COLOURS.map((colour, i) => (
            <li key={colour.token} className="flex items-center gap-4">
              <span aria-hidden className={cn("size-12 shrink-0", PIECE_TILT[pieceShape(i)], colour.swatch)} />
              <span className="min-w-0">
                <span className="block font-bold">{colour.token}</span>
                <span className="block text-small text-ink-soft">{colour.use}</span>
              </span>
            </li>
          ))}
        </ul>
      </Part>
    </section>
  );
}

function Part({ id, pool, title, children }: { id: string; pool: string; title: string; children: ReactNode }) {
  return (
    // Named with its pool ("By day, The current step") so the two pools' regions stay distinct.
    <section aria-labelledby={`${pool} ${id}`} className="mt-14">
      <h3 id={id} className="mb-6 text-body font-bold">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Specimen({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-3">
      <dt className="text-small text-ink-soft">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
