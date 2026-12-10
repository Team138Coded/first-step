"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "@/lib/store/settings";
import { chirp } from "@/lib/voice/chime";
import { cn } from "@/lib/utils";

/** Wren's five expressions (DESIGN.md 6). Worried appears only in the Storm chapter. */
export type WrenMood = "calm" | "curious" | "cheering" | "worried" | "sleepy";

const line = { stroke: "var(--ink)", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
const outlined = { stroke: "var(--ink)", strokeWidth: 3 } as const;

/**
 * Wren, drawn in code from art/wren-sheet.svg. Decorative by default: the words around her
 * carry the meaning, so she is aria-hidden. Give `label` where she stands alone (the
 * character sheet) and she becomes an image with that alt text. `idle` brings her to life:
 * she blinks and breathes, and every few seconds does one small thing (looks around, ruffles
 * her wings, or takes a little hop). Only one thing moves at a time (DESIGN.md 9).
 * She reacts too: a tap makes her hop and chirp (if sounds are on), a new `cue` (a lantern
 * lit) makes her hop toward the lanterns, cheering makes her flap, another new mood makes
 * her nod, and `listening` makes her lean in while the microphone is on.
 * `still` turns all movement off. Every movement is a CSS class, so reduced motion and the
 * Still setting switch it all off too. `size` sets width and height in pixels; otherwise the
 * className sizes her.
 */
export function Wren({
  mood = "calm",
  idle = false,
  still = false,
  size,
  label,
  cue,
  listening = false,
  className,
}: {
  mood?: WrenMood;
  idle?: boolean;
  still?: boolean;
  size?: number;
  label?: string;
  cue?: number;
  listening?: boolean;
  className?: string;
}) {
  const [settings] = useSettings();
  const [blinks, setBlinks] = useState(0);
  const act = useActs(idle && !still, mood, cue);
  const tilt = mood === "curious" ? 8 : 0;
  const wings =
    mood === "cheering"
      ? [{ cx: 38, cy: 92, rx: 14, ry: 28, r: -35 }, { cx: 162, cy: 92, rx: 14, ry: 28, r: 35 }]
      : mood === "worried"
        ? [{ cx: 52, cy: 128, rx: 13, ry: 24, r: 25 }, { cx: 148, cy: 128, rx: 13, ry: 24, r: -25 }]
        : [{ cx: 40, cy: 120, rx: 13, ry: 26, r: -12 }, { cx: 160, cy: 120, rx: 13, ry: 26, r: 12 }];

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      focusable="false"
      className={cn("overflow-visible", className)}
      onPointerDown={() => {
        setBlinks((n) => n + 1);
        act.play("hop", true);
        if (settings.chime) chirp(settings.volume);
      }}
    >
      {/* One wrapper per kind of movement, so they never fight over the same transform. */}
      <g className={cn(!still && listening && "wren-listen")} style={{ transformOrigin: "100px 170px" }}>
      <g key={act.n} className={cn(!still && act.kind && `wren-${act.kind}`)} style={{ transformOrigin: "100px 170px" }}>
      <g className={cn(idle && !still && "wren-breathe")} style={{ transformOrigin: "100px 170px" }}>
        <g transform={`rotate(${tilt} 100 110)`}>
          <path d="M100 46 Q94 36 88 38 M100 46 Q104 34 112 36" {...line} strokeWidth={3} />
          <path d="M82 166 L82 178 M74 178 L90 178 M118 166 L118 178 M110 178 L126 178" {...line} strokeWidth={3.5} />
          {wings.map((w) => (
            <g key={w.cx} className="wren-wing" style={{ transformOrigin: `${w.cx < 100 ? w.cx + 10 : w.cx - 10}px ${w.cy - 18}px` }}>
              <ellipse cx={w.cx} cy={w.cy} rx={w.rx} ry={w.ry} transform={`rotate(${w.r} ${w.cx} ${w.cy})`} fill="var(--wing)" {...outlined} />
            </g>
          ))}
          <ellipse cx="100" cy="108" rx="62" ry="60" fill="var(--lavender)" {...outlined} />
          <ellipse cx="100" cy="132" rx="38" ry="32" fill="var(--bg)" />
          <circle cx="66" cy="116" r="8" fill="var(--peach)" />
          <circle cx="134" cy="116" r="8" fill="var(--peach)" />
          {/* A new key restarts the blink animation on each tap. */}
          <g key={blinks} className={cn(!still && (idle || blinks) ? "wren-blink" : undefined)} style={{ transformOrigin: "100px 98px" }}>
            <g className="wren-eyes">
              <Eyes mood={mood} />
            </g>
          </g>
          <path d="M93 107 L107 107 L100 118 Z" fill="var(--beak)" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M56 142 Q100 164 144 142 L142 156 Q100 178 58 156 Z" fill="var(--mint)" {...outlined} strokeLinejoin="round" />
          <path d="M126 160 L134 184 L148 180 L140 156 Z" fill="var(--mint)" {...outlined} strokeLinejoin="round" />
        </g>
        {mood === "sleepy" && <path d="M150 52 L166 52 L150 68 L166 68" {...line} strokeWidth={3.5} />}
        {mood === "cheering" && (
          <path d="M22 40 L26 50 L36 54 L26 58 L22 68 L18 58 L8 54 L18 50Z" fill="var(--peach)" stroke="var(--ink)" strokeWidth={2} />
        )}
      </g>
      </g>
      </g>
    </svg>
  );
}

type Act = "look" | "ruffle" | "hop" | "cheer" | "nod";

/** How long each act runs, in ms; the matching CSS keyframes use the same length. */
const ACT_MS: Record<Act, number> = { look: 1400, ruffle: 500, hop: 450, cheer: 700, nod: 500 };

/**
 * Wren's one-at-a-time acts. While `alive`, a small idle act comes every 4 to 9 seconds
 * (looking around most often, a hop least). A new `cue` plays a hop, cheering plays a cheer,
 * and any other new mood a nod. `play(kind, true)` (a tap) replaces the running act; any
 * other act waits until none is running, so only one thing moves at a time.
 */
function useActs(alive: boolean, mood: WrenMood, cue: number | undefined) {
  const [act, setAct] = useState<{ kind: Act | undefined; n: number }>({ kind: undefined, n: 0 });
  const running = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // `now` (a tap) replaces whatever is running; anything else waits its turn.
  const play = useCallback((kind: Act, now = false) => {
    if (running.current && !now) return;
    clearTimeout(running.current);
    setAct((a) => ({ kind, n: a.n + 1 }));
    running.current = setTimeout(() => {
      running.current = undefined;
      setAct((a) => ({ ...a, kind: undefined }));
    }, ACT_MS[kind]);
  }, []);
  useEffect(() => () => clearTimeout(running.current), []);

  useEffect(() => {
    if (!alive) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(() => {
        const r = Math.random();
        play(r < 0.55 ? "look" : r < 0.85 ? "ruffle" : "hop");
        next();
      }, 4000 + Math.random() * 5000);
    };
    next();
    return () => clearTimeout(timer);
  }, [alive, play]);

  const seen = useRef({ mood, cue });
  useEffect(() => {
    const before = seen.current;
    seen.current = { mood, cue };
    if (cue !== before.cue && cue !== undefined && before.cue !== undefined && cue > before.cue) play("hop");
    else if (mood !== before.mood) play(mood === "cheering" ? "cheer" : "nod");
  }, [mood, cue, play]);

  return { kind: act.kind, n: act.n, play };
}

function Eyes({ mood }: { mood: WrenMood }) {
  if (mood === "cheering")
    return (
      <>
        <path d="M72 100 Q80 90 88 100" {...line} strokeWidth={4} />
        <path d="M112 100 Q120 90 128 100" {...line} strokeWidth={4} />
      </>
    );
  if (mood === "sleepy")
    return (
      <>
        <path d="M72 98 Q80 106 88 98" {...line} strokeWidth={4} />
        <path d="M112 98 Q120 106 128 98" {...line} strokeWidth={4} />
      </>
    );
  const r = mood === "curious" ? 6 : 5;
  return (
    <>
      <circle cx="80" cy="98" r={r} fill="var(--ink)" />
      <circle cx="120" cy="98" r={r} fill="var(--ink)" />
      <circle cx="82" cy="96" r="1.8" fill="var(--bg)" />
      <circle cx="122" cy="96" r="1.8" fill="var(--bg)" />
      {mood === "curious" && <path d="M112 84 Q120 78 128 82" {...line} strokeWidth={3.5} />}
      {mood === "worried" && (
        <>
          <path d="M72 84 L88 80" {...line} strokeWidth={3.5} />
          <path d="M128 84 L112 80" {...line} strokeWidth={3.5} />
        </>
      )}
    </>
  );
}
