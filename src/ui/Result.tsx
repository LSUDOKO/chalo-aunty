import { useState } from "react";
import { familyNote } from "../api";
import { EPISODES } from "../data/episodes";
import type { Lang } from "../data/languages";
import speech from "../data/speech.json";
import { episodeWords, useSay } from "../data/words";
import type { Reading, Zone } from "../engine/breath";
import type { Walk } from "../flow";
import { shareNote } from "../pocket";
import { thisWeek, type Saved } from "../store";
import { Sentence } from "./Sentence";
import { Week } from "./Week";

const POSE: Record<Zone, string> = { easy: "faster", right: "gate", hard: "slow" };
const TITLE = { easy: "easyTitle", right: "rightTitle", hard: "hardTitle" } as const, BODY = { easy: "easyBody", right: "rightBody", hard: "hardBody" } as const;
const ZONE = { easy: "zoneEasy", right: "zoneRight", hard: "zoneHard", none: "zoneNone" } as const;
const EnglishToo = ({ lang, line }: { lang: Lang; line: Zone | "stop" }) => (
  <blockquote><p lang={lang}>{speech[lang].lines[line]}</p>{lang !== "en-IN" && <p className="english" lang="en">{speech["en-IN"].lines[line]}</p>}</blockquote>
);

export function CheckResult({ reading, lang, index, example, onFelt, onAgain, onHome, onWalk }: { reading: Reading; lang: Lang; index: number; example?: "live" | "saved"; onFelt(f: "easier" | "harder"): void; onAgain(): void; onHome(): void; onWalk(): void }) {
  const say = useSay();
  const [felt, setFelt] = useState<string>();
  if (!reading.ok) return null;
  const text = speech[lang].sentences[index]!;
  return (
    <article className="glass card wide" data-zone={reading.zone}>
      <img className="pose" src={`/art/${POSE[reading.zone]}.webp`} alt="" />
      <h1>{say(TITLE[reading.zone])}</h1>
      <p className="lead">{say(BODY[reading.zone], { n: reading.breaks.length })}</p>
      <div className="compare">
        <h2>{say("sitting")}</h2><Sentence text={text} breaks={[]} lang={lang} label={say("sitting")} />
        <h2>{say(example ? "withBreaths" : "afterJacks")}</h2><Sentence text={text} breaks={reading.breaks} lang={lang} label={say(example ? "withBreaths" : "afterJacks")} />
      </div>
      <EnglishToo lang={lang} line={reading.zone} />
      {example ? <p className="note">{say(example === "live" ? "exampleLive" : "exampleSaved")}</p> : (
        <fieldset className="felt" disabled={!!felt}><legend>{say(felt ? "feltThanks" : "felt")}</legend>
          {([["feltEasier", "easier"], ["feltRight", null], ["feltHarder", "harder"]] as const).map(([name, f]) => <button key={name} type="button" aria-pressed={felt === name} onClick={() => { setFelt(name); if (f) onFelt(f); }}>{say(name)}</button>)}
        </fieldset>
      )}
      <div className="row"><button className="go" onClick={onWalk}>{say("goWalk")}</button><button className="soft" onClick={onAgain}>{say(example ? "again" : "testAgain")}</button><button className="link" onClick={onHome}>{say("home")}</button></div>
    </article>
  );
}

function Family({ minutes, walks, lang }: { minutes: number; walks: number; lang: Lang }) {
  const say = useSay();
  const [state, setState] = useState<"idle" | "making" | { text: string; audio: string } | { error: string }>("idle");
  const make = () => { setState("making"); familyNote({ minutes, walks }, lang).then(setState, (e: Error) => setState({ error: e.message })); };
  return (
    <section className="family">
      <h2>{say("family")}</h2>
      {typeof state === "object" && "audio" in state ? (
        <>
          <p lang={lang}>{state.text}</p>
          <audio controls src={`data:audio/mpeg;base64,${state.audio}`} />
          <button className="go" onClick={() => shareNote(state.text, state.audio)}>{say("familySend")}</button>
        </>
      ) : (
        <>
          <p>{typeof state === "object" ? state.error : say("familyHint")}</p>
          <button className="soft" disabled={state === "making"} onClick={make}>{say(state === "making" ? "familyMaking" : "family")}</button>
        </>
      )}
    </section>
  );
}

export function WalkResult({ walk, lang, index, episode, saved, onHome }: { walk: Walk; lang: Lang; index: number; episode: number; saved: Saved; onHome(): void }) {
  const say = useSay(), minutes = Math.max(1, Math.round(walk.seconds / 60));
  const heard = walk.checks.filter((c) => c.reading?.ok).length;
  return (
    <article className="glass card wide">
      <h1>{say("walked", { n: minutes })}</h1>
      <p className="lead">{heard ? say("walkedChecks", { n: heard }) : say("walkedNone")}</p>
      {walk.last && (
        <section className="cliff">
          <img src={`/art/ep${episode + 1}.webp`} alt="" width="720" height="720" />
          <div><h2>{episodeWords(say, episode).title}</h2><p lang={lang}>{walk.last}</p>{walk.english && <p className="english" lang="en">{walk.english}</p>}<p>{say(episode === EPISODES.length - 1 ? "theEnd" : "toBeContinued")}</p></div>
        </section>
      )}
      <ol className="trail">{walk.checks.map((c, i) => (
        <li key={i} data-zone={c.reading?.ok ? c.reading.zone : "none"}>
          <h2>{say("minute", { n: Math.max(1, Math.round(c.at / 60)) })}: {say(ZONE[c.reading?.ok ? c.reading.zone : "none"])}</h2>
          {c.reading?.ok && <Sentence text={speech[lang].sentences[index]!} breaks={c.reading.breaks} lang={lang} />}
        </li>))}
      </ol>
      <Family minutes={minutes} walks={thisWeek(saved.walks).length} lang={lang} />
      <Week saved={saved} />
      <div className="row"><button className="go" onClick={onHome}>{say("done")}</button></div>
    </article>
  );
}

export function NoReading({ why, onAgain, onHome }: { why: string; onAgain(): void; onHome(): void }) {
  const say = useSay();
  return <article className="glass card"><h1>{say("noReading")}</h1><p className="lead">{why}</p><div className="row"><button className="go" onClick={onAgain}>{say("tryAgain")}</button><button className="soft" onClick={onHome}>{say("home")}</button></div></article>;
}

export function StopNow({ lang, onHome }: { lang: Lang; onHome(): void }) {
  const say = useSay();
  return <article className="card stop" role="alert"><h1>{say("stopTitle")}</h1><EnglishToo lang={lang} line="stop" /><a className="call" href="tel:112">{say("call")}</a><p>{say("stopBody")}</p><button className="soft" onClick={onHome}>{say("fine")}</button></article>;
}
