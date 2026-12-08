import { planLesson } from "./learn";
import { isComfortable } from "./mastery";
import type { FormatCounts, Mastery } from "./recommend";
import { missedDays } from "./steady";
import type { TodayState } from "./today";
import type { Format, Task, Topic } from "./types";

/*
 * The caregiver view in plain sentences. Every rule here turns hidden numbers into a
 * few honest words: no counts, no percentages, no scores, no digits at all. It says
 * how things are going, never how someone is doing against a target.
 */

type Who = { name: string; has: string; hasnt: string; starts: string; knows: string; is: string; seems: string };

/** A name if we have one; otherwise "they", with verbs that agree. */
function who(name?: string): Who {
  const n = name?.trim();
  return n
    ? { name: n, has: "has", hasnt: "hasn't", starts: "starts", knows: "knows", is: "is", seems: "seems" }
    : { name: "They", has: "have", hasnt: "haven't", starts: "start", knows: "know", is: "are", seems: "seem" };
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "a, b and c". When a name has its own "and" (Sun and rain), a comma keeps the list readable. */
function join(items: string[]): string {
  if (items.length < 2) return items.join("");
  const last = items.some((i) => i.includes(" and ")) ? ", and " : " and ";
  return `${items.slice(0, -1).join(", ")}${last}${items.at(-1)}`;
}

const FORMAT_WORDS: Record<Format, string> = {
  story: "stories",
  listen: "listening along",
  picture: "pictures in words",
  game: "little games",
};

/** How often, in words: most days, some days, once, or not this week. */
function howOften(days: readonly string[], today: string): "most" | "some" | "once" | "none" {
  const thisWeek = days.filter((d) => missedDays(d, today) < 6 && d <= today).length;
  if (thisWeek >= 5) return "most";
  if (thisWeek >= 2) return "some";
  return thisWeek === 1 ? "once" : "none";
}

/** Sentences about everyday tasks. */
export function todaySentences(state: TodayState | undefined, tasks: readonly Task[], today: string, name?: string): string[] {
  const w = who(name);
  const history = state?.history ?? {};
  if (!state || Object.values(history).every((days) => days.length === 0)) {
    return [`Nothing here yet. Once ${w.name === "They" ? "they" : w.name} ${w.starts} a step, you'll see how it's going here.`];
  }

  const lines: string[] = [];
  for (const task of tasks) {
    const days = history[task.id] ?? [];
    if (days.length === 0) continue;
    const often = howOften(days, today);
    if (often === "most") lines.push(`${w.name} ${w.has} started ${task.activity} most days this week.`);
    else if (often === "some") lines.push(`${w.name} ${w.has} started ${task.activity} on some days this week.`);
    else if (often === "once") lines.push(`${w.name} started ${task.activity} once this week.`);
    else lines.push(`${upper(task.activity)} hasn't come up this week. It will start small next time.`);

    if ((state.mvt[task.id]?.level ?? 1) > 1) {
      lines.push(`${upper(task.activity)} is getting easier: First Step now starts a little further along.`);
    }
    for (const step of task.steps) {
      if (state.splits[task.id]?.includes(step.id)) {
        lines.push(`"${step.label}" has felt big lately, so it comes in smaller pieces now.`);
      }
    }
  }
  return lines;
}

/** Sentences about learning. */
export function learnSentences(
  topics: readonly Topic[],
  mastery: Mastery,
  formats: FormatCounts,
  name?: string,
): string[] {
  const w = who(name);
  const known = (t: Topic) => mastery[t.id] ?? 0;
  const comfortable = topics.filter((t) => isComfortable(known(t)));
  const growing = topics.filter((t) => known(t) > 0 && !isComfortable(known(t)));
  if (comfortable.length === 0 && growing.length === 0) return [`${w.name} ${w.hasnt} started learning yet.`];

  const lines: string[] = [];
  if (comfortable.length > 0) {
    lines.push(`${w.name} ${w.knows} ${join(comfortable.map((t) => lower(t.name)))} well.`);
  }
  if (growing.length > 0) {
    lines.push(`${w.name} ${w.is} getting to know ${join(growing.map((t) => lower(t.name)))}.`);
  }
  const next = planLesson(topics, mastery, formats);
  if (next) lines.push(`Next up is ${lower(topics.find((t) => t.id === next.topicId)!.name)}.`);

  const [top, count] = (Object.entries(formats) as [Format, number][]).sort((a, b) => b[1] - a[1])[0] ?? [];
  if (top && count >= 2) lines.push(`${w.name} ${w.seems} to like learning through ${FORMAT_WORDS[top]} best.`);
  return lines;
}
