import { useState } from "react";
import type { Lang } from "../data/languages";
import speech from "../data/speech.json";
import type { Reading, Zone } from "../engine/breath";
import type { Walk } from "../flow";
import { thisWeek, type Saved } from "../store";
import { Sentence } from "./Sentence";

const breaths = (n: number) => `${n} ${n === 1 ? "breath" : "breaths"}`;
const VERDICT: Record<Zone, { title: string; body(n: number): string }> = {
  easy: { title: "You said it whole", body: () => "Your breath never broke the sentence, so you have room to go faster." },
  right: { title: "Just the right effort", body: (n) => `${breaths(n)} in the middle. You can talk, but not without stopping. Stay here.` },
  hard: { title: "That was hard work", body: (n) => `${breaths(n)} broke your sentence into pieces. On a walk, Aunty would slow you down now.` },
};
const EnglishToo = ({ lang, line }: { lang: Lang; line: Zone | "stop" }) => (
  <blockquote><p lang={lang}>{speech[lang].lines[line]}</p>{lang !== "en-IN" && <p className="english">{speech["en-IN"].lines[line]}</p>}</blockquote>
);

export function CheckResult({ reading, lang, index, example, onFelt, onAgain, onHome, onWalk }: { reading: Reading; lang: Lang; index: number; example: boolean; onFelt(f: "easier" | "harder"): void; onAgain(): void; onHome(): void; onWalk(): void }) {
  const [felt, setFelt] = useState<string>();
  if (!reading.ok) return null;
  const text = speech[lang].sentences[index]!;
  const v = VERDICT[reading.zone];
  return (
    <article className="glass card wide" data-zone={reading.zone}>
      <h1>{v.title}</h1>
      <p className="lead">{v.body(reading.breaks.length)}</p>
      <div className="compare">
        <h2>Sitting</h2><Sentence text={text} breaks={[]} lang={lang} label="Sitting" />
        <h2>{example ? "With breaths added" : "After jumping jacks"}</h2><Sentence text={text} breaks={reading.breaks} lang={lang} label="After" />
      </div>
      <EnglishToo lang={lang} line={reading.zone} />
      {example ? <p className="note">This example is a computer voice with four breaths cut into it, read live by Sarvam just now. It shows how the app works, not how a person sounds.</p> : (
        <fieldset className="felt" disabled={!!felt}><legend>{felt ? "Thanks. Aunty will remember that." : "How did it feel to you?"}</legend>
          {([["Easier than she said", "easier"], ["About right", null], ["Harder than she said", "harder"]] as const).map(([name, f]) => <button key={name} type="button" aria-pressed={felt === name} onClick={() => { setFelt(name); if (f) onFelt(f); }}>{name}</button>)}
        </fieldset>
      )}
      <div className="row"><button className="go" onClick={onWalk}>Go for a walk</button><button className="soft" onClick={onAgain}>{example ? "Play it again" : "Test again"}</button><button className="link" onClick={onHome}>Home</button></div>
    </article>
  );
}

export function WalkResult({ walk, lang, index, saved, onHome }: { walk: Walk; lang: Lang; index: number; saved: Saved; onHome(): void }) {
  const right = Math.round(walk.right / 60), week = Math.round(thisWeek(saved.walks).reduce((s, w) => s + w.right, 0) / 60);
  const heard = walk.checks.filter((c) => c.reading?.ok).length;
  return (
    <article className="glass card wide">
      <h1>{Math.round(walk.seconds / 60)} minutes with Aunty</h1>
      <p className="lead">{heard ? `${right} of them at the right speed. That makes ${week} this week.` : "She could not hear any breath check clearly, so this walk has no speed score."}</p>
      <ol className="trail">{walk.checks.map((c, i) => (
        <li key={i} data-zone={c.reading?.ok ? c.reading.zone : "none"}>
          <h2>Minute {Math.max(1, Math.round(c.at / 60))}: {c.reading?.ok ? { easy: "strolling", right: "right speed", hard: "too fast" }[c.reading.zone] : "not clear, not counted"}</h2>
          {c.reading?.ok && <Sentence text={speech[lang].sentences[index]!} breaks={c.reading.breaks} lang={lang} />}
        </li>))}
      </ol>
      <div className="row"><button className="go" onClick={onHome}>Done</button></div>
    </article>
  );
}

export const NoReading = ({ why, onAgain, onHome }: { why: string; onAgain(): void; onHome(): void }) => (
  <article className="glass card"><h1>No reading this time</h1><p className="lead">{why}</p><div className="row"><button className="go" onClick={onAgain}>Try again</button><button className="soft" onClick={onHome}>Home</button></div></article>
);

export const StopNow = ({ lang, onHome }: { lang: Lang; onHome(): void }) => (
  <article className="card stop" role="alert"><h1>Stop and sit down</h1><EnglishToo lang={lang} line="stop" /><a className="call" href="tel:112">Call 112</a><p>Chest pain, trouble breathing at rest, or feeling faint needs help from a person, not an app. Tell someone near you.</p><button className="soft" onClick={onHome}>I am fine now</button></article>
);
