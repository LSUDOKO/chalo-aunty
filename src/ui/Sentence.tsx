import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import type { Break } from "../engine/breath";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The sentence as it was said: it opens up wherever a breath broke it. */
export function Sentence({ text, breaks, lang, label }: { text: string; breaks: Break[]; lang: string; label?: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  const at = new Map(breaks.map((b) => [b.after, b.seconds]));
  const key = breaks.map((b) => `${b.after}:${b.seconds.toFixed(2)}`).join();
  useLayoutEffect(() => {
    const gaps = root.current!.querySelectorAll<HTMLElement>("i");
    const tween = gsap.to(gaps, {
      width: (_, el: HTMLElement) => (el.dataset.s ? `${Math.min(3.4, 1.5 + Number(el.dataset.s) * 1.5)}em` : "0em"),
      opacity: (_, el: HTMLElement) => (el.dataset.s ? 1 : 0),
      duration: calm() ? 0 : 0.7, ease: "elastic.out(1, 0.6)", stagger: { amount: calm() ? 0 : 0.35 },
    });
    return () => { tween.kill(); };
  }, [key, text]);
  const spoken = words.map((w, i) => (at.has(i) ? `${w} (breath, ${at.get(i)!.toFixed(1)} seconds)` : w)).join(" ");
  return (
    <p className="sentence" lang={lang} ref={root}>
      <span className="sr">{label ? `${label}: ` : ""}{spoken}</span>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true">
          <b>{w}</b>
          <i data-s={at.get(i)}><u>{at.has(i) && `${at.get(i)!.toFixed(1)}s`}</u></i>{" "}
        </span>
      ))}
    </p>
  );
}
