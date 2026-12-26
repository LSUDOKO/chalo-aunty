import { useState } from "react";
import { VOICES } from "../data/languages";
import { pocket } from "../pocket";
import { baseFor, type Saved } from "../store";

export function Ready({ kind, saved, onStart, onBack }: { kind: "test" | "walk"; saved: Saved; onStart(minutes: number): void; onBack(): void }) {
  const [minutes, setMinutes] = useState(10);
  const [ok, setOk] = useState(saved.consent);
  const needsRest = kind === "test" || !baseFor(saved);
  return (
    <form className="glass card" onSubmit={(e) => { e.preventDefault(); onStart(minutes); }}>
      <button type="button" className="link back" onClick={onBack}>Back</button>
      <h1>{kind === "test" ? "The two-minute test" : "Before you set off"}</h1>
      <ol className="steps">
        {needsRest && <li>Sit down. Aunty says a sentence in {VOICES[saved.lang].english} and you say it back, twice.</li>}
        {kind === "test"
          ? <><li>Do jumping jacks for 30 seconds, or walk on the spot if jumping is not for you.</li><li>Say the same sentence again and see what changed.</li></>
          : <><li>Walk and chat. Every couple of minutes she asks for the sentence again.</li><li>{pocket ? "Put the phone in your pocket. Aunty keeps listening when the screen goes dark." : "Keep the screen on. Browsers cut the microphone when the phone locks. The Android app does not."}</li></>}
        <li>Earphones with a mic work best. You will hear a short beep when it is your turn.</li>
      </ol>
      {kind === "walk" && (
        <fieldset><legend>How long?</legend>
          {[3, 10, 20, 30].map((m) => <label key={m}><input type="radio" name="minutes" checked={minutes === m} onChange={() => setMinutes(m)} /><span>{m} min</span></label>)}
        </fieldset>
      )}
      <label className="agree"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>I feel well enough to exercise today, and it is fine to send my voice clips to Sarvam to be read. They are not saved by Chalo Aunty.</span></label>
      <button className="go">{needsRest ? "I am sitting, start" : "Chalo, start walking"}</button>
    </form>
  );
}
