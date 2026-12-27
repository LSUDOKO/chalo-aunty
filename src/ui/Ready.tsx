import { useState } from "react";
import { useSay } from "../data/words";
import { pocket } from "../pocket";
import { baseFor, type Saved } from "../store";
import { DoctorNote } from "./DoctorNote";
import { Minutes } from "./Tonight";

export function Ready({ kind, saved, minutes: chosen, onStart, onBack }: { kind: "test" | "walk"; saved: Saved; minutes?: number; onStart(minutes: number): void; onBack(): void }) {
  const say = useSay();
  const [minutes, setMinutes] = useState(chosen ?? saved.minutes);
  const [ok, setOk] = useState(saved.consent);
  const [rest, setRest] = useState(false);
  const sit = kind === "test" || !baseFor(saved);
  const steps = [...(sit ? ["stepSit"] as const : []), ...(kind === "test" ? ["stepJacks", "stepAgain"] as const : ["stepWalk", pocket ? "stepPocket" : "stepScreen"] as const), "stepBeep" as const];
  return (
    <form className="glass card" onSubmit={(e) => { e.preventDefault(); onStart(minutes); }}>
      <button type="button" className="link back" onClick={onBack}>{say("back")}</button>
      <h1>{say(kind === "test" ? "testTitle" : "beforeTitle")}</h1>
      <ol className="steps">{steps.map((s) => <li key={s}>{say(s)}</li>)}</ol>
      {kind === "walk" && !chosen && <><Minutes value={minutes} onChange={setMinutes} /><DoctorNote lang={saved.lang} onMinutes={setMinutes} onRest={setRest} /></>}
      <label className="agree"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>{say("agree")}</span></label>
      <button className="go big" disabled={rest}>{say(sit ? "startSitting" : "start")}</button>
    </form>
  );
}
