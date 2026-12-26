import type { Lang } from "./data/languages";
import type { Gossip, Heard } from "./flow";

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
export const gossip = (said: string, before: string, lang: Lang, signal?: AbortSignal) =>
  call<Gossip>(`/api/gossip?lang=${lang}`, JSON.stringify({ said, before }), "application/json", signal);
