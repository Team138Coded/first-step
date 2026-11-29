import type { Check, Task, Topic } from "@/lib/engine/types";
import tasksJson from "./tasks.json";
import topicsJson from "./topics.json";
import warmupJson from "./warmup.json";

// JSON imports widen string unions to `string`; tests/data.test.ts checks the real shape.
export const tasks = tasksJson as Task[];
export const topics = topicsJson as Topic[];

/** "Getting to know you": a few playful questions, one per subject. Never called a test. */
export const warmup = warmupJson as (Check & { topicId: string })[];
