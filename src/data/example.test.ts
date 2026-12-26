import { expect, it } from "vitest";
import { compare, readTake, type Word } from "../engine/breath";
import heard from "./example.json";
import speech from "./speech.json";
import words from "./words.json";
import { EN } from "./words";

// Real Sarvam responses to the example clips. Each has four breaths cut into it.
it.each(Object.entries(heard as Record<string, Record<"rest" | "after", Word[]>>))("%s: the example falls apart and the whole take does not", (lang, h) => {
  const text = speech[lang as keyof typeof speech].sentences[0]!, rest = readTake(text, h.rest);
  const after = compare(rest, readTake(text, h.after)), again = compare(rest, rest);
  expect(after.ok && [after.zone, after.breaks.length]).toEqual(["hard", 4]);
  expect(again.ok && again.zone).toBe("easy");
});

it.each(Object.entries(words))("%s: every string is there with its placeholders", (_, w) => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const [k, en] of Object.entries(EN)) expect(holes(w[k as keyof typeof w] ?? ""), k).toEqual(holes(en));
  expect(Object.entries(EN).filter(([k, en]) => w[k as keyof typeof w] === en).map(([k]) => k), "left in English").toEqual([]);
  expect(w.call).toContain("112");
});

it("still sees the breath beside a word Saaras split in two", () => {
  const text = speech["hi-IN"].sentences[0]!, h = (heard as unknown as Record<string, Record<"rest" | "after", Word[]>>)["hi-IN"]!;
  const split = h.rest.findIndex((w) => w.text === "गर्मा");
  expect(split).toBeGreaterThan(0);
  const late = h.rest.map((w, i) => (i < split ? w : { ...w, start: w.start! + 0.7, end: w.end! + 0.7 }));
  const r = compare(readTake(text, h.rest), readTake(text, late));
  expect(r.ok && r.breaks.length).toBe(1);
});
