import { useSay } from "../data/words";
import { thisWeek, type Saved } from "../store";

/** Seven evenings, today last. A walked evening lights its lamp. */
export function Week({ saved }: { saved: Saved }) {
  const say = useSay(), walks = thisWeek(saved.walks), day = 86_400_000;
  const nights = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * day));
  const minutes = Math.round(walks.reduce((s, w) => s + w.seconds, 0) / 60);
  return (
    <div className="week">
      <h2>{say("week")}</h2>
      <ol>{nights.map((d) => {
        const lit = walks.some((w) => new Date(w.at).toDateString() === d.toDateString());
        return <li key={d.toDateString()} data-lit={lit || undefined} aria-label={`${d.toLocaleDateString("en-IN", { weekday: "long" })}${lit ? ", walked" : ""}`}><i /><span aria-hidden="true">{d.toLocaleDateString("en-IN", { weekday: "narrow" })}</span></li>;
      })}</ol>
      <p>{walks.length ? say("weekWalks", { n: walks.length, m: minutes }) : say("weekEmpty")}</p>
    </div>
  );
}
