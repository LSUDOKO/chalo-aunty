import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef, useState } from "react";
import { EPISODES } from "../data/episodes";
import { VOICES, type Lang } from "../data/languages";
import { DoctorNote } from "./DoctorNote";
import { weekReport } from "../engine/report";
import { episodeWords, sayIn, Words } from "../data/words";
import speech from "../data/speech.json";
import type { Break } from "../engine/breath";
import type { PastWalk, Saved } from "../store";
import type { Kind } from "./App";
import { calm, Sentence } from "./Sentence";
import { Week } from "./Week";

gsap.registerPlugin(ScrollTrigger);
const PACES: { name: string; says: "easy" | "right" | "hard" | null; pose: string; at: number[] }[] = [
  { name: "Sitting", says: null, pose: "gate", at: [] },
  { name: "Strolling", says: "easy", pose: "faster", at: [] },
  { name: "Working", says: "right", pose: "whisper", at: [0.5] },
  { name: "Too fast", says: "hard", pose: "slow", at: [0.2, 0.42, 0.62, 0.82] },
];
const STEPS = [
  ["Sit", "Aunty tells you one juicy sentence. You say it back twice, sitting down. That is your normal."],
  ["Walk", "She opens tonight's episode and chats with you in your language. Talk back, or just listen."],
  ["Say it again", "Every couple of minutes she asks for the sentence. Sarvam times every word."],
  ["Hear your pace", "New pauses mean harder work. She says walk faster, stay here, or slow down."],
];
/** One turn of a walk, in order. The two at the end are used when you want them. */
const INSIDE = [
  ["You", "Your sentence", "The phone records one sentence, or whatever you feel like telling her."],
  ["Saaras v4", "Hears every word", "It writes down what you said, with the start and end of each word."],
  ["Our engine", "Finds the breaths", "It compares the gaps with the same sentence said sitting down."],
  ["Prism", "Listens for trouble", "It asks one question of your words: is this person unwell? If so, the walk stops."],
  ["Sarvam 105B", "Tells the story", "It writes her next line from tonight's episode and what you just said."],
  ["Bulbul v4 Flash", "Speaks", "Her voice answers in your ear, in your language."],
  ["Sarvam 105B", "Puts it in English", "Her words appear in English too, for family who do not speak her language."],
  ["Document AI", "Reads the note", "A photo of the doctor's note sets how long you walk."],
];
const EVENINGS = EPISODES.map((_, i) => episodeWords(sayIn("en-IN"), i));
const APK = "https://github.com/LSUDOKO/chalo-aunty/releases/latest/download/chalo-aunty.apk";

/** What the report looks like, for a visitor who has not walked yet. */
const sampleWeek = () => weekReport(([[0, 20, ["right", "right", "hard"]], [1, 22, ["right", "easy"]], [3, 12, ["right", null]], [4, 20, ["right", "right"]], [6, 21, ["easy", "right"]]] as const)
  .map(([ago, minutes, zones]): PastWalk => ({ at: Date.now() - ago * 86_400_000, lang: "en-IN", seconds: minutes * 60, right: 0, last: "", zones: [...zones] })), 20).text;

export function Home({ saved, keep, onPick }: { saved: Saved; keep(p: Partial<Saved>): void; onPick(k: Kind): void }) {
  const root = useRef<HTMLDivElement>(null), touched = useRef(false);
  const [pace, setPace] = useState(0);
  const p = PACES[pace]!;
  const text = speech[saved.lang].sentences[0]!;
  const count = text.split(" ").length;
  const breaks: Break[] = p.at.map((f, i) => ({ after: Math.round(f * (count - 2)), seconds: 0.5 + (i % 3) * 0.15 }));
  const choose = (n: number) => { touched.current = true; setPace(n); };

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // The sentence tears a little more with every bit of scroll, until you take the slider yourself.
      ScrollTrigger.create({ trigger: ".demo", start: "top 65%", end: "bottom 75%", onUpdate: (s) => { if (!touched.current) setPace(Math.min(3, Math.floor(s.progress * 4))); } });
      if (calm()) return;
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(".hero-art", { xPercent: 22, duration: 1.1, ease: "expo.out" })
        .from(".hero-aunty", { x: 160, opacity: 0, duration: 0.9, ease: "back.out(1.3)" }, 0.35)
        .from(".hero h1 span", { yPercent: 70, opacity: 0, duration: 0.8, stagger: 0.12 }, 0.1)
        .from(".hero .lead, .hero .row, .hero .speaks", { y: 22, opacity: 0, duration: 0.6, stagger: 0.09 }, 0.5);
      gsap.to(".hero-art img", { yPercent: 7, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      gsap.from(".steps-line li", { opacity: 0.4, stagger: 0.5, ease: "none", scrollTrigger: { trigger: ".steps-line", start: "top 85%", end: "top 40%", scrub: true } });
      // Cards lie flat like tiles in the lane and stand up one by one as you reach them.
      gsap.from(".inside li", { rotateX: -72, y: 110, z: -260, opacity: 0, transformOrigin: "50% 100%", stagger: 0.16, ease: "power2.out", scrollTrigger: { trigger: ".inside ol", start: "top 92%", end: "top 28%", scrub: 0.6 } });
      gsap.from(".slip-photo", { rotateY: 38, rotateX: 14, x: -80, ease: "none", scrollTrigger: { trigger: ".note-demo", start: "top bottom", end: "center center", scrub: 0.6 } });
      gsap.from(".story li", { rotateY: -48, x: 140, opacity: 0.2, transformOrigin: "0% 50%", stagger: 0.08, ease: "power2.out", scrollTrigger: { trigger: ".story ol", start: "top 92%", end: "top 45%", scrub: 0.6 } });
      gsap.fromTo(".phone-frame", { y: 110, rotateY: -42, rotateX: 16 }, { y: 0, rotateY: 14, rotateX: 4, ease: "none", scrollTrigger: { trigger: ".pocket", start: "top bottom", end: "bottom 80%", scrub: 0.6 } });
      // The lane has depth: Aunty, the lights and the words move by different amounts under the pointer.
      if (matchMedia("(hover: hover)").matches) {
        const layers = ([[".hero-aunty", -26], [".hero-art img", 14], [".hero h1", 8]] as const).map(([el, by]) => ({ by, x: gsap.quickTo(el, "x", { duration: 0.9, ease: "power3" }) }));
        const phone = gsap.quickTo(".phone-frame", "rotate", { duration: 0.9, ease: "power3" });
        const move = (e: PointerEvent) => { const at = e.clientX / innerWidth - 0.5; layers.forEach((l) => l.x(at * l.by)); phone(at * 6); };
        addEventListener("pointermove", move); return () => removeEventListener("pointermove", move);
      }
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="site" lang="en">
      <header className="nav">
        <a className="mark" href="#top"><img src="/icon.svg" alt="" width="30" height="30" />chalo aunty</a>
        <nav><a href="#how">How it works</a><a href="#inside">Inside</a><a href="#story">The story</a><a href="#proof">What we know</a><a href="https://github.com/LSUDOKO/chalo-aunty">GitHub</a></nav>
        <a className="soft small" href="#app">Get the app</a>
      </header>

      <section className="hero" id="top">
        <div className="hero-art torn" aria-hidden="true"><div><img src="/art/lane.webp" alt="" /></div></div>
        <img className="hero-aunty" src="/art/gate.webp" alt="Aunty in a pink saree, yellow cardigan and white sneakers, beckoning you to come along" width="545" height="1000" />
        <div className="hero-text">
          <h1><span>chalo</span> <span>aunty</span></h1>
          <p className="lead">She walks with you after dinner, tells you what the colony is hiding, and hears it in your voice when you run out of breath.</p>
          <div className="row">
            <button className="go" onClick={() => onPick("example")}>Hear how she does it</button>
            <button className="soft" data-go="walk" onClick={() => onPick("walk")}>Start tonight's walk</button>
          </div>
          <label className="speaks">Aunty speaks
            <select value={saved.lang} onChange={(e) => keep({ lang: e.target.value as Lang, own: e.target.value !== "en-IN" })}>{Object.entries(VOICES).map(([code, v]) => <option key={code} value={code} lang={code}>{v.name}</option>)}</select>
          </label>
          {saved.lang !== "en-IN" && <label className="speaks">Buttons in {VOICES[saved.lang].name} too <input type="checkbox" role="switch" checked={saved.own} onChange={(e) => keep({ own: e.target.checked })} /></label>}
        </div>
      </section>

      {saved.walks.length > 0 && <section className="band"><Week saved={saved} /></section>}

      <section className="problem">
        <div className="torn"><div><img src="/art/walkers.webp" alt="Aunty whispers gossip to a woman walking beside her in a park at night" width="1500" height="1000" loading="lazy" /></div></div>
        <div className="words">
          <h2>“Walk briskly,” says the doctor. Nobody says what brisk feels like.</h2>
          <p>A step counter knows how many steps. It does not know how hard they were for you. Your voice does: when the work gets hard, sentences come out in pieces.</p>
          <dl>
            <div><dt>49%</dt><dd>of adults in India were not active enough in 2022</dd></div>
            <div><dt>57%</dt><dd>of women in India were not active enough in 2022</dd></div>
          </dl>
          <p className="source">World Health Organization, <a href="https://cdn.who.int/media/docs/default-source/searo/pa-factsheet2024/pa-factsheet-_india2024.pdf">India physical activity factsheet 2024</a>. Modelled estimates.</p>
        </div>
      </section>

      <section className="demo" aria-labelledby="demo-title">
        <div className="words">
          <h2 id="demo-title">One sentence. Your breath tears it.</h2>
          <p>Drag the slider. The harder you work, the more pieces the sentence comes out in.</p>
        </div>
        <Sentence text={text} breaks={breaks} lang={saved.lang} />
        <div className="demo-foot">
          <img src={`/art/${p.pose}.webp`} alt="" key={p.pose} />
          <div>
            <input type="range" min="0" max="3" step="1" value={pace} aria-label="How hard you are walking" aria-valuetext={p.name} onChange={(e) => choose(Number(e.target.value))} />
            <div className="paces">{PACES.map((x, i) => <button key={x.name} aria-pressed={i === pace} onClick={() => choose(i)}>{x.name}</button>)}</div>
            <p className="says" aria-live="polite">{p.says ? <><span lang={saved.lang}>{speech[saved.lang].lines[p.says]}</span>{saved.lang !== "en-IN" && <small>{speech["en-IN"].lines[p.says]}</small>}</> : "This is your normal. Aunty learns it before your first walk."}</p>
            <p className="source">This slider is a drawing of the idea. <button className="link" onClick={() => onPick("example")}>Hear the real reading</button></p>
          </div>
        </div>
      </section>

      <section className="how" id="how">
        <h2>A walk with her goes like this</h2>
        <ol className="steps-line">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>

      <section className="inside" id="inside" aria-labelledby="inside-title">
        <div className="words"><h2 id="inside-title">What happens between two breaths</h2><p>Five Sarvam models and one small engine of our own.</p></div>
        <ol>{INSIDE.map(([who, what, how], i) => <li key={what} data-own={who === "Our engine" || who === "You" || undefined} data-extra={i > 5 || undefined}><b>{who}</b><h3>{what}</h3><p>{how}</p></li>)}</ol>
      </section>

      <section className="note-demo" id="note">
        <div className="slip-photo"><img src="/example/note.jpg" alt="A sample clinic note in blue handwriting that says to walk 20 minutes after dinner and avoid stairs" width="1200" height="800" loading="lazy" /></div>
        <div className="words">
          <h2>She can read the doctor's note</h2>
          <p>Take a photo. Aunty finds the words about walking, shows them to you exactly as written, and sets the time when you agree. If the note says rest, there is no walk.</p>
          <Words value={sayIn("en-IN")}><DoctorNote lang={saved.lang} onMinutes={(m) => keep({ minutes: m, goal: m })} /></Words>
          <details className="report">
            <summary>And the week goes back to the doctor</summary>
            <p className="hint">A sample week. Yours appears under "This week" after your first walk, and leaves the phone only when you share it.</p>
            <pre>{sampleWeek()}</pre>
          </details>
        </div>
      </section>

      <section className="story" id="story">
        <div className="words"><h2>Seven evenings, one secret</h2><p>Someone in the colony is hiding something. Each walk is one episode, and Aunty always stops at the best part. You find out tomorrow, if you come.</p></div>
        <ol tabIndex={0} aria-label="The seven episodes">{EVENINGS.map((e, i) => <li key={e.title}><img src={`/art/ep${i + 1}.webp`} alt="" width="720" height="720" loading="lazy" /><h3>{e.title}</h3><p>{e.hook}</p></li>)}</ol>
      </section>

      <section className="pocket" id="app">
        <div className="words">
          <h2>Phone in your pocket, screen off</h2>
          <p>The Android app keeps Aunty talking and listening when the screen goes dark. She can remind you every evening at the time you choose.</p>
          <div className="row"><a className="go" href={APK}>Download for Android</a><button className="soft" onClick={() => onPick("test")}>Try the two-minute test here</button></div>
          <p className="source">Android 10 or newer. It is not on the Play Store, so your phone will ask before installing. On an iPhone, use this page and keep the screen on.</p>
        </div>
        <div className="phone-frame"><img src="/art/phone.webp" alt="The app on a phone: tonight's episode, a choice of minutes and a start button" width="540" height="1170" loading="lazy" /></div>
      </section>

      <section className="proof" id="proof">
        <h2>What we know, and what we do not</h2>
        <ul>
          <li><strong>97 of 99</strong><p>breaths found, when we cut silences into computer voices in 11 languages and added street noise.</p></li>
          <li><strong>0 of 33</strong><p>clips without added breaths gave a false one, in the same test.</p></li>
          <li><strong>Not yet</strong><p>measured on real people out of breath. That is the next step, and until then her advice is a guess about pace.</p></li>
        </ul>
        <div className="notes">
          <div><h3>Where the idea comes from</h3><p>The talk test: if you can talk but not sing, the effort is moderate. If you manage only a few words before a breath, <a href="https://www.cdc.gov/physical-activity-basics/measuring/index.html">it is vigorous</a>. Aunty is inspired by it. She is not a clinical version of it.</p></div>
          <div><h3>What she cannot do</h3><p>She is not a medical device and cannot find illness. She hears pauses, not lungs, so a forgotten word, wind or traffic can fool her. If you have a heart or lung condition, ask your doctor first.</p></div>
          <div><h3>What happens to your voice</h3><p>Each clip goes to Sarvam to be turned into words and times. Chalo Aunty does not keep the recording or the photo. Sarvam may keep a photo of a note for up to 45 days. Your walks stay on your phone.</p></div>
        </div>
      </section>

      <footer><span className="mark">chalo aunty</span><span>Built on Sarvam: Saaras hears, Bulbul speaks, Sarvam 105B gossips, Prism listens for trouble, Document AI reads.</span></footer>
    </div>
  );
}
