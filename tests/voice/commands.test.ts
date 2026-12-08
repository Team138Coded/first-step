import { describe, expect, it } from "vitest";
import { findSpoken, matchCommand, normalize, optionPhrases, parseCommand } from "@/lib/voice/commands";

describe("matchCommand", () => {
  it.each([
    ["done", "done"],
    ["I did it", "done"],
    ["I did it!", "done"],
    ["Okay, I'm done.", "done"],
    ["next", "done"],
    ["smaller", "smaller"],
    ["Can you make it smaller?", "smaller"],
    ["too hard", "smaller"],
    ["That's too big", "smaller"],
    ["I can't", "smaller"],
    ["again", "again"],
    ["Say it again please", "again"],
    ["another way", "again"],
    ["what", "again"],
    ["read it", "readIt"],
    ["Read it to me", "readIt"],
    ["not now", "notNow"],
    ["Maybe later", "notNow"],
    ["skip", "notNow"],
    ["stop", "stop"],
    ["Stop listening", "stop"],
    ["pause", "stop"],
    ["help", "help"],
    ["What can I say?", "help"],
    ["why this step", "why"],
    ["Why?", "why"],
    ["start", "start"],
    ["Let's go", "start"],
    ["help me make it smaller", "smaller"],
  ])("hears %j as %s", (heard, command) => {
    expect(matchCommand(heard)).toBe(command);
  });

  it("reads curly apostrophes the same as straight ones", () => {
    expect(matchCommand("I’m done")).toBe("done");
    expect(matchCommand("that’s hard")).toBe("smaller");
  });

  it.each(["I didn't do it", "not done yet", "I haven't finished", "I did not do it"])(
    "never takes %j as done",
    (heard) => {
      expect(matchCommand(heard)).not.toBe("done");
    },
  );

  it("never mistakes 'not now' for anything else", () => {
    expect(matchCommand("not now, I'm done")).toBe("notNow");
  });

  it("matches whole words only", () => {
    expect(matchCommand("abandoned")).toBeUndefined();
    expect(matchCommand("ready")).toBeUndefined();
    expect(matchCommand("whatever")).toBeUndefined();
  });

  it("returns undefined for anything else, including silence", () => {
    expect(matchCommand("banana")).toBeUndefined();
    expect(matchCommand("")).toBeUndefined();
    expect(matchCommand("  ...  ")).toBeUndefined();
  });
});

describe("parseCommand", () => {
  it("takes the first guess that is a command", () => {
    expect(parseCommand(["dumb", "done"])).toBe("done");
  });

  it("returns undefined when no guess is a command", () => {
    expect(parseCommand(["banana", "pajamas"])).toBeUndefined();
    expect(parseCommand([])).toBeUndefined();
  });
});

describe("normalize", () => {
  it("lowercases, drops punctuation, and collapses spaces", () => {
    expect(normalize("  Say IT,   again!! ")).toBe("say it again");
  });
});

describe("findSpoken", () => {
  const actions = [
    { id: "sure", say: ["sure", "yes"] },
    { id: "notSure", say: ["not sure", "i'm not sure"] },
    { id: "next", say: ["next", "carry on"] },
  ];

  it("takes the longest phrase heard", () => {
    expect(findSpoken(["I'm not sure"], actions)?.id).toBe("notSure");
    expect(findSpoken(["sure thing"], actions)?.id).toBe("sure");
  });

  it("matches whole words only", () => {
    expect(findSpoken(["nextdoor"], actions)).toBeUndefined();
  });

  it("tries the recogniser's guesses in order", () => {
    expect(findSpoken(["mumble", "carry on please"], actions)?.id).toBe("next");
    expect(findSpoken(["mumble"], actions)).toBeUndefined();
  });
});

describe("optionPhrases", () => {
  it("accepts the label with or without its article", () => {
    expect(optionPhrases("A fish")).toEqual(["a fish", "fish"]);
    expect(optionPhrases("Start")).toEqual(["start"]);
  });
});
