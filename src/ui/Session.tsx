import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type RefObject } from "react";
import type { Lang } from "../data/languages";
import speech from "../data/speech.json";
import { JACKS_SECONDS, type Check, type Mode, type Screen } from "../flow";
import type { Kind } from "./App";

const TITLES: Record<Mode, string> = { aunty: "Aunty is talking", you: "Your turn", thinking: "Aunty is listening closely", quiet: "Just walk for a bit", jacks: "Jumping jacks" };

export function Session({ kind, screen, lang, index, checks, endsAt, level, onLeave, onUnwell }: {
  kind: Kind; screen: Screen; lang: Lang; index: number; checks: Check[]; endsAt: number; level: RefObject<HTMLDivElement | null>; onLeave(): void; onUnwell(): void;
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.round((endsAt - now) / 1000));
  const { mode, line, text, sentence, take, seconds, note } = screen;
  const said = sentence ? speech[lang].sentences[index]! : line ? speech[lang].lines[line] : text;
  const english = !sentence && line && lang !== "en-IN" ? speech["en-IN"].lines[line] : null;
  const title = mode === "you" && kind === "example" ? "The app is hearing this" : mode === "you" && sentence ? "Say it back" : TITLES[mode];
  return (
    <div className="session" data-mode={mode} data-sentence={sentence || undefined} data-take={take}>
      <div className="stage" ref={level}>
        <span className="ring" /><span className="ring" />
        <img src="/art/aunty.webp" alt="" width="640" height="640" />
      </div>
      <section className="glass talk">
        <div className="top">
          <h1 aria-live="polite">{title}</h1>
          {take && <span className="pill">Resting take {take} of 2</span>}
          {endsAt > 0 && <time className="pill">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left</time>}
        </div>
        {mode === "jacks" ? (
          <p className="count" role="timer">{seconds}<progress max={JACKS_SECONDS} value={JACKS_SECONDS - (seconds ?? 0)} aria-label="Jumping jacks done" /></p>
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={said ?? mode} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {said && <p className="said" lang={lang}>{said}</p>}
              {english && <p className="english">{english}</p>}
              {!said && mode === "you" && <p className="said">Tell her anything. Or keep quiet and keep walking.</p>}
            </motion.div>
          </AnimatePresence>
        )}
        {note && <p className="note" role="status">{note}</p>}
        {checks.length > 0 && <p className="dots" aria-label={`${checks.length} breath checks so far`}>{checks.map((c, i) => <i key={i} data-zone={c.reading?.ok ? c.reading.zone : "none"} />)}</p>}
        <div className="row">
          <button className="soft" onClick={onLeave}>End</button>
          {kind !== "example" && <button className="alarm" onClick={onUnwell}>I feel unwell</button>}
        </div>
      </section>
    </div>
  );
}
