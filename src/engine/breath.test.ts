import { describe, expect, it } from "vitest";
import speech from "../data/speech.json";
import after from "./fixtures/after.json";
import sitting from "./fixtures/rest.json";
import { baseline, compare, nudge, readTake, tokens, type Word } from "./breath";

const S = "कल शाम को शर्मा जी की बेटी नई लाल गाड़ी में बैठकर बाज़ार गई और जलेबी लेकर आई";
/** Speaks the sentence at 0.35 s a word with the given silence after chosen words. */
function say(gaps: Record<number, number> = {}, text = S): Word[] {
  let t = 0.2;
  return text.split(" ").map((w, i) => {
    const start = t, end = t + 0.35;
    t = end + (gaps[i] ?? 0.03);
    return { text: w, start, end };
  });
}
const rest = readTake(S, say());

describe("breath engine", () => {
  it("finds no breaks when the sentence sounds like it did at rest", () => {
    expect(compare(rest, readTake(S, say()))).toMatchObject({ ok: true, zone: "easy", breaks: [] });
  });
  it("puts each break after the word where the voice stopped", () => {
    const r = compare(rest, readTake(S, say({ 5: 0.6 })));
    expect(r).toMatchObject({ ok: true, zone: "right" });
    expect(r.ok && r.breaks.map((b) => b.after)).toEqual([5]);
  });
  it("calls a sentence in many pieces too hard", () => {
    expect(compare(rest, readTake(S, say({ 3: 0.5, 7: 0.5, 11: 0.5 })))).toMatchObject({ zone: "hard" });
  });
  it("ignores a pause the speaker also makes at rest", () => {
    const pausing = readTake(S, say({ 13: 0.4 }));
    expect(compare(pausing, readTake(S, say({ 13: 0.45 })))).toMatchObject({ zone: "easy" });
  });
  it("asks again instead of guessing when little of the sentence was heard", () => {
    expect(compare(rest, readTake(S, say().slice(0, 6)))).toMatchObject({ ok: false });
    expect(compare(rest, readTake(S, []))).toMatchObject({ ok: false });
  });
  it("never says walk faster to someone who ran out of air before the end", () => {
    for (const heard of [10, 12, 14]) expect(compare(rest, readTake(S, say().slice(0, heard)))).toMatchObject({ ok: false });
  });
  it("does not turn a word Saaras dropped into a breath", () => {
    const w = say(); w.splice(9, 1);
    const r = compare(rest, readTake(S, w));
    expect(r.ok && r.breaks).toEqual([]);
  });
  it("takes the longest natural pause from several resting takes", () => {
    const base = baseline([readTake(S, say()), readTake(S, say({ 6: 0.45 })), readTake(S, say({ 13: 0.4 }))]);
    expect(compare(base, readTake(S, say({ 6: 0.45, 13: 0.4 })))).toMatchObject({ zone: "easy" });
  });
  it("does not accept a different sentence", () => {
    expect(compare(rest, readTake(S, say({}, "यह तो बिल्कुल अलग वाक्य है भाई साहब सुनो ज़रा")))).toMatchObject({ ok: false });
  });
  it("keeps the break in place when a word is misheard, added or has no time", () => {
    const w = say({ 8: 0.7 });
    w[2] = { ...w[2]!, text: "का" };
    w[4] = { ...w[4]!, start: null, end: null };
    w.splice(6, 0, { text: "मतलब", start: w[5]!.end! + 0.001, end: w[5]!.end! + 0.02 });
    const r = compare(rest, readTake(S, w));
    expect(r.ok && r.breaks.map((b) => b.after)).toEqual([8]);
  });
  it("splits words the same way for apostrophes and Indian vowel signs", () => {
    expect(tokens("Neighbour's cat, ran!")).toEqual(["neighbours", "cat", "ran"]);
    expect(tokens("गाड़ी में।")).toEqual(["गाड़ी", "में"]);
  });
  it("keeps the personal limit in bounds", () => {
    let l = 2.5;
    for (let i = 0; i < 9; i++) l = nudge(l, "harder");
    expect(l).toBe(1.2);
  });
  it("finds a breath that Saaras hid inside a stretched word (real API output)", () => {
    const s = speech["hi-IN"].sentences[0]!;
    const r = compare(readTake(s, sitting.words), readTake(s, after.words));
    expect(r.ok && r.breaks.map((b) => b.after)).toEqual([4, 9, 14, 19]);
    r.ok && r.breaks.forEach((b) => expect(b.seconds).toBeGreaterThan(0.45));
  });
  it("does not tell someone who stopped partway to stay at that speed", () => {
    expect(compare(rest, readTake(S, say({ 5: 0.6 }).slice(0, 13)))).toMatchObject({ ok: false });
    expect(compare(rest, readTake(S, say({ 3: 0.6, 6: 0.6, 9: 0.6 }).slice(0, 13)))).toMatchObject({ zone: "hard" });
  });
  it("does not call two breaths too hard just because the speaker is quick", () => {
    const quick = (gaps?: Record<number, number>) => readTake(S, say(gaps).map((w) => ({ ...w, start: w.start! * 0.9, end: w.end! * 0.9 })));
    expect(compare(quick(), quick({ 5: 0.6, 11: 0.6 }))).toMatchObject({ zone: "right" });
  });
  it("does not call slow, even speech breathless", () => {
    const slow = say().map((w) => ({ ...w, start: w.start! * 1.4, end: w.end! * 1.4 }));
    expect(compare(rest, readTake(S, slow))).toMatchObject({ zone: "easy" });
  });
});
