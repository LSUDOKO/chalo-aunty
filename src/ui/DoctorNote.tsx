import { useState } from "react";
import { advice } from "../api";
import type { Lang } from "../data/languages";
import { useSay } from "../data/words";
import type { Advice } from "../engine/advice";

/** A photo of the doctor's note sets the length of the walk. The walker always presses the button that does it. */
export function DoctorNote({ lang, onMinutes, onRest }: { lang: Lang; onMinutes(m: number): void; /** The note on the table says to rest, so no walk can start. */ onRest?(rest: boolean): void }) {
  const say = useSay();
  const [state, setState] = useState<"idle" | "reading" | { error: string } | Advice>("idle");
  const [set, setSet] = useState(false);
  const read = async (photo?: Blob) => {
    if (!photo) return;
    setState("reading"); setSet(false);
    try { const a = await advice(photo, lang); setState(a); onRest?.(a.kind === "stop"); }
    catch (e) { setState({ error: (e as Error).name === "InvalidStateError" ? say("doctorUnread") : (e as Error).message }); }
  };
  const found = typeof state === "object" && "kind" in state ? state : null;
  return (
    <section className="doctor">
      <label className="soft">{say(state === "reading" ? "doctorReading" : "doctor")}
        <input type="file" accept="image/*" disabled={state === "reading"} onClick={(e) => { e.currentTarget.value = ""; /* so the same photo can be chosen again; clearing after the choice makes Android drop the photo while it is being read */ }} onChange={(e) => read(e.target.files?.[0])} />
      </label>
      {!found && <p className="hint">{typeof state === "object" && "error" in state ? state.error : say("doctorHint")}</p>}
      {state === "idle" && <button type="button" className="link" onClick={async () => read(await (await fetch("/example/note.jpg")).blob())}>{say("doctorSample")}</button>}
      {found && (
        <div className="slip" role="status" data-kind={found.kind}>
          {found.kind === "none" && <p>{say("doctorNone")}</p>}
          {found.kind === "stop" && <><h3>{say("doctorStop")}</h3>{found.words && <blockquote>{found.words}</blockquote>}<button type="button" className="link" onClick={() => { setState("idle"); onRest?.(false); }}>{say("doctorRemove")}</button></>}
          {found.kind === "walk" && <>
            <h3>{say("doctorSays")}</h3>
            <blockquote>{found.words}</blockquote>
            {found.care && <p>{say("doctorCare")} <q>{found.care}</q></p>}
            {found.long && <p>{say("doctorLong")}</p>}
            {found.minutes > 0 && <button type="button" className="go" disabled={set} onClick={() => { onMinutes(found.minutes); setSet(true); }}>{say(set ? "doctorDone" : "doctorSet", { n: found.minutes })}</button>}
          </>}
        </div>
      )}
    </section>
  );
}
