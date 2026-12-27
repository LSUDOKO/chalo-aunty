import { expect, it } from "vitest";
import { weekReport } from "./report";

const at = (day: number, hour = 21) => new Date(2026, 11, day, hour).getTime();
const walk = (day: number, minutes: number, zones: ("easy" | "right" | "hard" | null)[] = []) => ({ at: at(day), lang: "hi-IN" as const, seconds: minutes * 60, right: 0, last: "", zones });

it("tells a doctor what a week of walks was, and nothing more", () => {
  const r = weekReport([walk(27, 20, ["right", "hard"]), walk(26, 12, ["right", null]), walk(24, 10, ["easy"]), walk(24, 11), walk(19, 30, ["hard"])], 20, at(27, 22));
  expect(r.days.map((d) => d.minutes)).toEqual([0, 0, 0, 21, 0, 12, 20]);
  expect(r).toMatchObject({ walked: 3, minutes: 53, reached: 2 });
  expect(r.text).toBe(`Walk report, 21 Dec to 27 Dec 2026
Walked on 3 of 7 days, 53 minutes in all.
Mon 0, Tue 0, Wed 0, Thu 21, Fri 0, Sat 12, Sun 20 (minutes)
Daily goal set from the doctor's note: 20 minutes. Reached on 2 of 7 days.
Breath checks while walking: 2 at a good pace, 1 too hard, 1 easy, 1 unclear.
Made by Chalo Aunty from the walks saved on this phone. Pace is judged from pauses in speech. It is not a medical measurement.`);
});

it("leaves out what it does not know", () => {
  const { text, reached } = weekReport([walk(27, 5)], 0, at(27, 22));
  expect(reached).toBeNull();
  expect(text).not.toMatch(/goal|Breath checks/);
});
