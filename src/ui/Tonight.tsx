import { episodeFor } from "../data/episodes";
import { VOICES, type Lang } from "../data/languages";
import { episodeWords, useSay } from "../data/words";
import { pocket } from "../pocket";
import type { Saved } from "../store";
import type { Kind } from "./App";
import { useState } from "react";
import { DoctorNote } from "./DoctorNote";
import { Week } from "./Week";

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export const Minutes = ({ value, onChange }: { value: number; onChange(m: number): void }) => {
  const say = useSay();
  return (
    <fieldset><legend>{say("howLong")}</legend>
      {[...new Set([3, 10, 20, 30, value])].sort((a, b) => a - b).map((m) => <label key={m}><input type="radio" name="minutes" checked={value === m} onChange={() => onChange(m)} /><span>{say("min", { n: m })}</span></label>)}
    </fieldset>
  );
};

/** What a returning walker sees: tonight's episode and one big button. */
export function Tonight({ saved, keep, onWalk, onPick, onForget }: { saved: Saved; keep(p: Partial<Saved>): void; onWalk(minutes: number): void; onPick(k: Kind): void; onForget(): void }) {
  const say = useSay(), n = episodeFor(saved.walks.length), ep = episodeWords(say, n);
  const minutes = saved.minutes, setMinutes = (m: number) => keep({ minutes: m });
  const [rest, setRest] = useState(false);
  const remind = (m: number) => { keep({ remind: m }); pocket?.remind(m); };
  return (
    <div className="tonight">
      <section className="ticket">
        <img src={`/art/ep${n + 1}.webp`} alt="" width="720" height="720" />
        <div>
          <p>{say("episode", { n: n + 1 })}</p>
          <h1>{ep.title}</h1>
          <p>{ep.hook}</p>
        </div>
      </section>
      <Minutes value={minutes} onChange={setMinutes} />
      <button className="go big" data-go="walk" disabled={rest} onClick={() => onWalk(minutes)}>{say("start")}</button>
      <p className="hint">{say("feelWell")}</p>
      <DoctorNote lang={saved.lang} onMinutes={(m) => keep({ minutes: m, goal: m })} onRest={setRest} />
      <Week saved={saved} />
      <section className="settings">
        <label><span>{say("auntySpeaks")}</span>
          <select value={saved.lang} onChange={(e) => keep({ lang: e.target.value as Lang })}>{Object.entries(VOICES).map(([code, v]) => <option key={code} value={code} lang={code}>{v.name}</option>)}</select></label>
        {saved.lang !== "en-IN" && <label><span>{say("buttonsIn", { lang: VOICES[saved.lang].name })}</span><input type="checkbox" role="switch" checked={saved.own} onChange={(e) => keep({ own: e.target.checked })} /></label>}
        {saved.lang !== "en-IN" && <label><span>{say("meaning")}</span><input type="checkbox" role="switch" checked={saved.english} onChange={(e) => keep({ english: e.target.checked })} /></label>}
        {pocket && <label><span>{say("remind")}</span><span>
          {saved.remind >= 0 && <input type="time" value={clock(saved.remind)} aria-label={say("remind")} onChange={(e) => { const [h, m] = e.target.value.split(":").map(Number); if (h !== undefined && m !== undefined) remind(h * 60 + m); }} />}
          <input type="checkbox" role="switch" checked={saved.remind >= 0} onChange={(e) => remind(e.target.checked ? 20 * 60 + 30 : -1)} /></span></label>}
      </section>
      <div className="row">
        <button className="link" onClick={() => onPick("test")}>{say("testLink")}</button>
        <button className="link" onClick={() => onPick("example")}>{say("exampleLink")}</button>
        {(saved.walks.length > 0 || Object.keys(saved.bases).length > 0) && <button className="link" onClick={() => confirm(say("forgetSure")) && onForget()}>{say("forget")}</button>}
      </div>
    </div>
  );
}
