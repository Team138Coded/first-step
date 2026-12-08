"use client";

import { useCallback, useSyncExternalStore } from "react";
import { curriculumFor } from "@/data";
import type { DomainLevel } from "@/lib/engine/baseline";
import { WAYS, courseAct, freshCourse, type CourseAction, type CourseState } from "@/lib/engine/course";
import { persisted } from "./persisted";

/** The subjects the learner chose, in the order chosen, and their place in each. */
export type Courses = { version: 1; chosen: string[]; courses: Record<string, CourseState> };

const EMPTY: Courses = { version: 1, chosen: [], courses: {} };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === "string";
const isIndex = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
const isWay = (v: unknown) => (WAYS as readonly unknown[]).includes(v);

function isRun(v: unknown): boolean {
  if (v === null) return true;
  if (!isRecord(v) || !isString(v.lessonId)) return false;
  switch (v.phase) {
    case "listen":
      return true;
    case "try":
      return (
        isWay(v.way) &&
        isIndex(v.item) &&
        Array.isArray(v.attempts) &&
        v.attempts.every((a) => isRecord(a) && typeof a.fits === "boolean" && isWay(a.way)) &&
        (v.note === null || ["fits", "another", "smaller", "example"].includes(v.note as string))
      );
    case "reflect":
      return typeof v.firstTry === "boolean";
    case "checkpoint":
      return isIndex(v.item);
    default:
      return false;
  }
}

/** Trust boundary: localStorage can hold anything. A course in the wrong shape is dropped. */
function isCourse(v: unknown): v is CourseState {
  return (
    isRecord(v) &&
    v.version === 1 &&
    isIndex(v.from) &&
    (v.known === undefined || (Array.isArray(v.known) && v.known.every(isString))) &&
    Array.isArray(v.done) &&
    v.done.every((d) => isRecord(d) && isString(d.lessonId) && (d.how === "learned" || d.how === "skipped") && typeof d.firstTry === "boolean") &&
    (v.stepBack === null || (isRecord(v.stepBack) && isString(v.stepBack.lessonId) && isString(v.stepBack.for))) &&
    isRun(v.run) &&
    (v.last === null ||
      (isRecord(v.last) &&
        isString(v.last.lessonId) &&
        ["learned", "skipped", "checkpointStopped", "steppedBack", "paused"].includes(v.last.kind as string) &&
        (v.last.kind !== "steppedBack" || isString(v.last.to))))
  );
}

function isCourses(v: unknown): v is Courses {
  return (
    isRecord(v) &&
    v.version === 1 &&
    Array.isArray(v.chosen) &&
    v.chosen.every(isString) &&
    isRecord(v.courses) &&
    Object.values(v.courses).every(isCourse)
  );
}

const store = persisted("first-step-courses", isCourses);
const read = () => store.get() ?? EMPTY;

/** The learner's subjects, or undefined during server render. Saved after every action. */
export function useCourses() {
  const state = useSyncExternalStore(store.subscribe, read, () => undefined);

  /** Choose a subject. A new one starts where the baseline placed it; one chosen before keeps its place. */
  const choose = useCallback((subjectId: string, level: DomainLevel) => {
    const now = read();
    const subject = curriculumFor(subjectId);
    if (!subject) return;
    store.set({
      ...now,
      chosen: now.chosen.includes(subjectId) ? now.chosen : [...now.chosen, subjectId],
      courses: { ...now.courses, [subjectId]: now.courses[subjectId] ?? freshCourse(subject, level) },
    });
  }, []);

  const act = useCallback((subjectId: string, action: CourseAction) => {
    const now = read();
    const subject = curriculumFor(subjectId);
    const course = now.courses[subjectId];
    if (!subject || !course) return;
    store.set({ ...now, courses: { ...now.courses, [subjectId]: courseAct(course, action, subject) } });
  }, []);

  return [state, choose, act] as const;
}
