import { expect, test } from "vitest";
import { inTongue } from "../engine/tongue";
import { EPISODES, namesTonight } from "./episodes";
import { VOICES, type Lang } from "./languages";

const langs = (Object.keys(VOICES) as Lang[]).filter((l) => l !== "en-IN");

test("every name in tonight's story is written in the walker's own script", () => {
  for (const lang of langs) for (let e = 0; e < EPISODES.length; e++) {
    const names = namesTonight(e, lang);
    expect(names).toHaveLength(["Pinky", "Rao", "Fernandes"].filter((n) => EPISODES[e]!.seed.includes(n)).length);
    for (const n of names) expect(inTongue(n.split(" is ")[1]!, lang)).toBe(true);
  }
});

test("the first evening does not give away the last one", () => {
  expect(namesTonight(0, "hi-IN")).toEqual(["Pinky is पिंकी"]);
  expect(namesTonight(6, "hi-IN")).toHaveLength(3);
});
