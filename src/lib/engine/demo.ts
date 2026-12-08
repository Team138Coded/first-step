import { FRESH_MVT, mvtOpen } from "@/core/mvt.ts";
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
  const breakfast = tasks.find((t) => t.id === "breakfast")!;
  /** The step breakfast starts at today, by the MVT rule (moved back after a quiet spell). */
  const breakfastEntry = () => {
    const level = mvtOpen(today.mvt.breakfast ?? FRESH_MVT, isoDay(day), breakfast.steps.length).level;
    return breakfast.steps[level - 1].label;
  };
  const notNow = () => (today = act(today, "notNow", tasks, isoDay(day)));
  /** Say "not now" to whatever else is offered until the skipped task comes back. */
  const backTo = (taskId: string) => {
    for (let n = 0; n < 10 && today.current && today.current.taskId !== taskId; n++) notNow();
  };
  /** Sam does every step offered today. */
  const finishDay = () => {
    for (let n = 0; n < 100; n++) {
      const v = view(today, tasks);
      if (v.kind === "step") today = act(today, "done", tasks, isoDay(day));
      else if (v.kind === "finished") today = act(today, "start", tasks, isoDay(day));
      else return;
    }
  };

  show(`First Step offers ${name} one small first step, not a list.`);

  const skippedTask = today.current!.taskId;
  const skipped = stepText();
  notNow();
  show(`${name} says "not now". First Step offers something else, with no comment.`);

  backTo(skippedTask);
  notNow();
  show(`Later "${skipped}" comes back. It still feels big, so ${name} skips it again.`);

  backTo(skippedTask);
  show(`Skipped twice in one day, so it comes back in smaller pieces: "${stepText()}".`, ["smaller"]);

  finishDay();
  newDay(1);
  finishDay();
  newDay(2);
  finishDay();
  show(`${name} starts breakfast three days in a row. Next time, it starts a little further along.`, ["rise"]);

  newDay(3);
  show(`Breakfast now starts at "${breakfastEntry()}". The first part comes easily now.`);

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
  show(`A few quiet days. No guilt: breakfast starts one step smaller, at "${breakfastEntry()}".`, ["drop"]);

  show("That's First Step: one small step at a time, rules you can read, and no scores anywhere.");
  return frames;
}
