import gsap from "gsap";
import { useLayoutEffect, useRef, useState } from "react";
import { VOICES, type Lang } from "../data/languages";
import speech from "../data/speech.json";
import type { Break } from "../engine/breath";
import { thisWeek, type Saved } from "../store";
import type { Kind } from "./App";
import { Sentence } from "./Sentence";

const PACES: { name: string; says: "easy" | "right" | "hard" | null; at: number[] }[] = [
  { name: "Sitting", says: null, at: [] },
  { name: "Strolling", says: "easy", at: [] },
  { name: "Brisk", says: "right", at: [0.5] },
  { name: "Too fast", says: "hard", at: [0.2, 0.42, 0.62, 0.82] },
];

export function Home({ saved, keep, onPick, onForget }: { saved: Saved; keep(p: Partial<Saved>): void; onPick(k: Kind): void; onForget(): void }) {
  const hero = useRef<HTMLElement>(null);
  const [pace, setPace] = useState(0);
  const p = PACES[pace]!;
  const text = speech[saved.lang].sentences[0]!;
  const count = text.split(" ").length;
  const breaks: Break[] = p.at.map((f, i) => ({ after: Math.round(f * (count - 2)), seconds: 0.5 + (i % 3) * 0.15 }));
  const week = thisWeek(saved.walks);
  const right = Math.round(week.reduce((s, w) => s + w.right, 0) / 60);

  // One moment on arrival: the headline runs out of breath.
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ delay: 0.5 })
        .fromTo("h1 i", { width: 0 }, { width: "0.42em", duration: 0.9, ease: "elastic.out(1, 0.5)", stagger: 0.32 })
        .from("h1 i u", { scale: 0, duration: 0.5, ease: "back.out(3)", stagger: 0.32 }, 0.15);
    }, hero);
    return () => ctx.revert();
  }, []);

  return (
    <>
      <section className="hero" ref={hero}>
        <header><strong className="mark"><img src="/icon.svg" alt="" width="34" height="34" />Chalo Aunty</strong></header>
        <h1 aria-label="Aunty can hear you run out of breath">
          Aunty can<br />hear you<i><u /></i> run<br />out<i><u /></i> of<i><u /></i> breath
        </h1>
        <p className="lead">Walk with her gossip in your ears. She makes you repeat one juicy sentence, hears where your breath breaks it, and tells you to speed up, stay, or slow down.</p>
        <div className="glass start">
          <label htmlFor="lang">Aunty speaks</label>
          <select id="lang" value={saved.lang} onChange={(e) => keep({ lang: e.target.value as Lang })}>
            {Object.entries(VOICES).map(([code, v]) => <option key={code} value={code} lang={code}>{v.name}</option>)}
          </select>
          <button className="go" data-go="walk" onClick={() => onPick("walk")}>Go for a walk</button>
          <button className="soft" onClick={() => onPick("test")}>Try the two-minute test</button>
          <button className="link" onClick={() => onPick("example")}>No mic? Hear an example</button>
        </div>
      </section>

      <section className="glass demo" aria-labelledby="demo-title">
        <h2 id="demo-title">One sentence, four speeds</h2>
        <p>At rest you say it whole. The harder you work, the more pieces it comes out in. Slide to see it.</p>
        <Sentence text={text} breaks={breaks} lang={saved.lang} />
        <input type="range" min="0" max="3" step="1" value={pace} aria-label="How hard you are walking" aria-valuetext={p.name} onChange={(e) => setPace(Number(e.target.value))} />
        <div className="paces">{PACES.map((x, i) => <button key={x.name} aria-pressed={i === pace} onClick={() => setPace(i)}>{x.name}</button>)}</div>
        <p className="says" aria-live="polite">{p.says ? <><span lang={saved.lang}>{speech[saved.lang].lines[p.says]}</span>{saved.lang !== "en-IN" && <small>{speech["en-IN"].lines[p.says]}</small>}</> : "This is your normal. Aunty learns it before your first walk."}</p>
      </section>

      {saved.walks.length > 0 && (
        <section className="glass week">
          <img src="/art/uncle.webp" alt="" width="420" height="420" loading="lazy" />
          <div>
            <h2>{right} {right === 1 ? "minute" : "minutes"} at the right speed this week</h2>
            <p>From {week.length} {week.length === 1 ? "walk" : "walks"}. The World Health Organization suggests at least 150 minutes of moderate activity a week for adults.</p>
            <ol>{saved.walks.slice(0, 5).map((w) => (
              <li key={w.at}>
                <time>{new Date(w.at).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</time>
                <span className="dots">{w.zones.map((z, i) => <i key={i} data-zone={z ?? "none"} />)}</span>
                <span>{Math.round(w.seconds / 60)} min</span>
              </li>))}
            </ol>
            <button className="link" onClick={() => confirm("Delete your walks and your resting voice timings from this browser?") && onForget()}>Delete everything Aunty remembers</button>
          </div>
        </section>
      )}

      <section className="notes">
        <div><h2>Where the idea comes from</h2><p>It is inspired by the talk test: if you can talk but not sing, the effort is moderate, and if you manage only a few words before a breath, it is vigorous. Aunty looks for new pauses in your sentence, using Sarvam's word timings and your own resting voice.</p></div>
        <div><h2>What she cannot do</h2><p>She is not a medical device and cannot find illness. She hears pauses, not lungs, so a forgotten word can fool her, and so can wind or traffic. If you have a heart or lung condition, ask your doctor first.</p></div>
        <div><h2>What happens to your voice</h2><p>Each clip goes to Sarvam to be turned into words and timings. Chalo Aunty never saves the recording. Your walk history stays in this browser.</p></div>
      </section>
      <footer><a href="https://github.com/LSUDOKO/chalo-aunty">Source on GitHub</a><span>Built on Sarvam: Saaras, Bulbul, Sarvam 105B and Prism</span></footer>
    </>
  );
}
