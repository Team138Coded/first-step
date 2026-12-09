import { CharacterFrame, DotEyes, line, outlined, type CharacterProps } from "./frame";

/*
 * People, in the same flat style as Wren: the Keeper (from the avatar builder's layers) and the
 * Helper. DESIGN.md 6 defers the Keeper builder in the app until disabled consultants review the
 * options, so for now it lives only on the character sheet. Placeholder art and sample options.
 */

export const SKINS = ["1", "2", "3", "4", "5"] as const;
export const HAIRS = ["short", "long", "curly", "none", "scarf"] as const;
export const HAIR_COLOURS = ["1", "2", "3", "4"] as const;
export const MOBILITY = ["none", "wheelchair", "cane"] as const;
export const COMFORTS = ["none", "headphones", "toy"] as const;
export const CLOTHES = ["lavender", "mint", "sky", "blush", "peach"] as const;

export type Look = {
  skin: (typeof SKINS)[number];
  hair: (typeof HAIRS)[number];
  hairColour: (typeof HAIR_COLOURS)[number];
  glasses: boolean;
  hearingAid: boolean;
  mobility: (typeof MOBILITY)[number];
  comfort: (typeof COMFORTS)[number];
  clothes: (typeof CLOTHES)[number];
};

/** Plain names for each option, for the builder's labels and the drawing's alt text. */
export const NAMES = {
  skin: { "1": "Skin tone one, lightest", "2": "Skin tone two", "3": "Skin tone three", "4": "Skin tone four", "5": "Skin tone five, deepest" },
  hair: { short: "Short hair", long: "Long hair", curly: "Curly hair", none: "No hair", scarf: "Headscarf" },
  hairColour: { "1": "Black", "2": "Brown", "3": "Auburn", "4": "Grey" },
  mobility: { none: "No mobility aid", wheelchair: "Wheelchair", cane: "Cane" },
  comfort: { none: "No comfort object", headphones: "Headphones", toy: "A small soft Wren" },
  clothes: { lavender: "Lavender", mint: "Mint", sky: "Sky blue", blush: "Pink", peach: "Peach" },
} as const;

export const KEEPER_DEFAULT: Look = { skin: "2", hair: "short", hairColour: "2", glasses: false, hearingAid: false, mobility: "none", comfort: "none", clothes: "lavender" };
const HELPER_LOOK: Look = { skin: "4", hair: "curly", hairColour: "1", glasses: true, hearingAid: false, mobility: "none", comfort: "none", clothes: "sky" };

/** The person in words, for alt text. */
export function describe(look: Look): string {
  const parts: string[] = [NAMES.skin[look.skin].toLowerCase(), look.hair === "none" || look.hair === "scarf" ? NAMES.hair[look.hair].toLowerCase() : `${NAMES.hairColour[look.hairColour].toLowerCase()} ${NAMES.hair[look.hair].toLowerCase()}`];
  if (look.glasses) parts.push("glasses");
  if (look.hearingAid) parts.push("a hearing aid");
  if (look.mobility !== "none") parts.push(`a ${NAMES.mobility[look.mobility].toLowerCase()}`);
  if (look.comfort !== "none") parts.push(look.comfort === "toy" ? "a small soft Wren" : "headphones");
  return `A person with ${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}, in a ${NAMES.clothes[look.clothes].toLowerCase()} jumper.`;
}

/** The drawing alone, as a group, so a scene can place it inside its own SVG (viewBox 0 0 200 260). */
export function PersonArt({ look, wave = false }: { look: Look; wave?: boolean }) {
  const skin = `var(--skin-${look.skin})`;
  const hair = `var(--hair-${look.hairColour})`;
  const scarf = look.clothes === "blush" ? "var(--mint)" : "var(--blush)";
  const seated = look.mobility === "wheelchair";
  return (
    <g>
      {seated && (
        <g>
          <path d="M34 112 L44 112 L44 196 L132 196 M128 236 L160 236" {...line} strokeWidth={5} />
          <circle cx="90" cy="206" r="40" fill="none" {...outlined} />
          <path d="M90 170 L90 242 M54 206 L126 206 M65 181 L115 231 M115 181 L65 231" {...line} strokeWidth={1.5} />
          <circle cx="90" cy="206" r="6" fill="var(--card)" {...outlined} strokeWidth={2} />
          <circle cx="152" cy="246" r="8" fill="var(--card)" {...outlined} strokeWidth={2} />
        </g>
      )}
      {look.hair === "long" && <path d="M66 72 Q62 32 100 32 Q138 32 134 72 L138 120 Q120 112 116 100 L84 100 Q80 112 62 120 Z" fill={hair} {...outlined} />}
      {look.hair === "scarf" && <path d="M62 76 Q58 30 100 30 Q142 30 138 76 L142 116 Q100 128 58 116 Z" fill={scarf} {...outlined} />}

      {/* Legs and shoes: standing, or seated in the chair. */}
      {seated ? (
        <path d="M70 178 L138 178 L148 232 L128 236 L122 200 L70 200 Z" fill="var(--bark)" {...outlined} />
      ) : (
        <path d="M72 180 L98 180 L98 236 L72 236 Z M102 180 L128 180 L128 236 L102 236 Z" fill="var(--bark)" {...outlined} />
      )}
      {seated ? (
        <ellipse cx="142" cy="238" rx="14" ry="7" fill="var(--card)" {...outlined} strokeWidth={2.5} />
      ) : (
        <path d="M66 244 Q66 234 84 234 Q98 234 98 244 Z M102 244 Q102 234 116 234 Q134 234 134 244 Z" fill="var(--card)" {...outlined} strokeWidth={2.5} />
      )}

      {/* Arms, then the jumper over their tops. */}
      <path d="M68 120 Q52 146 54 178" fill="none" stroke="var(--ink)" strokeWidth={20} strokeLinecap="round" />
      <path d="M68 120 Q52 146 54 178" fill="none" stroke={`var(--${look.clothes})`} strokeWidth={14} strokeLinecap="round" />
      {wave ? (
        <>
          <path d="M132 120 Q150 104 158 72" fill="none" stroke="var(--ink)" strokeWidth={20} strokeLinecap="round" />
          <path d="M132 120 Q150 104 158 72" fill="none" stroke={`var(--${look.clothes})`} strokeWidth={14} strokeLinecap="round" />
          <circle cx="160" cy="60" r="10" fill={skin} {...outlined} strokeWidth={2.5} />
        </>
      ) : (
        <>
          <path d="M132 120 Q148 146 146 178" fill="none" stroke="var(--ink)" strokeWidth={20} strokeLinecap="round" />
          <path d="M132 120 Q148 146 146 178" fill="none" stroke={`var(--${look.clothes})`} strokeWidth={14} strokeLinecap="round" />
          <circle cx="146" cy="184" r="9" fill={skin} {...outlined} strokeWidth={2.5} />
        </>
      )}
      <path d="M64 114 Q100 100 136 114 L142 184 Q100 194 58 184 Z" fill={`var(--${look.clothes})`} {...outlined} />
      <circle cx="54" cy="184" r="9" fill={skin} {...outlined} strokeWidth={2.5} />
      {look.mobility === "cane" && <path d="M54 184 L46 250 M54 184 Q56 172 68 176" {...line} strokeWidth={4} />}
      {look.comfort === "toy" && (
        <g>
          <circle cx="118" cy="152" r="15" fill="var(--lavender)" {...outlined} strokeWidth={2.5} />
          <ellipse cx="118" cy="158" rx="9" ry="7" fill="var(--bg)" />
          <circle cx="113" cy="148" r="2" fill="var(--ink)" />
          <circle cx="123" cy="148" r="2" fill="var(--ink)" />
          <path d="M116 152 L120 152 L118 156 Z" fill="var(--beak)" stroke="var(--ink)" strokeWidth={1.5} />
        </g>
      )}

      {/* Head. */}
      <rect x="90" y="96" width="20" height="16" fill={skin} {...outlined} strokeWidth={2.5} />
      {look.hair !== "scarf" && (
        <>
          <circle cx="70" cy="72" r="8" fill={skin} {...outlined} strokeWidth={2.5} />
          <circle cx="130" cy="72" r="8" fill={skin} {...outlined} strokeWidth={2.5} />
        </>
      )}
      <circle cx="100" cy="70" r="30" fill={skin} {...outlined} />
      <DotEyes x1={89} x2={111} y={70} r={4} />
      <path d="M92 84 Q100 90 108 84" {...line} strokeWidth={2.5} />
      {look.glasses && <path d="M80 70 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M102 70 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M98 69 L102 69" {...line} strokeWidth={2.5} />}

      {look.hair === "short" && <path d="M70 66 Q68 36 100 36 Q132 36 130 66 Q118 50 100 52 Q82 50 70 66 Z" fill={hair} {...outlined} />}
      {look.hair === "long" && <path d="M70 64 Q72 36 100 36 Q128 36 130 64 Q112 50 100 52 Q86 50 70 64 Z" fill={hair} {...outlined} />}
      {look.hair === "curly" &&
        [
          [72, 58],
          [80, 44],
          [94, 37],
          [108, 37],
          [121, 44],
          [128, 58],
        ].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="11" fill={hair} {...outlined} strokeWidth={2.5} />)}
      {look.hair === "scarf" && <path d="M70 72 Q68 38 100 38 Q132 38 130 72 Q118 52 100 52 Q82 52 70 72 Z" fill={scarf} {...outlined} />}

      {look.comfort === "headphones" && (
        <g>
          <path d="M66 72 Q66 26 100 26 Q134 26 134 72" {...line} strokeWidth={5} />
          <rect x="58" y="62" width="14" height="24" rx="6" fill="var(--sky)" {...outlined} strokeWidth={2.5} />
          <rect x="128" y="62" width="14" height="24" rx="6" fill="var(--sky)" {...outlined} strokeWidth={2.5} />
        </g>
      )}
      {look.hearingAid && <ellipse cx="62" cy="76" rx="7" ry="12" transform="rotate(-12 62 76)" fill="var(--sky)" {...outlined} strokeWidth={2.5} />}
    </g>
  );
}

/** The Keeper, as the builder made them. */
export function Keeper({ look, ...props }: CharacterProps & { look: Look }) {
  return (
    <CharacterFrame viewBox="0 0 200 260" {...props}>
      <PersonArt look={look} />
    </CharacterFrame>
  );
}

/** The Helper: a kind friend who waves from the foot of the tree (DESIGN.md 7.2). */
export function Helper(props: CharacterProps) {
  return (
    <CharacterFrame viewBox="0 0 200 260" {...props}>
      <PersonArt look={HELPER_LOOK} wave />
    </CharacterFrame>
  );
}

/** For a scene that places the Helper inside its own drawing. */
export const HelperArt = () => <PersonArt look={HELPER_LOOK} wave />;
