import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { gossip, listen } from "../api";
import { ENDINGS, Sound } from "../audio";
import { type Lang } from "../data/languages";
import { episodeFor } from "../data/episodes";
import exampleHeard from "../data/example.json";
import speech from "../data/speech.json";
import { compare, nudge, readTake, type Reading, type Word } from "../engine/breath";
import { calibrate, Danger, minuteTest, walk, type Check, type Io, type Screen, type Walk } from "../flow";
import { onPocketEnd, pocket } from "../pocket";
import { baseFor, forget, load, save, type Saved } from "../store";
import { sayIn, Words } from "../data/words";
import { Home } from "./Home";
import { Ready } from "./Ready";
import { CheckResult, NoReading, StopNow, WalkResult } from "./Result";
import { Session } from "./Session";
import { Tonight } from "./Tonight";

/** Installed on a phone, the first screen is tonight's walk and not the story of the project. */
const installed = !!pocket || matchMedia("(display-mode: standalone)").matches || new URLSearchParams(location.search).has("app");

const savedExample = exampleHeard as Partial<Record<Lang, Record<"rest" | "after", Word[]>>>;

export type Kind = "test" | "walk" | "example";
type View =
  | { name: "home" }
  | { name: "ready"; kind: "test" | "walk"; minutes?: number }
  | { name: "session"; kind: Kind }
  | { name: "result"; reading: Reading; lang: Lang; index: number; example?: "live" | "saved" }
  | { name: "walked"; walk: Walk; lang: Lang; index: number; episode: number }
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
  const say = sayIn(saved.own ? saved.lang : "en-IN");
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
    const { lang } = saved;
    const known = kind === "walk" ? baseFor(saved) : undefined;
    const index = kind === "example" ? 0 : (known?.index ?? saved.turn % 3);
    const episode = episodeFor(saved.walks.length);
    const plan = { index, sentence: speech[lang].sentences[index]!, limit: saved.limit };
    const clip = (name: string) => `/voice/${lang}/${name}.mp3`;
    setChecks([]); setEndsAt(0); setScreen({ mode: "thinking" }); setView({ name: "session", kind });
    try {
      const sound = await Sound.open(signal, kind !== "example");
      sound.onlevel = (v) => level.current?.style.setProperty("--level", String(Math.min(1, v * 9)));
      if (kind === "example") {
        const takes = []; let live = true;
        for (const [i, name] of (["rest", "after"] as const).entries()) {
          setScreen({ mode: "you", sentence: true, note: say(i ? "exampleAfter" : "exampleRest") });
          const wav = await (await fetch(`/example/${lang}/${name}.wav`, { signal })).blob();
          // The live reading is the point. If the day's limit is used up, show an earlier one and say so.
          const reading = listen(wav, lang, 0, signal).catch((e) => { if (signal.aborted || !savedExample[lang]) throw e; live = false; return { words: savedExample[lang][name] }; });
          const [heard] = await Promise.all([reading, sound.play(await wav.arrayBuffer())]);
          takes.push(readTake(plan.sentence, heard.words));
        }
        const reading = compare(takes[0]!, takes[1]!);
        if (!reading.ok) return setView({ name: "unclear", kind, why: say("deaf") });
        setView({ name: "result", reading, lang, index, example: live ? "live" : "saved" });
        return await sound.play(clip(reading.zone));
      }
      const io: Io = {
        play: (name) => sound.play(clip(name)),
        speak: (mp3) => sound.play(Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0)).buffer),
        record: (k) => sound.record(ENDINGS[k]),
        listen: (wav, s) => listen(wav, lang, s, signal),
        gossip: (said, before, beat) => gossip({ said, before, beat, episode, english: saved.english }, lang, signal),
        wait: (ms) => sound.wait(ms),
        now: () => performance.now(),
        show: setScreen,
      };
      if (kind === "test") {
        const r = await minuteTest(io, plan);
        if (r) keep({ turn: saved.turn + 1, bases: { ...saved.bases, [lang]: { index, at: Date.now(), take: r.base } } });
        if (!r?.reading?.ok) return setView({ name: "unclear", kind, why: say("deaf") });
        return setView({ name: "result", reading: r.reading, lang, index });
      }
      const base = known?.take ?? (await calibrate(io, plan));
      if (!base) return setView({ name: "unclear", kind, why: say("deaf") });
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
        setView({ name: "walked", walk: w, lang, index, episode });
      };
      keepWalk(await walk(io, plan, base, minutes, yesterday, (soFar) => {
        setChecks(soFar.checks);
        if (soFar.seconds >= 60) finish.current = () => keepWalk(soFar);
      }));
    } catch (e) {
      if (signal.aborted) return;
      // The network gave up partway. What was walked was still walked.
      if (finish.current && !(e instanceof Danger)) return finish.current();
      finish.current = null;
      if (e instanceof Danger) {
        setView({ name: "stop", lang });
        // The warning is on screen already, so a failed clip must not hide it.
        await Sound.open(signal, false).then((s) => s.play(clip("stop"))).catch(() => {});
        return;
      }
      const denied = e instanceof DOMException && ["NotAllowedError", "NotFoundError"].includes(e.name);
      setView({ name: "unclear", kind, why: denied ? say("micBlocked") : (e as Error).message });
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

  const pick = (kind: Kind) => (kind === "example" ? start(kind) : setView({ name: "ready", kind }));
  return (
    <Words value={say}>
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <div className="scene" data-view={view.name} aria-hidden="true" />
      <AnimatePresence mode="wait">
        <motion.main key={view.name} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10, transition: { duration: 0.16 } }}>
          {view.name === "home" && (installed
            ? <Tonight saved={saved} keep={keep} onForget={() => setSaved(forget())} onPick={pick} onWalk={(minutes) => (saved.consent && baseFor(saved) ? start("walk", minutes) : setView({ name: "ready", kind: "walk", minutes }))} />
            : <Home saved={saved} keep={keep} onPick={pick} />)}
          {view.name === "ready" && <Ready {...view} saved={saved} onBack={leave} onStart={(m) => { keep({ consent: true, ...(view.kind === "walk" ? { minutes: m } : {}) }); start(view.kind, m); }} />}
          {view.name === "session" && <Session kind={view.kind} screen={screen} lang={saved.lang} index={view.kind === "example" ? 0 : view.kind === "walk" ? (baseFor(saved)?.index ?? saved.turn % 3) : saved.turn % 3} checks={checks} endsAt={endsAt} level={level} onLeave={leave} onUnwell={unwell} />}
          {view.name === "result" && <CheckResult {...view} onFelt={(f) => keep({ limit: nudge(saved.limit, f) })} onHome={leave} onAgain={() => start(view.example ? "example" : "test")} onWalk={() => setView({ name: "ready", kind: "walk" })} />}
          {view.name === "walked" && <WalkResult {...view} saved={saved} onHome={leave} />}
          {view.name === "unclear" && <NoReading why={view.why} onHome={leave} onAgain={() => (view.kind === "example" ? start("example") : setView({ name: "ready", kind: view.kind }))} />}
          {view.name === "stop" && <StopNow lang={view.lang} onHome={leave} />}
        </motion.main>
      </AnimatePresence>
    </MotionConfig>
    </Words>
  );
}
