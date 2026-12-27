import { useState } from "react";
import { useSay } from "../data/words";
import { weekReport } from "../engine/report";
import { thisWeek, type Saved } from "../store";

/** Seven evenings, today last. A walked evening lights its lamp. */
export function Week({ saved }: { saved: Saved }) {
  const say = useSay(), walks = thisWeek(saved.walks), day = 86_400_000;
  const nights = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * day));
  const minutes = Math.round(walks.reduce((s, w) => s + w.seconds, 0) / 60);
  const report = weekReport(saved.walks, saved.goal).text, [copied, setCopied] = useState(false);
  // The Android app's page has no share sheet for plain words, so there the report is copied.
  const share = () => (navigator.share ? navigator.share({ text: report }) : navigator.clipboard.writeText(report).then(() => setCopied(true))).catch(() => {});
  return (
    <div className="week">
      <h2>{say("week")}</h2>
      <ol>{nights.map((d) => {
        const lit = walks.some((w) => new Date(w.at).toDateString() === d.toDateString());
        return <li key={d.toDateString()} data-lit={lit || undefined} aria-label={`${d.toLocaleDateString("en-IN", { weekday: "long" })}${lit ? ", walked" : ""}`}><i /><span aria-hidden="true">{d.toLocaleDateString("en-IN", { weekday: "narrow" })}</span></li>;
      })}</ol>
      <p>{walks.length ? say("weekWalks", { n: walks.length, m: minutes }) : say("weekEmpty")}</p>
      {saved.walks.length > 0 && (
        <details className="report">
          <summary>{say("report")}</summary>
          <p className="hint">{say("reportHint")}</p>
          <pre lang="en">{report}</pre>
          <button type="button" className="soft" onClick={share}>{say(copied ? "reportCopied" : "reportShare")}</button>
        </details>
      )}
    </div>
  );
}
