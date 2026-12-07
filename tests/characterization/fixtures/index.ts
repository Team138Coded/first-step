/*
 * Frozen copies of src/data as it was at commit 38a3dae. The golden traces read these,
 * so later edits to src/data cannot move a snapshot; only engine changes can.
 */
import type { Bank } from "@/lib/engine/baseline";
import type { Item, Subject, Task, Topic } from "@/lib/engine/types";
import communicationJson from "./items/communication.json";
import digitalJson from "./items/digital.json";
import domainsJson from "./items/domains.json";
import emotionsJson from "./items/emotions.json";
import focusJson from "./items/focus.json";
import numbersJson from "./items/numbers.json";
import readingJson from "./items/reading.json";
import routinesItemsJson from "./items/routines.json";
import routinesJson from "./routines.json";
import tasksJson from "./tasks.json";
import topicsJson from "./topics.json";

export const tasks = tasksJson as Task[];
export const topics = topicsJson as Topic[];
export const routines = routinesJson as Subject;

const items = [routinesItemsJson, focusJson, readingJson, numbersJson, communicationJson, emotionsJson, digitalJson].flat() as Item[];
export const bank: Bank = { domains: (domainsJson as { id: string }[]).map((d) => d.id), items };
