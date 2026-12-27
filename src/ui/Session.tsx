import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Lang } from "../data/languages";
import speech from "../data/speech.json";
import { useSay, type Key } from "../data/words";
import { JACKS_SECONDS, type Check, type Line, type Mode, type Screen } from "../flow";
import { pocket } from "../pocket";
import type { Kind } from "./App";

const TITLES: Record<Mode, Key> = { aunty: "isTalking", you: "yourTurn", thinking: "listening", quiet: "quiet", jacks: "jacks" };
const POSES: Partial<Record<Line, string>> = { greet: "gate", rest: "gate", easy: "faster", hard: "slow", stop: "slow", unclear: "gate", jacks: "faster", done: "gate" };

export function Session({ kind, screen, lang, index, checks, endsAt, level, onLeave, onUnwell }: {
  kind: Kind; screen: Screen; lang: Lang; index: number; checks: Check[]; endsAt: number; level: RefObject<HTMLDivElement | null>; onLeave(): void; onUnwell(): void;
}) {
  const say = useSay();
  const [now, setNow] = useState(Date.now);
  const [dim, setDim] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.round((endsAt - now) / 1000));
  const { mode, line, text, sentence, take, seconds, note } = screen;
  const said = sentence ? speech[lang].sentences[index]! : line ? speech[lang].lines[line] : text;
  const english = !sentence && line && lang !== "en-IN" ? speech["en-IN"].lines[line] : screen.english;
  const title: Key = mode === "you" && kind === "example" ? "hearing" : mode === "you" && sentence ? "sayBack" : TITLES[mode];
  const pose = mode === "jacks" ? "faster" : (line && POSES[line]) || "whisper";
  return (
    <div className="session" data-mode={mode} data-sentence={sentence || undefined} data-take={take}>
      <div className="stage" ref={level}>
        <span className="ring" /><span className="ring" />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img key={pose} src={`/art/${pose}.webp`} alt="" initial={{ opacity: 0, x: 30, rotate: 3 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: -30, transition: { duration: 0.18 } }} />
        </AnimatePresence>
      </div>
      <section className="glass talk">
        <div className="top">
          <h1 aria-live="polite">{say(title)}</h1>
          {take && <span className="pill">{say("take", { n: take })}</span>}
          {endsAt > 0 && <time className="pill">{say("left", { t: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` })}</time>}
        </div>
        {mode === "jacks" ? (
          <p className="count" role="timer">{seconds}<progress max={JACKS_SECONDS} value={JACKS_SECONDS - (seconds ?? 0)} aria-label={say("jacks")} /></p>
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={said ?? mode} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {said && <p className="said" lang={lang}>{said}</p>}
              {english && <p className="english" lang="en">{english}</p>}
              {!said && mode === "you" && <p className="said">{say("sayAnything")}</p>}
            </motion.div>
          </AnimatePresence>
        )}
        {note && <p className="note" role="status">{note}</p>}
        {checks.length > 0 && <p className="dots" aria-label={say("walkedChecks", { n: checks.filter((c) => c.reading?.ok).length })}>{checks.map((c, i) => <i key={i} data-zone={c.reading?.ok ? c.reading.zone : "none"} />)}</p>}
        <div className="row">
          <button className="soft" onClick={onLeave}>{say("end")}</button>
          {kind !== "example" && <button className="alarm" onClick={onUnwell}>{say("unwell")}</button>}
          {kind === "walk" && !pocket && <button className="link" onClick={() => setDim(true)}>{say("dim")}</button>}
        </div>
      </section>
      {dim && <Dark onWake={() => setDim(false)} />}
    </div>
  );
}

/** A browser cannot listen behind a locked screen, so this goes black instead and ignores a pocket's stray taps. */
function Dark({ onWake }: { onWake(): void }) {
  const say = useSay(), hold = useRef(0), button = useRef<HTMLButtonElement>(null);
  const down = () => { clearTimeout(hold.current); hold.current = window.setTimeout(onWake, 1200); }, up = () => clearTimeout(hold.current);
  useEffect(() => { button.current!.focus(); return up; }, []);
  return <button ref={button} className="dark" onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => e.key === "Escape" && onWake()}><span>{say("dimmed")}</span></button>;
}
