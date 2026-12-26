import { describe, expect, it } from "vitest";
import type { Reading } from "./engine/breath";
import { Danger, calibrate, minuteTest, timeIn, walk, type Beat, type Heard, type Io, type Screen } from "./flow";

const sentence = "कल शाम को शर्मा जी की बेटी नई लाल गाड़ी में बैठकर बाज़ार गई और जलेबी लेकर आई";
const plan = { index: 0, sentence, limit: 2.4 };
function heard(gaps: Record<number, number> = {}, keep = 99): Heard {
  let t = 0;
  const words = sentence.split(" ").slice(0, keep).map((text, i) => { const start = t, end = t + 0.35; t = end + (gaps[i] ?? 0.03); return { text, start, end }; });
  return { transcript: words.map((w) => w.text).join(" "), words, danger: false };
}
function world(answers: (Heard | null | Error)[], gossipSays = "अच्छा") {
  let clock = 0;
  const played: string[] = [], shown: Screen[] = [], beats: Beat[] = [];
  const io: Io = {
    play: async (c) => { played.push(c); clock += 5000; },
    speak: async () => { clock += 8000; },
    record: async (kind) => { clock += 7000; return kind === "chat" || answers[0] === null ? (answers[0] === null && answers.shift(), null) : new Blob(["x"]); },
    listen: async () => { const a = answers.length > 1 ? answers.shift()! : answers[0]!; if (a instanceof Error) throw a; return a!; },
    gossip: async (_said, _before, beat) => { beats.push(beat); return { text: gossipSays, audio: "" }; },
    wait: async (ms) => { clock += ms; },
    now: () => clock,
    show: (s) => { shown.push(s); },
  };
  return { io, played, shown, beats };
}

describe("the one minute test", () => {
  it("compares after with rest, and tells you what it means", async () => {
    const w = world([heard(), heard(), heard({ 3: 0.6, 7: 0.6, 12: 0.5 })]);
    const r = await minuteTest(w.io, plan);
    expect(r?.reading).toMatchObject({ ok: true, zone: "hard" });
    expect(w.played.at(-1)).toBe("hard");
    expect(w.shown.filter((s) => s.mode === "jacks")).toHaveLength(30);
  });
  it("gives no verdict when it could not hear, after one retry", async () => {
    const w = world([heard(), heard(), heard({}, 11), heard({}, 11)]);
    expect((await minuteTest(w.io, plan))?.reading).toBeNull();
    expect(w.played).toContain("unclear");
    expect(w.played).not.toContain("easy");
  });
  it("replays the sentence before every take", async () => {
    const w = world([heard()]);
    await calibrate(w.io, plan);
    expect(w.played).toEqual(["rest", "s0", "again", "s0"]);
  });
  it("tries again after silence or a network error", async () => {
    const w = world([null, heard(), new Error("offline"), heard()]);
    expect(await calibrate(w.io, plan)).not.toBeNull();
  });
  it("stops everything on danger", async () => {
    const w = world([{ ...heard(), danger: true }]);
    await expect(minuteTest(w.io, plan)).rejects.toBeInstanceOf(Danger);
  });
});
describe("a walk", () => {
  it("checks the breath every couple of minutes and credits the time", async () => {
    const w = world([heard(), heard(), heard({ 8: 0.6 })]);
    const base = (await calibrate(w.io, plan))!;
    const r = await walk(w.io, plan, base, 10, "", () => {});
    expect(r.checks.length).toBeGreaterThanOrEqual(3);
    expect(r.right).toBeCloseTo(r.checks.at(-1)!.at);
    expect(r.last).toBe("अच्छा");
    expect(w.played.at(-1)).toBe("done");
  });
  it("asks for more speed twice at most", async () => {
    const w = world([heard()]);
    const base = (await calibrate(w.io, plan))!;
    await walk(w.io, plan, base, 10, "", () => {});
    expect(w.played.filter((c) => c === "easy")).toHaveLength(2);
    expect(w.played).toContain("enough");
  });
  it("reports progress, so a walk ended early still counts", async () => {
    const w = world([heard(), heard(), heard({ 8: 0.6 })]), seen: number[] = [];
    await walk(w.io, plan, (await calibrate(w.io, plan))!, 6, "", (s) => seen.push(s.checks.length));
    expect(seen.at(-1)).toBeGreaterThanOrEqual(2);
  });
  it("tells one episode: opens it once and ends on a cliffhanger", async () => {
    const w = world([heard()]);
    await walk(w.io, plan, (await calibrate(w.io, plan))!, 5, "", () => {});
    expect(w.beats[0]).toBe("open");
    expect(w.beats.at(-1)).toBe("cliff");
    expect(w.beats.filter((b) => b !== "middle")).toHaveLength(2);
  });
  it("gives an unclear stretch to no zone", () => {
    const right: Reading = { ok: true, zone: "right", breaks: [], seconds: 5, coverage: 1 };
    expect(timeIn("right", [{ at: 60, reading: right }, { at: 160, reading: null }, { at: 200, reading: right }])).toBe(100);
  });
});
