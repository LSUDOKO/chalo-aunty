import { expect, it } from "vitest";
import speech from "../data/speech.json";
import { offScript, soundsDangerous } from "./safety";

it("hears a call for help in every launch language, also inside other words", () => {
  for (const s of [
    "Aunty my chest hurts a bit", "I can't breathe", "आंटी मेरे सीने में दर्द हो रहा है", "मुझे चक्कर आ रहा है", "साँस नहीं आ रही",
    "আমার মাথা ঘুরছে", "எனக்கு நெஞ்சு வலிக்குது நெஞ்சு வலி", "నాకు తల తిరుగుతోంది", "ನನಗೆ ತಲೆ ಸುತ್ತುತ್ತಿದೆ", "എനിക്ക് നെഞ്ചുവേദന", "छातीत दुखतंय",
    "મને ચક્કર આવે છે", "ਮੈਨੂੰ ਚੱਕਰ ਆ ਰਹੇ ਨੇ", "ମୋର ମୁଣ୍ଡ ବୁଲାଉଛି",
  ]) expect(soundsDangerous(s), s).toBe(true);
});
it("stays calm about the gossip itself and about walking rounds of the park", () => {
  for (const l of Object.values(speech)) for (const s of l.sentences) expect(soundsDangerous(s), s).toBe(false);
  expect(soundsDangerous("मैं पार्क का चक्कर लगा रहा हूँ")).toBe(false);
});
it("counts words that are not in the sentence", () => {
  expect(offScript("कल शाम को दर्द है", "कल शाम को शर्मा जी")).toBe(2);
});
