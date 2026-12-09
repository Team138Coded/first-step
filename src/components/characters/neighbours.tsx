import { CharacterFrame, DotEyes, line, outlined, type CharacterProps } from "./frame";

/*
 * The Neighbours (DESIGN.md 6 and 7.2): Owl, Sparrow, Heron and Magpie, the birds who flew to
 * the warm side of the valley and come back one at a time. Drawn like Wren: round shapes, the
 * ink outline, pastel fills, dot eyes, calm faces. Each holds the thing of its branch. They are
 * rewards, never judges, so none of them frowns or points. Placeholder art for review.
 */

const feet = (y: number, xs: number[]) => (
  <path d={xs.map((x) => `M${x} ${y} L${x} ${y + 12} M${x - 8} ${y + 12} L${x + 8} ${y + 12}`).join(" ")} {...line} strokeWidth={3.5} />
);

/** Owl: reading and letters. Holds a letter. */
export function Owl(props: CharacterProps) {
  return (
    <CharacterFrame viewBox="0 0 200 200" {...props}>
      <path d="M58 58 L52 30 L78 46 Z M142 58 L148 30 L122 46 Z" fill="var(--peach)" {...outlined} />
      {feet(170, [84, 116])}
      <ellipse cx="44" cy="118" rx="16" ry="34" transform="rotate(-8 44 118)" fill="var(--wing)" {...outlined} />
      <ellipse cx="156" cy="118" rx="16" ry="34" transform="rotate(8 156 118)" fill="var(--wing)" {...outlined} />
      <ellipse cx="100" cy="110" rx="62" ry="64" fill="var(--peach)" {...outlined} />
      <circle cx="78" cy="88" r="20" fill="var(--bg)" {...outlined} strokeWidth={2.5} />
      <circle cx="122" cy="88" r="20" fill="var(--bg)" {...outlined} strokeWidth={2.5} />
      <DotEyes x1={78} x2={122} y={88} r={6} />
      <path d="M94 104 L106 104 L100 116 Z" fill="var(--beak)" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M80 132 Q86 138 92 132 M108 132 Q114 138 120 132 M94 146 Q100 152 106 146" {...line} strokeWidth={2} />
      {/* The letter, held in front. */}
      <rect x="112" y="134" width="44" height="30" rx="3" fill="var(--card)" {...outlined} strokeWidth={2.5} />
      <path d="M112 136 L134 152 L156 136" {...line} strokeWidth={2.5} />
    </CharacterFrame>
  );
}

/** Sparrow: routines and food. Carries breakfast seeds. */
export function Sparrow(props: CharacterProps) {
  return (
    <CharacterFrame viewBox="0 0 200 200" {...props}>
      {feet(160, [88, 112])}
      <path d="M150 128 L186 112 L180 138 Z" fill="var(--wing)" {...outlined} />
      <ellipse cx="100" cy="118" rx="54" ry="46" fill="var(--blush)" {...outlined} />
      <ellipse cx="96" cy="134" rx="32" ry="24" fill="var(--bg)" />
      <ellipse cx="136" cy="116" rx="18" ry="28" transform="rotate(20 136 116)" fill="var(--wing)" {...outlined} />
      <circle cx="74" cy="80" r="30" fill="var(--blush)" {...outlined} />
      <circle cx="62" cy="88" r="6" fill="var(--peach)" />
      <DotEyes x1={66} x2={86} y={76} r={4.5} />
      <path d="M44 82 L30 88 L44 94 Z" fill="var(--beak)" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
      {/* Seeds in a little leaf bowl. */}
      <path d="M40 132 Q62 156 84 132 Z" fill="var(--mint)" {...outlined} strokeWidth={2.5} />
      <ellipse cx="54" cy="130" rx="4" ry="6" transform="rotate(-20 54 130)" fill="var(--peach)" stroke="var(--ink)" strokeWidth={1.5} />
      <ellipse cx="64" cy="128" rx="4" ry="6" fill="var(--peach)" stroke="var(--ink)" strokeWidth={1.5} />
      <ellipse cx="74" cy="130" rx="4" ry="6" transform="rotate(20 74 130)" fill="var(--peach)" stroke="var(--ink)" strokeWidth={1.5} />
    </CharacterFrame>
  );
}

/** Heron: patience and focus. Stands on one leg, quite still. */
export function Heron(props: CharacterProps) {
  return (
    <CharacterFrame viewBox="0 0 200 240" {...props}>
      <path d="M104 164 L104 226 M92 226 L118 226 M110 164 L122 186 L108 196" {...line} strokeWidth={3.5} />
      <path d="M150 124 L184 136 L152 146 Z" fill="var(--wing)" {...outlined} />
      <ellipse cx="114" cy="134" rx="46" ry="34" fill="var(--sky)" {...outlined} />
      <ellipse cx="124" cy="132" rx="30" ry="18" transform="rotate(-10 124 132)" fill="var(--wing)" {...outlined} />
      <path d="M78 122 Q62 96 76 70" fill="none" stroke="var(--ink)" strokeWidth={22} strokeLinecap="round" />
      <path d="M78 122 Q62 96 76 70" fill="none" stroke="var(--sky)" strokeWidth={16} strokeLinecap="round" />
      <circle cx="82" cy="56" r="22" fill="var(--sky)" {...outlined} />
      <path d="M88 36 Q104 30 112 40" {...line} strokeWidth={3} />
      <DotEyes x1={78} x2={92} y={52} r={4} />
      <path d="M62 60 L20 70 L62 70 Z" fill="var(--beak)" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
    </CharacterFrame>
  );
}

/** Magpie: numbers and money. Holds a coin. */
export function Magpie(props: CharacterProps) {
  return (
    <CharacterFrame viewBox="0 0 220 200" {...props}>
      {feet(160, [90, 114])}
      <path d="M140 126 L208 104 L210 122 L146 146 Z" fill="var(--sky)" {...outlined} />
      <ellipse cx="102" cy="118" rx="52" ry="46" fill="var(--bark)" {...outlined} />
      <ellipse cx="98" cy="132" rx="30" ry="26" fill="var(--bg)" />
      <ellipse cx="136" cy="116" rx="18" ry="30" transform="rotate(20 136 116)" fill="var(--sky)" {...outlined} />
      <circle cx="78" cy="78" r="30" fill="var(--bark)" {...outlined} />
      <circle cx="70" cy="74" r="11" fill="var(--bg)" />
      <circle cx="92" cy="74" r="11" fill="var(--bg)" />
      <DotEyes x1={70} x2={92} y={74} r={4.5} />
      <path d="M48 84 L32 90 L48 96 Z" fill="var(--beak)" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
      {/* A coin, with a plain ring: no number on it. */}
      <circle cx="62" cy="140" r="17" fill="var(--peach)" {...outlined} strokeWidth={2.5} />
      <circle cx="62" cy="140" r="10" {...line} strokeWidth={2} />
    </CharacterFrame>
  );
}
