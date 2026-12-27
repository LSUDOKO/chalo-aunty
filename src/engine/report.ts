import type { PastWalk } from "../store";

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", o);

/** The last seven calendar days in words a doctor can read in ten seconds. English, because prescriptions are. Only what was measured: nothing about health. */
export function weekReport(walks: PastWalk[], /** The daily minutes set from a doctor's note, or 0. */ goal: number, now = Date.now()) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - i)); // not minus 24 hours: a day is 23 or 25 hours when clocks change
    return { date, minutes: Math.round(walks.reduce((s, w) => s + (new Date(w.at).toDateString() === date.toDateString() ? w.seconds : 0), 0) / 60) };
  });
  const zones = walks.filter((w) => days.some((d) => d.date.toDateString() === new Date(w.at).toDateString())).flatMap((w) => w.zones);
  const count = (z: string | null) => zones.filter((x) => x === z).length;
  const walked = days.filter((d) => d.minutes).length, minutes = days.reduce((s, d) => s + d.minutes, 0), reached = goal ? days.filter((d) => d.minutes >= goal).length : null;
  const checks = ([["right", "at a good pace"], ["hard", "too hard"], ["easy", "easy"], [null, "unclear"]] as const).flatMap(([z, name]) => (count(z) ? `${count(z)} ${name}` : []));
  const text = [
    `Walk report, ${fmt(days[0]!.date, { day: "numeric", month: "short" })} to ${fmt(days[6]!.date, { day: "numeric", month: "short", year: "numeric" })}`,
    `Walked on ${walked} of 7 days, ${plural(minutes, "minute")} in all.`,
    `${days.map((d) => `${fmt(d.date, { weekday: "short" })} ${d.minutes}`).join(", ")} (minutes)`,
    ...(reached === null ? [] : [`Daily goal set from the doctor's note: ${plural(goal, "minute")}. Reached on ${reached} of 7 days.`]),
    ...(checks.length ? [`Breath checks while walking: ${checks.join(", ")}.`] : []),
    "Made by Chalo Aunty from the walks saved on this phone. Pace is judged from pauses in speech. It is not a medical measurement.",
  ].join("\n");
  return { days, walked, minutes, reached, text };
}
