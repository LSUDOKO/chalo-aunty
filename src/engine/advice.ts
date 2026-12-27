/** What a doctor's note says about walking, in the note's own words. Aunty never adds to it. */
export type Advice =
  | { kind: "none" }
  /** The note says to rest, so no walk is offered. */
  | { kind: "stop"; words: string }
  /** minutes is 0 when the note gives no number. long: it asks for more than one walk of ours can hold. */
  | { kind: "walk"; words: string; minutes: number; long: boolean; care: string };

export const LONGEST = 30, SHORTEST = 3;
const line = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 240) : "");

export function readAdvice(raw: Record<string, unknown> | null | undefined): Advice {
  const words = line(raw?.walk_advice), care = line(raw?.care), asked = Number(raw?.walk_minutes) || 0;
  if (raw?.must_not_walk === true) return { kind: "stop", words: care || words };
  if (!words) return { kind: "none" };
  const minutes = asked > 0 ? Math.min(LONGEST, Math.max(SHORTEST, Math.round(asked))) : 0;
  return { kind: "walk", words, minutes, long: asked > LONGEST, care };
}
