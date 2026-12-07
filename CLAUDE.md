# First Step: project rules for Claude Code

## Files and which wins (read all four before any work)
1. ALGORITHMS.md: the full project brief (from the course proposal) and the algorithm specs.
2. PRODUCT.md: behaviour, modes, accessibility, build phases.
3. DESIGN.md: theme, components, screens, audio, and the required story. Visual and narrative only.
If two files disagree, the earlier one wins. Items marked CONFIRM are decided by the owners:
ask, never guess. No other document is needed.

## What this is
A Design & Analysis of Algorithms course project: an audio-first task-initiation assistant
(break tasks into tiny steps, surface the easiest first, adapt over time) plus a learning
add-on (no-marks baseline, then adaptive, progressively harder courses). It needs a working
prototype for a semester demo and evidence (tests, complexity, benchmarks) for a report.

## Existing code: preserve what works
- A working app may already exist in this folder. Do not start from scratch.
- Never delete, rewrite or move working code without my approval. Prefer small edits and adapting
  what is there over replacing it. Work on the git branch `restructure`, commit in small steps,
  and never touch the main branch.
- Before changing any existing behaviour, write characterization tests that capture what it does
  now. After the change, they must still pass unless I approved a behaviour change.
- Keep a MIGRATION_PLAN.md table: each existing file or feature, its verdict (KEEP, ADAPT, REPLACE,
  DELETE), the reason, and the spec it maps to. Update it as you go.
- If existing code already implements an algorithm, map it to ALGORITHMS.md, keep what matches,
  fix what differs, and add what is missing.

## Rules
- Core algorithms live in src/core/ as a pure TypeScript library with no UI imports, with unit
  tests, documented complexity and a CLI demo. Build and test them before the UI.
- Core logic is deterministic and rule-based. No machine learning in the core.
- Audio-first, never audio-only. Voice is default; text and touch are always available.
- If a screen reader is running, do not auto-speak with the app's own voice.
- Motivate and encourage; never punish or lock out. A broken streak lowers the entry point
  kindly and is never shown as a loss.
- The learning baseline has no marks. Show only plain words, never scores.
- The story in DESIGN.md is required and must appear in the product at the moments listed
  there. Functional screens stay literal and plain; the story never hides instructions.
- Use the exact tokens, contrast rules and components in DESIGN.md. No ad-hoc colours.
- No medical, medication or safety-critical instructions in the prototype.
- No clinical, educational or neuroscience claims in UI or copy.
- All task steps, lessons, concept graphs and story text are clearly marked sample content until
  a specialist or teacher reviews them.
- Never spend image, video or generation credits without my explicit approval of the exact batch.

## Skills (if installed)
Use ui-ux-pro-max for design-system and component craft, taste-skill as a critique pass on each
finished screen, and humanizer on copy YOU write (never on copy I supply). DESIGN.md wins over
any skill default (fonts, palette, layouts, card grids, gradients). If a skill is not available,
say so and continue; never pretend to have used it.

## Working method
- Plan first and wait for my approval, then build one phase at a time and stop after each.
- Before reporting done: run build, lint and tests, and state exactly what you verified.
- After each UI phase: screenshots at 375 and 1280 px, a contrast report, and keyboard and
  screen-reader checks, as DESIGN.md section 13 says.
