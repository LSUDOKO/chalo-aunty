import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import type { Break } from "../engine/breath";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The sentence on a strip of paper. It tears wherever a breath broke it. */
export function Sentence({ text, breaks, lang, label }: { text: string; breaks: Break[]; lang: string; label?: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  const at = new Map(breaks.map((b) => [b.after, b.seconds]));
  const key = breaks.map((b) => `${b.after}:${b.seconds.toFixed(2)}`).join();
  useLayoutEffect(() => {
    const el = root.current!, still = calm();
    const tears = gsap.to(el.querySelectorAll<HTMLElement>("i"), {
      width: (_, i: HTMLElement) => (i.dataset.s ? `${Math.min(3.6, 1.7 + Number(i.dataset.s) * 1.5)}em` : "0em"),
      opacity: (_, i: HTMLElement) => (i.dataset.s ? 1 : 0),
      duration: still ? 0 : 0.75, ease: "elastic.out(1, 0.55)", stagger: { amount: still ? 0 : 0.35 },
    });
    // Each torn piece settles at its own small angle.
    const lift = gsap.to(el.querySelectorAll<HTMLElement>("b"), { y: (_, b: HTMLElement) => (key ? Number(b.dataset.piece) % 2 * 5 - 2 : 0), duration: still ? 0 : 0.6, ease: "back.out(2)" });
    return () => { tears.kill(); lift.kill(); };
  }, [key, text]);
  const spoken = words.map((w, i) => (at.has(i) ? `${w} (breath, ${at.get(i)!.toFixed(1)} seconds)` : w)).join(" ");
  let piece = 0;
  return (
    <p className="sentence" lang={lang} ref={root}>
      <span className="sr">{label ? `${label}: ` : ""}{spoken}</span>
      {words.map((w, i) => {
        const mine = piece;
        if (at.has(i)) piece++;
        return (
          <span key={i} aria-hidden="true">
            <b data-piece={mine} data-tear={`${i === 0 || at.has(i - 1) ? "l" : ""}${i === words.length - 1 || at.has(i) ? "r" : ""}`}>{w}</b>
            <i data-s={at.get(i)}><u>{at.has(i) && `${at.get(i)!.toFixed(1)} s`}</u></i><wbr />
          </span>
        );
      })}
    </p>
  );
}
