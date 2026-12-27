import { baseline, compare, readTake, usable, type Reading, type Take, type Word, type Zone } from "./engine/breath";

export type Heard = { transcript: string; words: Word[]; danger: boolean };
export type Gossip = { danger: true } | { danger?: false; text: string; audio: string; /** The meaning, when asked for. */ english?: string | null };
/** Where we are in tonight's episode. */
export type Beat = "open" | "middle" | "cliff";
export type Line = "greet" | "rest" | "again" | "jacks" | "easy" | "enough" | "right" | "hard" | "unclear" | "stop" | "done";
export type Mode = "aunty" | "you" | "thinking" | "quiet" | "jacks";
export type Screen = { mode: Mode; line?: Line; text?: string; english?: string | null; sentence?: boolean; take?: number; seconds?: number; note?: string };

/** Everything that touches the world, so the walk itself can be tested without a mic or a network. */
export type Io = {
  play(clip: Line | `s${number}`): Promise<void>;
  speak(mp3: string): Promise<void>;
  record(kind: "sentence" | "chat"): Promise<Blob | null>;
  listen(wav: Blob, sentence?: number): Promise<Heard>;
  gossip(said: string, before: string, beat: Beat): Promise<Gossip>;
  wait(ms: number): Promise<void>;
  now(): number;
  show(s: Screen): void;
};
export type Plan = { index: number; sentence: string; limit: number };
export type Check = { at: number; reading: Reading | null };
export type Walk = { seconds: number; checks: Check[]; right: number; last: string; english?: string | null };

/** The walker said something worrying. Everything stops. */
export class Danger extends Error {}

export const JACKS_SECONDS = 30;
const TRIES = 2;
const FIRST_CHECK = 75_000;
const CHECK_EVERY = 110_000;
const QUIET = 14_000;
/** Aunty asks for more speed this often in one walk, then leaves it to you. Not everyone's breath breaks at a brisk walk. */
const PUSHES = 2;
/** With this little time left, Aunty stops at the most interesting moment. */
const CLIFF = 45_000;

/** Aunty says the sentence, you say it back. The sentence is always replayed, so we never test memory. */
async function ask(io: Io, plan: Plan, lead: Line, accept: (t: Take) => boolean, take?: number): Promise<Take | null> {
  let note: string | undefined;
  for (let i = 0; i < TRIES; i++) {
    const line = i ? "unclear" : lead;
    io.show({ mode: "aunty", line, take, note });
    await io.play(line);
    io.show({ mode: "aunty", sentence: true, take });
    await io.play(`s${plan.index}`);
    io.show({ mode: "you", sentence: true, take });
    const wav = await io.record("sentence");
    if (!wav) { note = "I did not hear anything."; continue; }
    io.show({ mode: "thinking", sentence: true, take });
    try {
      const heard = await io.listen(wav, plan.index);
      if (heard.danger) throw new Danger();
      const t = readTake(plan.sentence, heard.words);
      if (accept(t)) return t;
      note = `I caught ${Math.round(t.coverage * 100)}% of the sentence.`;
    } catch (e) {
      if (e instanceof Danger || (e as Error).name === "AbortError") throw e;
      note = (e as Error).message;
    }
  }
  return null;
}

/** Two clean takes sitting down become your own normal. */
export async function calibrate(io: Io, plan: Plan): Promise<Take | null> {
  const takes: Take[] = [];
  for (const lead of ["rest", "again"] as const) {
    const t = await ask(io, plan, lead, usable, takes.length + 1);
    if (!t) return null;
    takes.push(t);
  }
  return baseline(takes);
}

export async function check(io: Io, plan: Plan, base: Take, pushes = 0): Promise<Reading | null> {
  const t = await ask(io, plan, "again", (x) => compare(base, x, plan.limit).ok);
  if (!t) return null;
  const reading = compare(base, t, plan.limit);
  if (reading.ok) {
    const line = reading.zone === "easy" && pushes >= PUSHES ? "enough" : reading.zone;
    io.show({ mode: "aunty", line });
    await io.play(line);
  }
  return reading;
}

export async function minuteTest(io: Io, plan: Plan): Promise<{ base: Take; reading: Reading | null } | null> {
  const base = await calibrate(io, plan);
  if (!base) return null;
  io.show({ mode: "aunty", line: "jacks" });
  await io.play("jacks");
  for (let s = JACKS_SECONDS; s > 0; s--) {
    io.show({ mode: "jacks", seconds: s });
    await io.wait(1000);
  }
  return { base, reading: await check(io, plan, base) };
}

export async function walk(io: Io, plan: Plan, base: Take, minutes: number, before: string, onProgress: (soFar: Walk) => void): Promise<Walk> {
  const start = io.now(), end = start + minutes * 60_000;
  const checks: Check[] = [];
  let last = before, english: string | null | undefined, said = "", beat: Beat = "open", failures = 0, nextCheck = start + FIRST_CHECK;
  const soFar = (): Walk => ({ seconds: (io.now() - start) / 1000, checks: [...checks], right: timeIn("right", checks), last, english });
  io.show({ mode: "aunty", line: "greet" });
  await io.play("greet");
  while (io.now() < end) {
    if (io.now() >= nextCheck) {
      const pushes = checks.filter((c) => c.reading?.ok && c.reading.zone === "easy").length;
      checks.push({ at: (io.now() - start) / 1000, reading: await check(io, plan, base, pushes) });
      nextCheck = io.now() + CHECK_EVERY;
    } else {
      try {
        io.show({ mode: "thinking" });
        if (beat === "middle" && end - io.now() < CLIFF) beat = "cliff";
        const g = await io.gossip(said, last, beat);
        if (g.danger) throw new Danger();
        last = g.text;
        english = g.english;
        io.show({ mode: "aunty", text: g.text, english });
        await io.speak(g.audio);
        if (beat === "cliff") { // leave it hanging, and walk the last few steps in peace
          io.show({ mode: "quiet" });
          await io.wait(Math.max(0, end - io.now()));
          break;
        }
        beat = "middle";
        io.show({ mode: "you" });
        const wav = await io.record("chat");
        said = "";
        if (wav) {
          io.show({ mode: "thinking" });
          const heard = await io.listen(wav);
          if (heard.danger) throw new Danger();
          said = heard.transcript;
        }
        failures = 0;
      } catch (e) {
        if (e instanceof Danger || (e as Error).name === "AbortError" || ++failures >= 3) throw e;
        io.show({ mode: "quiet", note: (e as Error).message });
        await io.wait(5000);
      }
    }
    onProgress(soFar());
    if (!said) { // nobody is mid-conversation, so just walk for a bit
      io.show({ mode: "quiet" });
      await io.wait(Math.max(0, Math.min(QUIET, end - io.now())));
    }
  }
  io.show({ mode: "aunty", line: "done" });
  await io.play("done");
  return soFar();
}

/** Each check speaks for the stretch of walking since the one before it. */
export const timeIn = (zone: Zone, checks: Check[]): number =>
  checks.reduce((sum, c, i) => sum + (c.reading?.ok && c.reading.zone === zone ? c.at - (checks[i - 1]?.at ?? 0) : 0), 0);
