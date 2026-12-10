import { describe, expect, it } from "vitest";
import { effectiveExperience } from "@/experience/mode";

describe("effectiveExperience", () => {
  it("keeps the person's choice when motion is fine", () => {
    expect(effectiveExperience("cinematic", false)).toBe("cinematic");
    expect(effectiveExperience("calm", false)).toBe("calm");
    expect(effectiveExperience("step", false)).toBe("step");
  });

  it("turns Cinematic into Calm when less motion is asked for, with no override", () => {
    expect(effectiveExperience("cinematic", true)).toBe("calm");
  });

  it("keeps Step by step under less motion", () => {
    expect(effectiveExperience("step", true)).toBe("step");
  });
});

