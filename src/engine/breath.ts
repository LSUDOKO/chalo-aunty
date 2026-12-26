/** Turns Saaras word times into "where did your breath break the sentence". No I/O here. */

export type Word = { text: string; start: number | null; end: number | null };
/**
 * gaps[i] is the silence after target word i, steps[i] the time from its start to the start of the next word.
 * Both are in seconds, and null when we cannot know them.
 */
export type Take = { gaps: (number | null)[]; steps: (number | null)[]; coverage: number; finished: boolean; seconds: number };
export type Zone = "easy" | "right" | "hard";
export type Break = { after: number; seconds: number };
export type Reading =
  | { ok: true; zone: Zone; breaks: Break[]; seconds: number; coverage: number }
  | { ok: false; coverage: number };

/** A silence counts as a breath when it is this long, and this much longer than at rest. */
export const MIN_GAP = 0.3;
export const MIN_EXTRA = 0.25;
/** Saaras sometimes stretches a word over the breath after it, so a step this much longer than at rest counts too. */
export const MIN_STRETCH = 0.4;
/** Below this share of the sentence heard, we ask again instead of guessing. */
export const MIN_COVERAGE = 0.6;
/** "Walk faster" needs stronger proof: nearly every word heard, right up to the end. */
export const EASY_COVERAGE = 0.85;
/** Breaks allowed per ten seconds of resting speech before Aunty says "slow down". Two for a sentence of usual length. */
export const HARD_LIMIT = 2.4;

export const tokens = (s: string): string[] =>
  s.toLowerCase().replace(/['’‘]/g, "").replace(/[^\p{L}\p{M}\p{N}\u200c\u200d]+/gu, " ").trim().split(/\s+/).filter(Boolean);

function similarity(a: string, b: string): number {
  if (a === b) return 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return 1 - row[b.length]! / Math.max(a.length, b.length);
}

/** For each heard word, the index of the target word it matches, or -1. Order is kept. */
function align(target: string[], heard: string[]): number[] {
  const T = target.length, H = heard.length;
  const sim = heard.map((h) => target.map((t) => { const s = similarity(h, t); return s >= 0.5 ? s : -1; }));
  const best = Array.from({ length: H + 1 }, () => new Array<number>(T + 1).fill(0));
  for (let h = 1; h <= H; h++)
    for (let t = 1; t <= T; t++)
      best[h]![t] = Math.max(best[h - 1]![t]!, best[h]![t - 1]!, best[h - 1]![t - 1]! + sim[h - 1]![t - 1]!);
  const out = new Array<number>(H).fill(-1);
  for (let h = H, t = T; h > 0 && t > 0; ) {
    const s = sim[h - 1]![t - 1]!;
    if (s > 0 && best[h]![t] === best[h - 1]![t - 1]! + s) { out[h - 1] = t - 1; h--; t--; }
    else if (best[h]![t] === best[h - 1]![t]) h--;
    else t--;
  }
  return out;
}

/** Saaras may write one word as two ("गरमागरम" as "गर्मा गर्म"). Said without a pause, they are put back together. */
function rejoin(target: string[], heard: Word[]): Word[] {
  const likeness = (s: string) => Math.max(...target.map((t) => similarity(s, t)));
  const out: Word[] = [];
  for (const w of heard) {
    const p = out.at(-1), joined = p && p.text + w.text;
    if (p && joined && p.end !== null && w.start !== null && w.start - p.end < MIN_GAP && likeness(joined) > Math.max(0.6, likeness(p.text), likeness(w.text))) out[out.length - 1] = { text: joined, start: p.start, end: w.end };
    else out.push(w);
  }
  return out;
}

export function readTake(sentence: string, words: Word[]): Take {
  const target = tokens(sentence);
  const heard = rejoin(target, words.flatMap((w) => tokens(w.text).map((text) => ({ text, start: w.start, end: w.end }))));
  const match = align(target, heard.map((w) => w.text));
  const gaps = new Array<number | null>(target.length).fill(null);
  const steps = [...gaps];
  let last = -1; // index in `heard` of the previous word that matched the sentence
  heard.forEach((_, i) => {
    if (match[i]! < 0) return;
    // A silence is only known when the next word of the sentence was heard too. Measuring
    // across a word Saaras dropped would turn that word into a breath.
    if (last >= 0 && match[i] === match[last]! + 1) {
      let gap: number | null = 0;
      for (let j = last; j < i; j++) {
        const end = heard[j]!.end, start = heard[j + 1]!.start;
        gap = gap === null || end === null || start === null ? null : Math.max(gap, start - end);
      }
      gaps[match[last]!] = gap;
      const from = heard[last]!.start, to = heard[i]!.start;
      if (i === last + 1 && from !== null && to !== null) steps[match[last]!] = to - from;
    }
    last = i;
  });
  const timed = words.filter((w) => w.start !== null && w.end !== null);
  return {
    gaps, steps,
    coverage: target.length ? match.filter((m) => m >= 0).length / target.length : 0,
    finished: last >= 0 && match[last]! >= target.length - 2,
    seconds: timed.length ? timed.at(-1)!.end! - timed[0]!.start! : 0,
  };
}

const longest = (rows: (number | null)[][]): (number | null)[] =>
  rows[0]!.map((_, i) => rows.reduce<number | null>((m, r) => (r[i] == null ? m : Math.max(m ?? 0, r[i])), null));

/** Several resting takes become one baseline: the longest natural pause at each spot. */
export function baseline(takes: Take[]): Take {
  return {
    gaps: longest(takes.map((t) => t.gaps)),
    steps: longest(takes.map((t) => t.steps)),
    coverage: Math.min(...takes.map((t) => t.coverage)),
    finished: takes.every((t) => t.finished),
    seconds: takes.reduce((s, t) => s + t.seconds, 0) / takes.length,
  };
}

/** A resting take we can trust as a baseline. */
export const usable = (t: Take): boolean => t.finished && t.coverage >= EASY_COVERAGE;

export function compare(rest: Take, now: Take, hardLimit = HARD_LIMIT): Reading {
  if (now.coverage < MIN_COVERAGE || rest.seconds <= 0) return { ok: false, coverage: now.coverage };
  // Talking slower all the way through is not breathlessness, so the resting steps are scaled to today's tempo.
  const ratios = now.steps.flatMap((s, i) => (s && rest.steps[i] ? [s / rest.steps[i]] : [])).sort((a, b) => a - b);
  const tempo = Math.max(1, ratios[ratios.length >> 1] ?? 1);
  const breaks = now.gaps.flatMap((gap, after): Break[] => {
    const usual = rest.gaps[after] ?? 0, step = now.steps[after], atRest = rest.steps[after];
    const stretch = step != null && atRest != null ? step - atRest * tempo : 0;
    const paused = gap !== null && gap >= MIN_GAP && gap - usual >= MIN_EXTRA;
    return paused || stretch >= MIN_STRETCH ? [{ after, seconds: Math.max(paused ? gap : 0, stretch) }] : [];
  });
  // A quick talker has a short sentence, but two breaths are still only two breaths, unless they asked Aunty to be stricter.
  const allowed = Math.max(hardLimit < HARD_LIMIT ? 1 : 2, Math.round((hardLimit * rest.seconds) / 10));
  const zone: Zone = breaks.length === 0 ? "easy" : breaks.length > allowed ? "hard" : "right";
  // Someone who stopped partway may have run out of air. "Slow down" is then the only advice that is safe to give.
  if (zone !== "hard" && !(zone === "easy" ? usable(now) : now.finished)) return { ok: false, coverage: now.coverage };
  return { ok: true, zone, breaks, seconds: now.seconds, coverage: now.coverage };
}

/** "That felt easier / harder than she said" nudges the personal limit, within bounds. */
export const nudge = (limit: number, felt: "easier" | "harder"): number =>
  Math.min(4, Math.max(1.2, limit + (felt === "easier" ? 0.5 : -0.5)));
