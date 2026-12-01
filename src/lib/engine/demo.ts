import { afterLesson, lessonMoments, openedDoor } from "./learn";
import { noteFormat, type FormatCounts, type Mastery } from "./recommend";
import { act, openToday, view, type TodayState } from "./today";
import type { Task, Topic } from "./types";

/*
 * Demo mode: one simulated week, built by running the real rules (the Today reducer,
 * the lesson rules, the path) on made-up actions. Nothing here is faked or scripted
 * by hand except what the person "does"; every change on screen is the engine's answer.
 * It never touches anyone's saved data.
 */

export type DemoMark = "smaller" | "rise" | "comfortable" | "newSubject" | "drop";

export type DemoFrame = {
  day: string;
  line: string; // the one quiet line of narration
  step: string; // what the Today piece shows
  mastery: Mastery;
  formats: FormatCounts;
  marks: DemoMark[];
};

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const FIRST_DAY = Date.UTC(2026, 0, 5); // a Monday
const isoDay = (n: number) => new Date(FIRST_DAY + n * 86_400_000).toISOString().slice(0, 10);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The week, frame by frame. Uses breakfast and brushing teeth, and the Animal names topic. */
export function demoFrames(allTasks: readonly Task[], topics: readonly Topic[], name = "Sam"): DemoFrame[] {
  const tasks = allTasks.filter((t) => t.id === "breakfast" || t.id === "teeth");
  const frames: DemoFrame[] = [];
  let day = 0;
  let today: TodayState = openToday(undefined, tasks, isoDay(day));
  let mastery: Mastery = {};
  let formats: FormatCounts = {};

  const stepText = () => {
    const v = view(today, tasks);
    return v.kind === "step" ? v.text : v.kind === "finished" ? v.line : "";
  };
  const show = (line: string, marks: DemoMark[] = []) =>
    frames.push({ day: DAYS[day % 7], line, step: stepText(), mastery, formats, marks });
  const newDay = (n: number) => {
    day = n;
    today = openToday(today, tasks, isoDay(day));
  };
  const doStep = () => (today = act(today, "done", tasks, isoDay(day)));
  const level = () => today.steady.breakfast?.level ?? 0;

  show(`First Step offers ${name} one small first step, not a list.`);

  today = act(today, "notNow", tasks, isoDay(day));
  show(`${name} says "not now". First Step offers something else, with no comment.`);

  newDay(1);
  const skipped = stepText();
  today = act(today, "notNow", tasks, isoDay(day));
  show(`"${skipped}" still feels big, so ${name} skips it again.`);

  newDay(2);
  show(`Skipped twice, so it comes back smaller: "${stepText()}".`, ["smaller"]);

  const before = level();
  while (level() === before) doStep();
  show(`${name} does three steps in a row. Next time, breakfast starts a little further along.`, ["rise"]);

  newDay(3);
  show(`Breakfast now starts at "${stepText()}". It trusts the walk to the kitchen comes easily now.`);

  mastery = afterLesson(mastery, "animal-names", lessonMoments(["fits", "fits", "other", "fits"]));
  formats = noteFormat(formats, "listen", true);
  show(`In Learn, four small ideas about animal names. One answer didn't fit, so it got a simpler way. No marks.`);

  newDay(4);
  const was = mastery;
  mastery = afterLesson(mastery, "animal-names", lessonMoments(["fits", "fits", "fits", "fits"]));
  formats = noteFormat(formats, "listen", true);
  show(`Another lesson, and ${name} now knows animal names well. See ${name}'s path below.`, ["comfortable"]);

  const door = openedDoor(topics, was, mastery, "animal-names");
  if (door) {
    show(`A new piece appears on ${name}'s path: ${lower(door.topic.name)}. It offers: "Since you know animal names well, want to see ${lower(door.topic.name)}?"`, [
      "newSubject",
    ]);
  }

  newDay(7);
  show(`A few quiet days. No guilt: today starts one step smaller, at "${stepText()}".`, ["drop"]);

  show("That's First Step: one small step at a time, rules you can read, and no scores anywhere.");
  return frames;
}
