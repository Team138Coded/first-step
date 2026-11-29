import type { Task, Topic } from "@/lib/engine/types";
import tasksJson from "./tasks.json";
import topicsJson from "./topics.json";

// JSON imports widen string unions to `string`; tests/data.test.ts checks the real shape.
export const tasks = tasksJson as Task[];
export const topics = topicsJson as Topic[];
