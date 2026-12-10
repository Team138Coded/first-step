"use client";

import type { ReactNode, RefObject } from "react";
import { useExperience } from "@/experience/use-experience";
import { DuskScene } from "./dusk-scene";

/** A calm screen (DESIGN.md 10): a low dusk scene at the top, and one white sheet below with the content. */
export function SceneCard({ children }: { children: ReactNode }) {
  const { experience } = useExperience();
  return (
    <div className="flex flex-1 flex-col">
      <DuskScene short idle={experience === "cinematic"} />
      <div className="relative z-10 -mt-5 flex-1 rounded-t-[var(--radius-lg)] bg-card px-5 py-8 text-ink shadow-[0_-4px_16px_var(--shadow-ink)] sm:px-10">
        <div className="mx-auto w-full max-w-prose">{children}</div>
      </div>
    </div>
  );
}

/** The screen's heading. Focus moves here when the screen changes, so a screen reader reads it first. */
export function FocusHeading({ refTo, children }: { refTo: RefObject<HTMLHeadingElement | null>; children: ReactNode }) {
  return (
    <h1 ref={refTo} tabIndex={-1} className="text-heading font-bold outline-none">
      {children}
    </h1>
  );
}

/** A small label above a heading, such as "Try" or "Sample question". */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-3 text-small font-bold text-ink-soft">{children}</p>;
}
