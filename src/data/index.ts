import type { Bank } from "@/lib/engine/baseline";
import type { Check, Item, Subject, Task, Topic } from "@/lib/engine/types";
import numbersCurriculumJson from "./curriculum/numbers.json";
import readingCurriculumJson from "./curriculum/reading.json";
import routinesCurriculumJson from "./curriculum/routines.json";
import communicationJson from "./items/communication.json";
import digitalJson from "./items/digital.json";
import domainsJson from "./items/domains.json";
import emotionsJson from "./items/emotions.json";
import focusJson from "./items/focus.json";
import numbersJson from "./items/numbers.json";
import readingJson from "./items/reading.json";
import routinesJson from "./items/routines.json";
import tasksJson from "./tasks.json";
import topicsJson from "./topics.json";
import warmupJson from "./warmup.json";

// JSON imports widen string unions to `string`; tests/data.test.ts checks the real shape.
export const tasks = tasksJson as Task[];
export const topics = topicsJson as Topic[];

/** "Getting to know you": a few playful questions, one per subject. Never called a test. */
export const warmup = warmupJson as (Check & { topicId: string })[];

/** The baseline's domains, in the order they are asked. The proposed set, not yet confirmed (open question Q13). */
export const baselineDomains = domainsJson as { id: string; name: string }[];

/**
 * Baseline questions, five per domain at difficulties 1 to 5. SAMPLE ONLY: written to
 * exercise the adaptive baseline, not reviewed by a specialist.
 */
export const baselineItems = [routinesJson, focusJson, readingJson, numbersJson, communicationJson, emotionsJson, digitalJson].flat() as Item[];

export const baselineBank: Bank = { domains: baselineDomains.map((d) => d.id), items: baselineItems };

/**
 * Written curricula, one per subject that has lessons so far. SAMPLE ONLY: written to
 * show how lessons work, not reviewed by an educator. Which subject comes first was
 * not confirmed (open question Q13). Basic maths (numbers) and Basic English (reading) are
 * concept graphs: each lesson is a concept, and its `needs` are its prerequisites.
 */
export const curricula = [routinesCurriculumJson, numbersCurriculumJson, readingCurriculumJson] as Subject[];

export const curriculumFor = (subjectId: string): Subject | undefined => curricula.find((c) => c.id === subjectId);
