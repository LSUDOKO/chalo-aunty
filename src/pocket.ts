/** What the Android app lends the page. In a browser this is missing and everything still works, screen on. */
type Pocket = {
  /** Keep the microphone and the walk alive behind a dark screen. */
  start(): void;
  stop(): void;
  /** Ring once a day at this many minutes after midnight, or never for -1. */
  remind(minute: number): void;
  /** Opens Android's share sheet with Aunty's voice note, an MP3 in base64. */
  share(text: string, mp3: string): void;
};
export const pocket = (window as { Pocket?: Pocket }).Pocket;
/** The "End walk" button on the notification. */
export const onPocketEnd = (f: () => void, signal: AbortSignal) => window.addEventListener("pocket-end", f, { signal });

const SITE = "https://chalo-aunty.adoranto737.workers.dev";
/** WhatsApp and friends take the MP3. Browsers that cannot share files share the words. */
export async function shareNote(text: string, mp3: string): Promise<void> {
  const words = `${text}\n${SITE}`;
  if (pocket) return pocket.share(words, mp3);
  const file = new File([Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0))], "aunty.mp3", { type: "audio/mpeg" });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: words });
    else if (navigator.share) await navigator.share({ text: words });
    else open(`https://wa.me/?text=${encodeURIComponent(words)}`, "_blank", "noopener");
  } catch (e) {
    if ((e as Error).name !== "AbortError") throw e; // closing the share sheet is not an error
  }
}
