import { expect, it } from "vitest";
import { demoFrames } from "@/lib/engine/demo";
import { tasks, topics } from "./fixtures";

it("demo week matches the recorded frames", () => {
  expect(demoFrames(tasks, topics)).toMatchSnapshot();
});
