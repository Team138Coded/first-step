/**
 * Every tunable number in the core, in one place. Values come from ALGORITHMS.md and the
 * restructure design doc (docs/superpowers/specs/2026-12-07-first-step-restructure-design.md, section 7).
 */
export const CONFIG = {
  friction: {
    weights: { amb: 0.25, phys: 0.25, nov: 0.25, sens: 0.25 },
    physDivisor: 5, // f_phys = min(1, physicalActions / 5)
    novDivisor: 5, // f_nov = 1 - min(1, timesCompleted / 5)
    authoredScale: 5, // authored ratings in the task data run 0..5
  },
  scheduler: {
    alpha: 0.3, // weight of R, the recent success rate for the task
    beta: 0.2, // weight of H, the success rate at this hour
    gamma: 0.2, // weight of K, recent skips of this step
    n: 10, // R looks at the last n attempts
    rDecay: 0.8, // weight 0.8^i for the i-th most recent attempt
    bucketHours: 3, // H uses 8 buckets of 3 hours
    hMinAttempts: 3, // H stays neutral until a bucket has this many attempts
    neutral: 0.5,
  },
  decay: {
    halfLifeDays: 3, // lambda = ln 2 / half-life
    rho: 0.5, // D <- D * rho on success
    split: 2.0, // theta_split
    sameDayHours: 12, // failures this close count as back to back, so two of them reach theta_split
    merge: 0.5, // theta_merge (below theta_split: hysteresis)
    mergeAfter: 3, // M consecutive successes before coarsening
  },
  mvt: {
    up: 3, // N_up successes (at most one per day) to move the entry point in
    down: 3, // N_down failed starts in a row to move it back
    windowDays: 3, // W days with no success moves it back
  },
  csp: {
    slotMinutes: 15,
    horizonDays: 7,
    maxPerDay: { user: 2, caregiver: 3 },
    minGapMinutes: 90,
  },
  learning: {
    budget: 12, // diagnostic items per course
    chunk: 4, // items between rests
  },
} as const;

export type FeatureKey = keyof typeof CONFIG.friction.weights;
export const FEATURES: readonly FeatureKey[] = ["amb", "phys", "nov", "sens"];
