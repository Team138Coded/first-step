import { expect, it } from "vitest";
import { cn } from "@/lib/utils";

it("keeps a custom font size next to a text colour", () => {
  expect(cn("text-step", "text-on-stone-now")).toBe("text-step text-on-stone-now");
  expect(cn("text-body", "text-small")).toBe("text-small");
});
