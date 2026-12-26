import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { gossip, listen } from "../api";
import { ENDINGS, Sound } from "../audio";
import { type Lang } from "../data/languages";
import speech from "../data/speech.json";
import { compare, nudge, readTake, type Reading } from "../engine/breath";
import { calibrate, Danger, minuteTest, walk, type Check, type Io, type Screen, type Walk } from "../flow";
import { onPocketEnd } from "../pocket";
import { baseFor, forget, load, save, type Saved } from "../store";
import { Home } from "./Home";
import { Ready } from "./Ready";
import { CheckResult, NoReading, StopNow, WalkResult } from "./Result";
import { Session } from "./Session";

export type Kind = "test" | "walk" | "example";
type View =
  | { name: "home" }
  | { name: "ready"; kind: "test" | "walk" }
  | { name: "session"; kind: Kind }
  | { name: "result"; reading: Reading; lang: Lang; index: number; example: boolean }
  | { name: "walked"; walk: Walk; lang: Lang; index: number }
  | { name: "unclear"; why: string; kind: Kind }
  | { name: "stop"; lang: Lang };

export function App() {
  const [view, setView] = useState<View>({ name: "home" });
  const [saved, setSaved] = useState<Saved>(load);
  const [screen, setScreen] = useState<Screen>({ mode: "thinking" });
  const [checks, setChecks] = useState<Check[]>([]);
  const [endsAt, setEndsAt] = useState(0);
  const level = useRef<HTMLDivElement>(null);
  const running = useRef<AbortController>(null);
  const finish = useRef<() => void>(null); // set while a walk is worth keeping
  const keep = (patch: Partial<Saved>) => setSaved((s) => { const next = { ...s, ...patch }; save(next); return next; });

  useEffect(() => { window.scrollTo(0, 0); }, [view.name]);
  useEffect(() => () => running.current?.abort(), []);
  const leave = () => { running.current?.abort(); if (finish.current) finish.current(); else setView({ name: "home" }); };

  async function start(kind: Kind, minutes = 10) {
    running.current?.abort();
    const control = (running.current = new AbortController());
    const { signal } = control;
    finish.current = null;
    onPocketEnd(leave, signal);
    const lang: Lang = kind === "example" ? "hi-IN" : saved.lang;
    const known = kind === "walk" ? baseFor(saved) : undefined;
    const index = kind === "example" ? 0 : (known?.index ?? saved.turn % 3);
    const plan = { index, sentence: speech[lang].sentences[index]!, limit: saved.limit };
    const clip = (name: string) => `/voice/${lang}/${name}.mp3`;
    setChecks([]); setEndsAt(0); setScreen({ mode: "thinking" }); setView({ name: "session", kind });
    try {
      const sound = await Sound.open(signal, kind !== "example");
      sound.onlevel = (v) => level.current?.style.setProperty("--level", String(Math.min(1, v * 9)));
      if (kind === "example") {
        const takes = [];
        for (const [i, name] of (["rest", "after"] as const).entries()) {
          setScreen({ mode: "you", sentence: true, note: i ? "The same clip with four breaths cut into it" : "A computer voice, sitting still" });
          const wav = await (await fetch(`/example/${name}.wav`, { signal })).blob();
          const [heard] = await Promise.all([listen(wav, lang, 0, signal), sound.play(await wav.arrayBuffer())]);
          takes.push(readTake(plan.sentence, heard.words));
        }
        const reading = compare(takes[0]!, takes[1]!);
        if (!reading.ok) return setView({ name: "unclear", kind, why: "The example did not come back clearly." });
        setView({ name: "result", reading, lang, index, example: true });
        return await sound.play(clip(reading.zone));
      }
      const io: Io = {
        play: (name) => sound.play(clip(name)),
        speak: (mp3) => sound.play(Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0)).buffer),
        record: (k) => sound.record(ENDINGS[k]),
        listen: (wav, s) => listen(wav, lang, s, signal),
        gossip: (said, before) => gossip(said, before, lang, signal),
        wait: (ms) => sound.wait(ms),
        now: () => performance.now(),
        show: setScreen,
      };
      const deaf = "Aunty could not hear enough of the sentence to be fair to you. Earphones with a mic and a quieter spot help.";
      if (kind === "test") {
        const r = await minuteTest(io, plan);
        if (r) keep({ turn: saved.turn + 1, bases: { ...saved.bases, [lang]: { index, at: Date.now(), take: r.base } } });
        if (!r?.reading?.ok) return setView({ name: "unclear", kind, why: deaf });
        return setView({ name: "result", reading: r.reading, lang, index, example: false });
      }
      const base = known?.take ?? (await calibrate(io, plan));
      if (!base) return setView({ name: "unclear", kind, why: deaf });
      const bases = { ...saved.bases, [lang]: known ?? { index, at: Date.now(), take: base } };
      keep({ bases });
      setEndsAt(Date.now() + minutes * 60_000);
      const yesterday = saved.walks.find((w) => w.lang === lang)?.last ?? "";
      const keepWalk = (w: Walk) => {
        finish.current = null;
        keep({
          bases, turn: saved.turn + 1,
          walks: [{ at: Date.now(), lang, seconds: w.seconds, right: w.right, last: w.last, zones: w.checks.map((c) => (c.reading?.ok ? c.reading.zone : null)) }, ...saved.walks].slice(0, 60),
        });
        setView({ name: "walked", walk: w, lang, index });
      };
      keepWalk(await walk(io, plan, base, minutes, yesterday, (soFar) => {
        setChecks(soFar.checks);
        if (soFar.seconds >= 60) finish.current = () => keepWalk(soFar);
      }));
    } catch (e) {
      if (signal.aborted) return;
      finish.current = null;
      if (e instanceof Danger) {
        setView({ name: "stop", lang });
        // The warning is on screen already, so a failed clip must not hide it.
        await Sound.open(signal, false).then((s) => s.play(clip("stop"))).catch(() => {});
        return;
      }
      const denied = e instanceof DOMException && ["NotAllowedError", "NotFoundError"].includes(e.name);
      setView({ name: "unclear", kind, why: denied ? "The microphone is blocked or missing. Allow it in your browser's site settings, then try again." : (e as Error).message });
    } finally {
      if (running.current === control) control.abort();
    }
  }

  const unwell = () => {
    finish.current = null;
    running.current?.abort();
    const control = (running.current = new AbortController());
    setView({ name: "stop", lang: saved.lang });
    Sound.open(control.signal, false).then((s) => s.play(`/voice/${saved.lang}/stop.mp3`)).catch(() => {}).finally(() => control.abort());
  };

  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <svg className="defs" aria-hidden="true">
        <filter id="liquid" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="1" seed="7" result="n" />
          <feGaussianBlur in="n" stdDeviation="3" result="s" />
          <feDisplacementMap in="SourceGraphic" in2="s" scale="70" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="scene" data-view={view.name} aria-hidden="true" />
      <AnimatePresence mode="wait">
        <motion.main key={view.name} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10, transition: { duration: 0.16 } }}>
          {view.name === "home" && <Home saved={saved} keep={keep} onForget={() => setSaved(forget())} onPick={(kind) => (kind === "example" ? start(kind) : setView({ name: "ready", kind }))} />}
          {view.name === "ready" && <Ready kind={view.kind} saved={saved} onBack={leave} onStart={(m) => { keep({ consent: true }); start(view.kind, m); }} />}
          {view.name === "session" && <Session kind={view.kind} screen={screen} lang={view.kind === "example" ? "hi-IN" : saved.lang} index={view.kind === "example" ? 0 : view.kind === "walk" ? (baseFor(saved)?.index ?? saved.turn % 3) : saved.turn % 3} checks={checks} endsAt={endsAt} level={level} onLeave={leave} onUnwell={unwell} />}
          {view.name === "result" && <CheckResult {...view} onFelt={(f) => keep({ limit: nudge(saved.limit, f) })} onHome={leave} onAgain={() => start(view.example ? "example" : "test")} onWalk={() => setView({ name: "ready", kind: "walk" })} />}
          {view.name === "walked" && <WalkResult {...view} saved={saved} onHome={leave} />}
          {view.name === "unclear" && <NoReading why={view.why} onHome={leave} onAgain={() => (view.kind === "example" ? start("example") : setView({ name: "ready", kind: view.kind }))} />}
          {view.name === "stop" && <StopNow lang={view.lang} onHome={leave} />}
        </motion.main>
      </AnimatePresence>
    </MotionConfig>
  );
}
