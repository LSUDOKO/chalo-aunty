import type { Lang } from "../data/languages";

const SCRIPT: Record<Lang, string> = {
  "hi-IN": "Devanagari", "mr-IN": "Devanagari", "bn-IN": "Bengali", "ta-IN": "Tamil", "te-IN": "Telugu", "kn-IN": "Kannada",
  "ml-IN": "Malayalam", "gu-IN": "Gujarati", "pa-IN": "Gurmukhi", "od-IN": "Oriya", "en-IN": "Latin",
};
const ENGLISH = new Set("the a an and is was are were in to of he she it you i that my his her they for on at with but not this what who have has had do did will your down now there so all me we be let let's come much very just know tell about from out up been when how".split(" "));

/** Is this really in the language we asked for? Asked for English, the model sometimes writes Hindi in Latin letters. */
export function inTongue(text: string, lang: Lang): boolean {
  const letters = text.match(/\p{L}/gu) ?? [], own = new RegExp(`\\p{Script=${SCRIPT[lang]}}`, "u");
  if (!letters.length || letters.filter((c) => own.test(c)).length < letters.length * 0.7) return false;
  if (lang !== "en-IN") return true;
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  return words.filter((w) => ENGLISH.has(w)).length >= words.length * 0.2;
}
