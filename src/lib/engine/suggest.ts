import { LEVEL_REASONS, type DomainLevel, type DomainProfile } from "./baseline";

/*
 * The recommendation: up to three subjects, each with one plain reason. A rule, not a
 * model, so every suggestion can be explained in one sentence. Suggestions are never
 * locks: every subject can be opened.
 *
 * shortcut: the order below is a first guess at what fits best (some footing and room
 * to grow first, already comfortable last); change it once an educator has a view.
 */

/** Which levels are suggested first. */
export const SUGGEST_ORDER: readonly DomainLevel[] = ["building", "confident", "starting", "ready"];
export const SUGGESTIONS = 3;

export type Suggestion = { subjectId: string; level: DomainLevel; reason: string };

/** The top suggestions, in order. Ties keep the baseline's domain order. */
export function suggest(profile: readonly DomainProfile[], count = SUGGESTIONS): Suggestion[] {
  return profile
    .map((d, at) => ({ d, at }))
    .sort((a, b) => SUGGEST_ORDER.indexOf(a.d.level) - SUGGEST_ORDER.indexOf(b.d.level) || a.at - b.at)
    .slice(0, count)
    .map(({ d }) => ({ subjectId: d.domain, level: d.level, reason: LEVEL_REASONS[d.level] }));
}
