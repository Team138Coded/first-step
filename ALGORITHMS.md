# ALGORITHMS.md: First Step, project brief and algorithm specification

## Part A. Project brief (from the proposal, so no PDF is needed)

**Project:** First Step, an activation-energy task-initiation assistant for blind and
cognitively disabled users. University course project, Design & Analysis of Algorithms
(CSC 301), BCS-5A, group of two, instructor Dr. Kashif Ayyub, proposal dated 22 September 2026.
Deliverable: a working prototype for the semester demo plus written analysis.

**Problem.** Task paralysis is the gap between wanting to do something and actually starting
it. It is well documented in people with executive-function differences such as ADHD,
intellectual disabilities and some autism profiles, and appears in everyday living tasks:
cooking, hygiene routines, medication schedules, chores, basic job tasks. Blind users face a
second, separate barrier: most task and reminder apps are visual-first, so even a well
designed list is inaccessible without a sighted helper. Existing apps assume the hard part is
remembering. For these users the hard part is starting. A flat list ("make breakfast") gives
no way in, and the size and ambiguity of the task often causes the freeze.

**Approach.** First Step breaks every task into its lowest-friction first move, walks the
user through it one step at a time, and re-sequences the day based on what the user can
start right now, not on a fixed importance or schedule. No two users freeze on the same
things and no two days look the same, so the system reasons about task structure and user
state together. The design challenge: decompose an everyday task into a workable sequence,
decide which piece to surface first, and adjust that decision continuously as the user's
ability to start changes, without assuming a sighted, neurotypical user.

**Objectives.**
1. A task decomposition system: a dependency graph of micro-steps, reusable per task type and
   adaptable per user.
2. A friction (activation-energy) scoring method that ranks micro-steps by difficulty to
   start, so the lowest-friction step is surfaced first.
3. A scheduler that selects the next step or task by the user's likelihood of starting it,
   not by fixed importance or deadline.
4. Decay-based re-decomposition: tasks a user repeatedly fails to start are automatically
   broken into smaller, easier first steps.
5. Streak-based MVT (minimum viable task) escalation: the starting-point difficulty rises
   gradually with consistent success and resets on a broken streak.
6. An audio-first interface (voice as the default) with a visual and text fallback for the
   semester demo.
7. A lightweight CSP-based scheduler for caregiver and support-worker check-ins that avoids
   over-notifying either party.
8. A working prototype of the full pipeline (decomposition, friction scoring, step
   sequencing, streak escalation) across at least 2-3 representative everyday tasks.

**Algorithms (all deterministic and rule-based, no machine learning, to stay within DAA scope).**
Task decomposition DAG; activation-energy scoring; momentum-optimised scheduler; decay-based
adaptive re-decomposition; CSP caregiver check-in scheduling (optional).

**Core features.** Audio-first design (voice default, steps read aloud one at a time, no dense
visual lists required; audio-first, not audio-only). Dynamic first-step suggestion so the user
is never handed the whole task. Adaptive difficulty escalation (MVT scaling), for example the
cooking entry point starts at "open the fridge", then "wash the vegetables", then "saute the
vegetables" as the user succeeds repeatedly, tracked as a streak; if the user fails to keep up
for a set period the difficulty resets to a smaller, easier first step, without punishing the
user or locking them out. Optional caregiver check-in scheduling.

**Additional features.**
- Educational component (course generator): the same decomposition logic applied to learning.
  A student can upload course content or workshop notes and the app builds a personalised,
  sequenced learning path using topic-dependency ordering and adaptive diagnostic quizzing to
  find weak areas. It sits on top of First Step as an added module and does not change the
  core scope. Clarified by the owners: it works from a baseline assessment on school courses
  (for example basic English and maths) that has no marks; it only finds what the user already
  knows, then the system raises the level progressively and teaches new concepts in a way the
  user understands.
- Task-library sharing: save a decomposition (for example one person's morning routine) as a
  reusable template that others with similar needs can adapt.
- Multi-language voice support: a future extension, documented but not built now.

## Part B. Algorithm specification

All algorithms are deterministic and rule-based (no machine learning). Each must ship with
unit tests, a short correctness argument, and a documented time and space complexity.
Implement as a pure TypeScript library in src/core/ with no UI imports, so the algorithms
can be tested, benchmarked and demonstrated on their own. Parameters live in one config file.
Where a choice below is marked CONFIRM, the owners decide, not Claude Code.

## 0. Entities
- TaskType: name, DAG G = (V, E) of micro-steps.
- MicroStep s: id, spoken text (literal, verb first), granularity level g, children (finer
  decomposition at level g+1, optional), friction features f_amb, f_phys, f_nov, f_sens in [0,1].
- Edge (a -> b): b may start only after a is done.
- UserStepStats: attempts, successes, decayed failure score D, last attempt time, hour-of-day buckets.
- MVTState per (user, taskType): ladder of entry nodes L1..Lm, level l, streak sigma.

## 1. Task decomposition DAG
- Build once per task type, adapt per user via an overlay (skipped steps, substitutions, per-user
  friction multipliers) without mutating the shared template.
- Validate acyclicity (Kahn's algorithm). Reject cycles with a clear error.
- Frontier (available steps) = steps whose predecessors are all done. Maintain incrementally via
  in-degree counters, O(deg) per completion.
- Complexity: build and validate O(V + E). Frontier update O(out-degree).

## 2. Activation-energy (friction) scoring
F(s,u) = sum_k w_k * m_k(u) * f_k(s) / sum_k w_k * m_k(u), k in {amb, phys, nov, sens}
- w_k default 0.25 each (CONFIRM). m_k(u) are per-user sensitivity multipliers (default 1,
  set in setup, for example a higher sensory multiplier for a noise-sensitive user).
- f_phys = min(1, physicalActions / 5). f_nov = 1 - min(1, timesCompleted / 5) by default.
- Output in [0,1]. Rank frontier ascending by F; ties broken by lower granularity level then id.
- Explain: return the dominant feature so the app can say why a step was chosen.
- Complexity: O(1) per step, O(|frontier| log |frontier|) to rank.

## 3. Momentum-optimised scheduler
Goal: choose the next step across all active tasks that maximises likelihood of starting.
P_hat(s,u,t) = clamp( (1 - F(s,u)) + alpha*R(u,type) + beta*H(u,hour(t)) - gamma*K(s), 0, 1 )
- R = exponentially weighted success rate over the last n attempts for this task type.
- H = historical start-success rate for this hour-of-day bucket (neutral 0.5 if no data).
- K = decayed count of recent skips and "not now" on this step.
- Defaults (CONFIRM): alpha 0.3, beta 0.2, gamma 0.2, n = 10.
- Selection: argmax P_hat over the union of frontiers of all active tasks. Ties: lower F, then
  oldest task. Use a max-heap keyed by P_hat with lazy updates.
- Not by importance or deadline (as in the proposal). CONFIRM a safety rule: for tasks marked
  time-sensitive (for example medication), when the window is closing the scheduler must still
  surface the lowest-friction first step of that task with gentle wording and may trigger a
  caregiver check-in. Ask the instructor whether this fits the "no fixed importance" claim.
- Complexity: O(log N) per update, O(1) peek, O(N) to rebuild, N = steps in all frontiers.

## 4. Decay-based adaptive re-decomposition
D(s) <- D(s) * exp(-lambda * dt) + 1 on each failed start (timeout, "not now", "make it smaller").
D(s) <- D(s) * rho on each success (0 < rho < 1).
- If D(s) >= theta_split: replace s with its finer sub-DAG C(s). If no authored children exist,
  use the generic split: [stand up or get ready] -> [go to the place] -> [touch the item] -> original step.
- Rewire: predecessors of s -> sources of C(s); sinks of C(s) -> successors of s. Keep the
  result acyclic (validate).
- Coarsen again only after M consecutive successes and D(s) < theta_merge (hysteresis
  prevents oscillation, theta_merge < theta_split).
- Defaults (CONFIRM): lambda such that half-life is 3 days, rho 0.5, theta_split 2.0,
  theta_merge 0.5, M 3.
- Complexity: O(|C(s)| + local edges) per split.

## 5. Streak-based MVT escalation
- Ladder: ordered entry points for a task type, for example make breakfast: open the fridge
  -> wash the vegetables -> saute the vegetables. Level l is the current MVT entry.
- Success = the user completes the MVT at level l. Streak sigma counts consecutive successes.
- If sigma >= N_up (default 3, CONFIRM): l <- min(l + 1, m), sigma <- 0.
- If no success within window W days (default 3, CONFIRM) or consecutive failures >= N_down:
  reset to a smaller, easier entry: l <- max(l - 1, 1) by default, or to level 1 (CONFIRM
  which, the proposal says "resets back down to a smaller, easier first step").
- Never lock out: level 1 is always available. User-facing wording is encouraging, never
  punitive. The streak may be shown positively if the user turns it on.
- Interplay: MVT chooses the entry point (how far into the task). Decay-based
  re-decomposition changes granularity (how small the steps are). Document both on one diagram.
- Complexity: O(1) per event.

## 6. CSP caregiver check-in scheduling (optional)
- Variables: each required check-in c_i (for example morning check-in, task follow-up).
- Domains: discrete time slots (15 minutes) in the planning horizon.
- Hard constraints: inside caregiver availability; outside user's busy blocks (sleep, meals,
  work or school); minimum gap between notifications to the user and to the caregiver;
  maximum check-ins per day for each; ordering constraints (follow-up after its task window).
- Soft constraints: prefer slots where the user's H (hour success rate) is high; spread evenly.
- Solver: AC-3 preprocessing, then backtracking with MRV and forward checking. If
  infeasible, relax soft constraints first, then report which hard constraint blocks it.
- Complexity: worst case exponential in the number of check-ins, practical for small
  instances. Say so, and measure.

## 7. Learning module algorithms (add-on)
Concept DAG per course (basic English, basic maths): nodes are concepts, edges are prerequisites.
- Knowledge state: each concept is KNOWN, UNKNOWN or UNRESOLVED.
- Adaptive diagnostic (no marks): pick the UNRESOLVED concept that resolves the most others
  (weighted by ancestors plus descendants, closest to an even split). Ask 1-2 short items.
  Correct on both: mark the concept and its prerequisites KNOWN. Wrong: mark the concept and
  its dependants UNKNOWN. A single slip is not enough, so require two consistent items (or one
  item plus a quick confirm) before inferring. Stop when resolved or after a short budget.
  Document the assumption (knowing a concept implies knowing its prerequisites) and its limits.
- Outer fringe: UNKNOWN concepts whose prerequisites are all KNOWN. These are taught next.
- Path: topological order of the fringe, ranked by estimated difficulty, with the same
  friction idea applied to lessons. After each lesson a short check updates the state.
  Decay-based re-decomposition applies: repeated struggle yields smaller lessons or a different
  explanation style (audio, simpler words, example first).
- Complexity: topological sort O(V + E); question selection O(V + E) per question with
  precomputed ancestor and descendant counts.

## 8. Required tests and evidence
- Unit and property tests: DAG always acyclic after any sequence of splits; frontier correct;
  F within [0,1]; scheduler never returns a blocked step; MVT never below level 1 or above m;
  decay and hysteresis do not oscillate; CSP output satisfies all hard constraints.
- Scenario tests on 2-3 demo tasks (make breakfast, morning hygiene routine, tidy a room):
  simulate a user who struggles, recovers, then succeeds, and assert the expected sequence.
- Benchmarks on synthetic DAGs (for example 10^2 to 10^5 nodes) to demonstrate the stated
  complexity, with a table or plot for the report.
- A short written correctness argument and complexity summary per algorithm, for the report.
- A CLI demo that prints each decision with its explanation ("chose X because friction 0.12").
