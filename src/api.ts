import type { Advice } from "./engine/advice";
import type { Lang } from "./data/languages";
import type { Beat, Gossip, Heard } from "./flow";

async function call<T>(path: string, body: BodyInit, type: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", body, headers: { "content-type": type }, signal });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error("No connection just now.");
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}
export const listen = (wav: Blob, lang: Lang, sentence?: number, signal?: AbortSignal) =>
  call<Heard>(`/api/listen?lang=${lang}${sentence === undefined ? "" : `&s=${sentence}`}`, wav, "audio/wav", signal);
export type Scene = { said: string; before: string; episode: number; beat: Beat; /** Also send the meaning in English. */ english: boolean };
export const gossip = (scene: Scene, lang: Lang, signal?: AbortSignal) =>
  call<Gossip>(`/api/gossip?lang=${lang}`, JSON.stringify(scene), "application/json", signal);
/** Phones take huge photos. Shrink it here, which also drops the place and time stored inside it. */
export async function shrink(photo: Blob): Promise<Blob> {
  const image = await createImageBitmap(photo, { imageOrientation: "from-image" });
  for (const side of [1800, 1300, 900]) {
    const k = Math.min(1, side / Math.max(image.width, image.height)), canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (jpeg && jpeg.size < 900_000) return jpeg;
  }
  throw new Error("That photo is too large.");
}
export const advice = async (photo: Blob, lang: Lang) => call<Advice>(`/api/advice?lang=${lang}`, await shrink(photo), "image/jpeg");
/** Aunty's voice note for the family. */
export const familyNote = (facts: { minutes: number; walks: number }, lang: Lang) =>
  call<{ text: string; audio: string }>(`/api/note?lang=${lang}`, JSON.stringify(facts), "application/json");
