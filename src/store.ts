import type { Lang } from "./data/languages";
import { pocket } from "./pocket";
import { HARD_LIMIT, type Take, type Zone } from "./engine/breath";

/** Kept only in this browser. No recordings, only word gaps and a short summary of each walk. */
export type PastWalk = { at: number; lang: Lang; seconds: number; right: number; zones: (Zone | null)[]; last: string };
export type Saved = { lang: Lang; /** Buttons in Aunty's language too. */ own: boolean; /** Show the story in English under Aunty's words. */ english: boolean; /** The walk length you last chose. */ minutes: number; /** Daily minutes last set from a doctor's note, 0 for none. Only the number is kept, never the note. */ goal: number; /** Minutes after midnight, -1 for never. */ remind: number; limit: number; turn: number; consent: boolean; bases: Partial<Record<Lang, { index: number; at: number; take: Take }>>; walks: PastWalk[] };

const KEY = "chalo-aunty";
const fresh = (): Saved => ({ lang: "hi-IN", own: !!pocket, english: !pocket, minutes: 10, goal: 0, remind: -1, limit: HARD_LIMIT, turn: 0, consent: false, bases: {}, walks: [] });
export function load(): Saved {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return fresh(); }
}
export function save(s: Saved): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: the walk still works, it is just not remembered */ }
}
export function forget(): Saved {
  try { localStorage.removeItem(KEY); } catch { /* nothing was stored */ }
  return fresh();
}
const WEEK = 7 * 86_400_000;
export const thisWeek = (walks: PastWalk[], now = Date.now()) => walks.filter((w) => now - w.at < WEEK);
/** A resting voice changes with colds and moods, so it is taken again after two weeks. */
export const baseFor = (s: Saved, now = Date.now()) => {
  const b = s.bases[s.lang];
  return b && now - b.at < 2 * WEEK ? b : undefined;
};
