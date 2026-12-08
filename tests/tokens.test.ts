import { describe, expect, it } from "vitest";
import { rows } from "../scripts/contrast.ts";

// Every DESIGN.md colour pair, in light, dark and high contrast, read from the real CSS.
describe("colour tokens", () => {
  it.each(rows().map((r) => [r.mode, r.fg, r.bg, r.min, r.ratio] as const))(
    "%s: --%s on --%s reaches %s:1",
    (_mode, _fg, _bg, min, ratio) => {
      expect(ratio).toBeGreaterThanOrEqual(min);
    },
  );
});
