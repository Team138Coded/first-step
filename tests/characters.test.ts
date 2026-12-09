import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CLOTHES, COMFORTS, HAIRS, MOBILITY, SKINS, describe as describeLook, KEEPER_DEFAULT, type Look } from "@/components/characters/person";

// Prompt G: each character file stays under 15 KB; colours come only from the tokens.
const FILES = ["src/components/wren.tsx", "src/components/characters/frame.tsx", "src/components/characters/neighbours.tsx", "src/components/characters/person.tsx"];

describe("character art", () => {
  it.each(FILES)("%s is under 15 KB", (file) => {
    expect(statSync(file).size).toBeLessThan(15 * 1024);
  });
  it.each(FILES)("%s uses no colour but the design tokens", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
  });
});

describe("the Keeper's alt text", () => {
  it("names every layer in plain words, for every option", () => {
    const looks: Look[] = [];
    for (const skin of SKINS) for (const hair of HAIRS) for (const mobility of MOBILITY) for (const comfort of COMFORTS)
      looks.push({ ...KEEPER_DEFAULT, skin, hair, mobility, comfort, clothes: CLOTHES[looks.length % CLOTHES.length], glasses: looks.length % 2 === 0, hearingAid: looks.length % 3 === 0 });
    for (const look of looks) {
      const text = describeLook(look);
      expect(text).toMatch(/^A person with .+ and .+, in a .+ jumper\.$/);
      expect(text).not.toMatch(/undefined|\d/);
      if (look.glasses) expect(text).toContain("glasses");
      if (look.hearingAid) expect(text).toContain("a hearing aid");
      if (look.mobility !== "none") expect(text).toContain(look.mobility);
    }
  });
});
