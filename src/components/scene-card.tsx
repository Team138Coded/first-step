import type { ReactNode, RefObject } from "react";
import { SceneLayer } from "@/experience/scene-layer";
import type { SceneId } from "@/experience/scenes";

/** A calm screen: one card of content over a still, blurred scene. */
export function SceneCard({ scene, children }: { scene: SceneId; children: ReactNode }) {
  return (
    <div className="relative flex flex-1 flex-col px-6 py-8 sm:px-12">
      <SceneLayer scene={scene} backdrop />
      <div className="mx-auto w-full max-w-prose rounded-xl bg-sheet px-6 py-8 text-ink sm:px-10">{children}</div>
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
