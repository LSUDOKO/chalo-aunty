import { expect, it } from "vitest";
import type { Lang } from "../data/languages";
import notes from "../data/notes.json";
import speech from "../data/speech.json";
import words from "../data/words.json";
import { inTongue } from "./tongue";

it("refuses Hindi written in English letters", () => {
  expect(inTongue("Aaj raat woh mota santari billi Mr Rao ke band flat mein se marigold ki mala gale mein daal ke baahar aayi. Ab main baaki kal bataungi, aaj bahut thak gayi hoon.", "en-IN")).toBe(false);
  expect(inTongue("Arre, that fat orange cat walked out of Mr Rao's locked flat wearing marigolds. Now what does he have to say?", "en-IN")).toBe(true);
  expect(inTongue("Aaj raat kya hua suno", "hi-IN")).toBe(false);
});
it("knows its own lines, notes and buttons in every language", () => {
  for (const [lang, s] of Object.entries(speech)) for (const t of [...s.sentences, ...Object.values(s.lines)]) expect(inTongue(t, lang as Lang), t).toBe(true);
  for (const [lang, n] of Object.entries(notes)) expect(inTongue(Object.values(n).join(" "), lang as Lang), lang).toBe(true);
});
it("has no letters from another Indian script in the notes or buttons", () => {
  const scripts: Record<string, string> = { "hi-IN": "Devanagari", "mr-IN": "Devanagari", "bn-IN": "Bengali", "ta-IN": "Tamil", "te-IN": "Telugu", "kn-IN": "Kannada", "ml-IN": "Malayalam", "gu-IN": "Gujarati", "pa-IN": "Gurmukhi", "od-IN": "Oriya" };
  for (const [lang, script] of Object.entries(scripts)) {
    const stray = [...Object.values(words[lang as keyof typeof words]), ...Object.values(notes[lang as keyof typeof notes])].filter((t) => [...(t.match(/\p{L}/gu) ?? [])].some((c) => !new RegExp(`[\\p{Script=${script}}\\p{Script=Latin}]`, "u").test(c)));
    expect(stray, lang).toEqual([]);
  }
});
