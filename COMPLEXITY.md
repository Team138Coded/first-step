# Complexity of the core algorithms

All code is in `src/core/` (pure TypeScript, no UI imports, no machine learning). Every tunable
number is in `src/core/config.ts`. V = steps or concepts, E = "needs" edges, N = candidates
in the scheduler, k = check-ins, d = slots per check-in (7 days of 15-minute slots = 672).

| Algorithm (ALGORITHMS.md) | Function | Time | Space |
|---|---|---|---|
| 1. DAG validation (Kahn) | `validate` | O(V + E) | O(V + E) |
| 1. Frontier build | `new Frontier` | O(V + E) | O(V + E) |
| 1. Frontier update | `Frontier.complete` | O(out-degree) | O(1) extra |
| 1. Ancestors (MVT start) | `ancestors` | O(V + E) | O(V) |
| 1/4. Split overlay | `split` | O(V + E) (rewiring itself is O(\|C(s)\| + local edges); the copy and cycle re-check cost the rest) | O(V + E) |
| 2. Friction F | `friction` | O(1) (4 features) | O(1) |
| 3. P̂ and its terms R, H, K | `pHat`, `recentRate`, `hourRate`, `decayedValue` | O(1), O(n=10), O(1), O(1) | O(1) |
| 3. Scheduler (lazy max-heap) | `Scheduler.update/peek/pop` | O(log N) amortised; build O(N log N) | O(N + stale entries) |
| 4. Decayed re-decomposition | `onFailedStart`, `onSuccess`, `shouldSplit/Merge` | O(1) per event | O(1) per step |
| 5. MVT ladder | `mvtSuccess`, `mvtFail`, `mvtOpen` | O(1) per event | O(1) per task |
| 6. CSP check-ins | `schedule` | AC-3 O(k² d³); backtracking worst case O(d^k), small k | O(k d) |
| 7. Concept closure | `conceptGraph` | O(V (V + E)) once per course | O(V²) |
| 7. Next diagnostic concept | `nextConcept` | O(V²) worst case (counts per candidate) | O(1) extra |
| 7. Inference | `infer` | O(V) | O(V) |
| 7. Fringe | `fringe` | O(V + E) | O(V) |
| 7. Learning path (Kahn + min-heap) | `learningPath` | O((V + E) log V) | O(V + E) |
| Sharing (Part A) | `toTemplate`, `readTemplate` (`src/lib/engine/share.ts`) | O(V + E) | O(V + E) |

The Today reducer (`src/lib/engine/today.ts`) rebuilds a task's personal DAG and frontier on each
action, O(V + E) per task plus O(N log N) for the heap. With a few tasks of under 20 steps this is
well under a millisecond. The incremental `Frontier.complete` and lazy heap are the bounds that
matter at scale, and the benchmark below shows them.

## Measured (`npm run core:bench`)

Synthetic DAGs: each node needs up to 3 random earlier nodes (about 1.5n edges). Median of 7 runs.
"µs per item" stays roughly flat from 10² to 10⁵, which fits O(n) and O(n log n). The jumps at
10⁵ are garbage collection.

Node v24.19.0, 2026-12-08

| Operation | n | median ms | µs per item |
|---|---|---|---|
| Kahn validate | 100 | 0.36 | 3.643 |
| Frontier: build + complete all | 100 | 0.30 | 3.035 |
| split one node (copy + re-validate) | 100 | 0.31 | 3.064 |
| Scheduler: n updates + pop all | 100 | 0.63 | 6.261 |
| Scheduler: n re-scores + peek | 100 | 0.24 | 2.418 |
| Kahn validate | 1,000 | 1.60 | 1.603 |
| Frontier: build + complete all | 1,000 | 1.45 | 1.455 |
| split one node (copy + re-validate) | 1,000 | 1.47 | 1.475 |
| Scheduler: n updates + pop all | 1,000 | 1.63 | 1.629 |
| Scheduler: n re-scores + peek | 1,000 | 0.70 | 0.699 |
| Kahn validate | 10,000 | 23.78 | 2.378 |
| Frontier: build + complete all | 10,000 | 15.42 | 1.542 |
| split one node (copy + re-validate) | 10,000 | 12.10 | 1.210 |
| Scheduler: n updates + pop all | 10,000 | 14.17 | 1.417 |
| Scheduler: n re-scores + peek | 10,000 | 4.51 | 0.451 |
| Kahn validate | 100,000 | 273.72 | 2.737 |
| Frontier: build + complete all | 100,000 | 287.30 | 2.873 |
| split one node (copy + re-validate) | 100,000 | 507.37 | 5.074 |
| Scheduler: n updates + pop all | 100,000 | 379.16 | 3.792 |
| Scheduler: n re-scores + peek | 100,000 | 64.60 | 0.646 |
| Concept graph closure (once per course) | 100 | 0.58 | 5.813 |
| Diagnostic: pick next concept | 100 | 0.18 | 1.794 |
| Learning path (Kahn + min-heap) | 100 | 0.34 | 3.377 |
| Concept graph closure (once per course) | 1,000 | 5.32 | 5.317 |
| Diagnostic: pick next concept | 1,000 | 4.16 | 4.156 |
| Learning path (Kahn + min-heap) | 1,000 | 2.38 | 2.382 |
| CSP week (AC-3 + MRV backtracking) | 2 | 1.26 | 630.500 |
| CSP week (AC-3 + MRV backtracking) | 4 | 1.79 | 447.075 |
| CSP week (AC-3 + MRV backtracking) | 8 | 5.17 | 646.488 |
| CSP week (AC-3 + MRV backtracking) | 12 | 10.06 | 838.058 |

Shortcut: concept closures are O(V²) memory, so they are measured up to 10³ concepts. Real courses
have tens. Bitsets would fix that if courses grow.

## How the tests check correctness

- Property tests with a seeded PRNG (`tests/core/prng.ts`): topological order always respects
  every edge; the incremental frontier equals the naive ready set after every completion; a split
  keeps every other edge's order; the heap pops in the same order as a full sort after random
  updates and removals; F stays in [0, 1]; every CSP schedule returned meets every hard rule; the
  learning path respects prerequisites.
- Scenario tests: the Today reducer (`tests/engine/today.test.ts`), the golden traces
  (`tests/characterization/`), and the demo week.
