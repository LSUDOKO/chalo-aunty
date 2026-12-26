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
export type Scene = { said: string; before: string; episode: number; beat: Beat };
export const gossip = (scene: Scene, lang: Lang, signal?: AbortSignal) =>
  call<Gossip>(`/api/gossip?lang=${lang}`, JSON.stringify(scene), "application/json", signal);
/** Aunty's voice note for the family. */
export const familyNote = (facts: { minutes: number; walks: number }, lang: Lang) =>
  call<{ text: string; audio: string }>(`/api/note?lang=${lang}`, JSON.stringify(facts), "application/json");
