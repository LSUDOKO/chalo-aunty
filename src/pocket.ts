/** What the Android app lends the page. In a browser this is missing and everything still works, screen on. */
type Pocket = {
  /** Keep the microphone and the walk alive behind a dark screen. */
  start(): void;
  stop(): void;
  /** Ring once a day at this many minutes after midnight, or never for -1. */
  remind(minute: number): void;
};
export const pocket = (window as { Pocket?: Pocket }).Pocket;
/** The "End walk" button on the notification. */
export const onPocketEnd = (f: () => void, signal: AbortSignal) => window.addEventListener("pocket-end", f, { signal });
