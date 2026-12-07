import { CONFIG, FEATURES, type FeatureKey } from "./config.ts";

/** Activation-energy features of one step, each in [0, 1] (ALGORITHMS.md section 2). */
export type Features = Record<FeatureKey, number>;

/** The authored ratings in the task data (0..5): vague, physical actions, novel, sensory. */
export type Authored = { vague: number; physical: number; novel: number; sensory: number };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Features for a step. Ambiguity and sensory demand are authored (sample content);
 * physical and novelty follow the spec's formulas. Novelty falls as the person completes it.
 */
export function features(authored: Authored, timesCompleted: number): Features {
  const { physDivisor, novDivisor, authoredScale } = CONFIG.friction;
  return {
    amb: clamp01(authored.vague / authoredScale),
    phys: Math.min(1, Math.max(0, authored.physical) / physDivisor),
    nov: 1 - Math.min(1, Math.max(0, timesCompleted) / novDivisor),
    sens: clamp01(authored.sensory / authoredScale),
  };
}

export type Multipliers = Record<FeatureKey, number>;
export const NO_MULTIPLIERS: Multipliers = { amb: 1, phys: 1, nov: 1, sens: 1 };

export type Friction = { F: number; dominant: FeatureKey };

/**
 * F(s, u) = sum w_k m_k f_k / sum w_k m_k, in [0, 1]. `dominant` is the feature that
 * adds the most to F (ties in the order amb, phys, nov, sens). O(1).
 */
export function friction(f: Features, m: Multipliers = NO_MULTIPLIERS, w: Record<FeatureKey, number> = CONFIG.friction.weights): Friction {
  let num = 0;
  let den = 0;
  let dominant: FeatureKey = "amb";
  let best = -1;
  for (const k of FEATURES) {
    const wm = w[k] * Math.max(0, m[k]);
    num += wm * f[k];
    den += wm;
    if (wm * f[k] > best) {
      best = wm * f[k];
      dominant = k;
    }
  }
  return { F: den === 0 ? 0 : clamp01(num / den), dominant };
}

export type Ranked = { id: string; F: number; level: number };

/** Ascending F; ties by lower granularity level, then id. O(n log n). */
export function rank<T extends Ranked>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.F - b.F || a.level - b.level || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
