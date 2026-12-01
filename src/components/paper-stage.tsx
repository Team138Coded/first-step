"use client";

import { Edges } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, type Group, NoToneMapping, PCFSoftShadowMap } from "three";

export type StageMove = "done" | "smaller" | "swap";

type Colors = { paper: string; dark: boolean };

/** The indigo fold is one fixed deep indigo in both modes: it carries no text, so it needs no night variant. */
const FOLD = "#2b3a8c";
/** Pulp white in both modes: at night the lamp lights the same paper. */
const PAPER = "#fcf9f2";
const CREASE = "#6d6152";

/*
 * The paper stage: one folded paper figure on a ledge before the kraft wall, lit from
 * the upper left so it throws a long charcoal shadow. Decorative only (aria-hidden by
 * its wrapper): every word lives in the page. Two figures alternate, a crane and a
 * paper boat; the indigo fold marks the figure in motion.
 */
export default function PaperStage({
  figureKey,
  variant,
  move,
  reduce,
}: {
  figureKey: string;
  variant: number;
  move: StageMove;
  reduce: boolean;
}) {
  const colors = useStageColors();
  const items = useFigureQueue(figureKey, variant, move, reduce);
  if (!colors) return null;

  return (
    <Canvas
      shadows={{ type: PCFSoftShadowMap }}
      flat
      dpr={[1, 2]}
      frameloop={reduce ? "demand" : "always"}
      camera={{ position: [0, 0.55, 5.4], fov: 32 }}
      gl={{ antialias: true, alpha: true, toneMapping: NoToneMapping }}
    >
      <ambientLight intensity={colors.dark ? 1.35 : 1.55} />
      {/* Sky above, warm board below: shaded folds stay paper-toned instead of turning grey. */}
      <hemisphereLight args={["#ffffff", colors.dark ? "#6b4a2a" : "#cfac7c", colors.dark ? 0.5 : 0.7]} />
      {/* The lamp: upper left, warm at night, so the shadow falls long to the right. */}
      <directionalLight
        position={[-3.2, 4.2, 4]}
        intensity={colors.dark ? 2.6 : 1.6}
        color={colors.dark ? "#ffe8c4" : "#fff6e6"}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={6}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={4}
        shadow-camera-bottom={-3}
      />
      {/* The wall and ledge only catch the shadow: the canvas is clear, so the page's own kraft shows through. */}
      <mesh position={[0, 0.6, -1.4]} receiveShadow>
        <planeGeometry args={[30, 12]} />
        <shadowMaterial color={colors.dark ? "#000000" : "#2b2724"} opacity={colors.dark ? 0.85 : 0.34} />
      </mesh>
      <mesh position={[0, -0.95, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 5]} />
        <shadowMaterial color={colors.dark ? "#000000" : "#2b2724"} opacity={colors.dark ? 0.7 : 0.26} />
      </mesh>
      {items.flatMap((item) =>
        item.pair
          ? // Made smaller: two small figures side by side, the step in two pieces.
            [-1, 1].map((side) => <Figure key={`${item.key}/${side}`} item={item} side={side} reduce={reduce} />)
          : [<Figure key={item.key} item={item} side={0} reduce={reduce} />],
      )}
    </Canvas>
  );
}

// ---- colours: read from the CSS tokens, so the stage follows light, dark, and contrast ----

function useStageColors(): Colors | undefined {
  const [colors, setColors] = useState<Colors>();
  useEffect(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.appendChild(probe);
    const read = (v: string) => {
      probe.style.color = `var(${v})`;
      return getComputedStyle(probe).color;
    };
    const update = () => {
      const board = read("--board");
      const [r, g, b] = (board.match(/\d+/g) ?? ["0", "0", "0"]).map(Number);
      setColors({ paper: read("--paper"), dark: r + g + b < 200 });
    };
    update();
    const media = matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", update);
    const watch = new MutationObserver(update);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-contrast"] });
    return () => {
      media.removeEventListener("change", update);
      watch.disconnect();
      probe.remove();
    };
  }, []);
  return colors;
}

// ---- the queue: the current figure, plus the one leaving ----

type Item = { key: string; variant: number; exiting: boolean; move: StageMove; pair: boolean };

function useFigureQueue(figureKey: string, variant: number, move: StageMove, reduce: boolean): Item[] {
  const [items, setItems] = useState<Item[]>([{ key: figureKey, variant, exiting: false, move, pair: false }]);
  const last = useRef(figureKey);

  useLayoutEffect(() => {
    if (last.current === figureKey) return;
    last.current = figureKey;
    const entering: Item = { key: figureKey, variant, exiting: false, move, pair: move === "smaller" };
    // With less motion, the new figure simply replaces the old one.
    setItems((now) => (reduce ? [entering] : [...now.filter((i) => !i.exiting).map((i) => ({ ...i, exiting: true, move })), entering]));
    if (reduce) return;
    const done = setTimeout(() => setItems((now) => now.filter((i) => !i.exiting)), 1000);
    return () => clearTimeout(done);
  }, [figureKey, variant, move, reduce]);

  return items;
}

// ---- one figure ----

const ease = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;

function Figure({ item, side, reduce }: { item: Item; side: number; reduce: boolean }) {
  const root = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const born = useRef<number | null>(null);
  const leaving = useRef<number | null>(null);
  const crane = item.variant % 2 === 0;
  const parts = useMemo(() => (crane ? craneParts() : boatParts()), [crane]);

  useFrame(({ clock }) => {
    const g = root.current;
    if (!g) return;
    const now = clock.elapsedTime;
    born.current ??= now;
    if (item.exiting) leaving.current ??= now;
    const base = item.pair ? 0.55 : 1;
    let x = side * 1.15;
    let y = 0;
    let scale = base;
    let wing = 0.28;

    if (reduce) {
      g.position.set(x, 0, 0);
      g.scale.setScalar(base);
      return;
    }

    // Arriving: rises out of the slot in the ledge. A pair unfolds from the middle as it rises.
    const inT = ease((now - born.current) / 0.7);
    y = -1.9 * (1 - inT);
    x *= item.pair ? inT : 1;

    // Resting: a slow breath, never busy.
    const t = now - born.current;
    y += 0.05 * Math.sin(t * 1.3);
    g.rotation.y = -0.35 + 0.12 * Math.sin(t * 0.45);
    wing = 0.26 + 0.07 * Math.sin(t * 1.7);

    if (leaving.current !== null) {
      const out = ease((now - leaving.current) / 0.8);
      if (item.move === "done") {
        // The crank turns: wings beat once and the figure travels on.
        wing = 0.26 + 0.7 * Math.sin(out * Math.PI);
        x += 4.5 * out;
        y += 1.1 * out;
      } else if (item.move === "smaller") {
        // Folded shut and set aside, smaller.
        wing = 0.26 * (1 - out);
        scale = base * (1 - 0.65 * out);
        y -= 1.3 * out;
      } else {
        y -= 2.2 * out;
      }
    }

    g.position.set(x, y, 0);
    g.scale.setScalar(scale);
    if (left.current) left.current.rotation.x = -wing;
    if (right.current) right.current.rotation.x = wing;
  });

  const paper = (
    <meshStandardMaterial color={PAPER} roughness={0.95} metalness={0} side={DoubleSide} flatShading />
  );
  const fold = <meshStandardMaterial color={FOLD} roughness={0.9} metalness={0} side={DoubleSide} flatShading />;
  // Crease lines along every fold, so it reads as folded paper rather than a solid.
  const crease = <Edges threshold={12} color={CREASE} />;

  return (
    <group ref={root}>
      <mesh geometry={parts.body} castShadow receiveShadow>
        {paper}
            {crease}
      </mesh>
      {parts.left && (
        <group ref={left}>
          <mesh geometry={parts.left} castShadow>
            {fold}
            {crease}
          </mesh>
        </group>
      )}
      {parts.right && (
        <group ref={right}>
          <mesh geometry={parts.right} castShadow>
            {crane ? paper : fold}
            {crease}
          </mesh>
        </group>
      )}
    </group>
  );
}

// ---- geometry: flat triangles, so every fold catches the light on its own ----

function triangles(points: number[][][]): BufferGeometry {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(points.flat(2), 3));
  geo.computeVertexNormals();
  return geo;
}

type Parts = { body: BufferGeometry; left?: BufferGeometry; right?: BufferGeometry };

/** A folded paper crane: a keeled body, a neck and beak, a raised tail, two wings on one hinge. */
function craneParts(): Parts {
  const N = [1.05, 0.25, 0];
  const T = [-1.05, 0.75, 0];
  const B = [0, -0.35, 0];
  const L = [0, 0.18, 0.28];
  const R = [0, 0.18, -0.28];
  const H = [1.4, 0.95, 0]; // the neck rises to the head
  const K = [1.62, 0.78, 0]; // the beak
  const body = triangles([
    [N, L, B], [B, L, T], [N, B, R], [B, R, T],
    [N, L, H], [N, H, R], [H, K, [1.4, 0.88, 0.04]], [H, [1.4, 0.88, -0.04], K],
    [T, L, [-0.2, 0.32, 0]], [T, [-0.2, 0.32, 0], R],
  ]);
  const left = triangles([[[0.45, 0.22, 0.05], [-0.45, 0.3, 0.05], [-0.05, 0.3, 1.45]]]);
  const right = triangles([[[0.45, 0.22, -0.05], [-0.45, 0.3, -0.05], [-0.05, 0.3, -1.45]]]);
  return { body, left, right };
}

/** A folded paper boat: two sloped sides and pointed ends, with one indigo sail. */
function boatParts(): Parts {
  const a = [-1.35, 0.15, 0.42];
  const b = [1.35, 0.15, 0.42];
  const c = [-1.35, 0.15, -0.42];
  const d = [1.35, 0.15, -0.42];
  const e = [-0.8, -0.45, 0];
  const f = [0.8, -0.45, 0];
  const body = triangles([
    [a, b, f], [a, f, e], [c, e, f], [c, f, d], [a, e, c], [b, d, f],
  ]);
  const sail = triangles([[[-0.35, 0.15, 0], [0.05, 1.55, 0], [0.75, 0.15, 0]]]);
  return { body, left: sail };
}
