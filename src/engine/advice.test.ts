import { expect, it } from "vitest";
import { readAdvice } from "./advice";

it("uses the note's own words and number", () => {
  expect(readAdvice({ walk_advice: " Brisk walk 20 min\nafter dinner ", walk_minutes: 20, must_not_walk: false, care: "no stairs" })).toEqual({ kind: "walk", words: "Brisk walk 20 min after dinner", minutes: 20, long: false, care: "no stairs" });
});
it("never offers a walk when the note says to rest, even if it also names minutes", () => {
  expect(readAdvice({ walk_advice: "walk 30 min", walk_minutes: 30, must_not_walk: true, care: "Complete bed rest" })).toEqual({ kind: "stop", words: "Complete bed rest" });
});
it("does not invent a number or a plan", () => {
  expect(readAdvice({ walk_advice: "Walk daily", walk_minutes: 0 })).toMatchObject({ kind: "walk", minutes: 0 });
  for (const nothing of [null, undefined, {}, { walk_advice: null, walk_minutes: 15 }, { walk_advice: 7 }]) expect(readAdvice(nothing as never)).toEqual({ kind: "none" });
});
it("keeps one walk between 3 and 30 minutes and says when the note asks for more", () => {
  expect(readAdvice({ walk_advice: "45 min walk", walk_minutes: 45 })).toMatchObject({ minutes: 30, long: true });
  expect(readAdvice({ walk_advice: "walk 1 min", walk_minutes: 1 })).toMatchObject({ minutes: 3, long: false });
});
