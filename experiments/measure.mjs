// How well does the breath engine find breaths, in all 11 languages, with background noise?
// Each app sentence (computer voice) is sent to Saaras twice with pink noise at 10 dB SNR:
// once untouched, to count false alarms, and once with three breaths of 0.5 to 0.8 s cut in.
// Run: node --experimental-strip-types --env-file=.env experiments/measure.mjs   (needs ffmpeg, about a minute)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { compare, readTake } from "../src/engine/breath.ts";
const SR = 16000, known = JSON.parse(readFileSync("src/data/voice-check.json")), speech = JSON.parse(readFileSync("src/data/speech.json"));
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function pink(n) { let a = 0, b = 0, c = 0; return Float64Array.from({ length: n }, () => { const w = rand() * 2 - 1; a = .997 * a + .029 * w; b = .985 * b + .032 * w; c = .95 * c + .048 * w; return (a + b + c + w * .05) * 3; }); }
const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
function wav(x) { const b = Buffer.alloc(44 + x.length * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v))), 44 + i * 2)); return b; }
async function hear(x, lang) {
  for (let t = 0; ; t++) {
    const f = new FormData(); f.set("file", new File([wav(x)], "a.wav", { type: "audio/wav" }));
    for (const [k, v] of Object.entries({ model: "saaras:v4", mode: "verbatim", language_code: lang, timestamp_granularity: "word" })) f.set(k, v);
    try { const r = await fetch("https://api.sarvam.ai/speech-to-text", { method: "POST", headers: { "api-subscription-key": process.env.SARVAM_API_KEY }, body: f, signal: AbortSignal.timeout(20000) }); if (r.ok) return (await r.json()).words; if (t > 3) throw new Error(String(r.status)); } catch (e) { if (t > 3) throw e; }
    await new Promise((r) => setTimeout(r, 2000 * (t + 1)));
  }
}
const jobs = Object.keys(speech).flatMap((lang) => [0, 1, 2].map((i) => ({ lang, i }))), rows = [];
async function run({ lang, i }) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", `public/voice/${lang}/s${i}.mp3`, "-ac", "1", "-ar", String(SR), "-f", "s16le", "-"], { maxBuffer: 1e8 });
  const x = Float64Array.from(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2)), level = rms(x), words = known[`${lang}/s${i}`].words, sentence = speech[lang].sentences[i];
  const rest = readTake(sentence, words), noisy = (y) => { const p = pink(y.length), k = level / 10 ** .5 / rms(p); return y.map((v, j) => v + p[j] * k); };
  const cuts = [.25, .5, .75].map((f) => Math.round(f * (words.length - 2))), parts = []; let last = 0;
  for (const c of cuts) { const at = Math.round(SR * (words[c].end + words[c + 1].start) / 2), n = Math.round(SR * (.5 + rand() * .3)), p = pink(n), r = rms(p); parts.push(x.subarray(last, at), p.map((v, j) => v / r * level * .15 * Math.sin(Math.PI * j / n))); last = at; }
  parts.push(x.subarray(last)); const broken = new Float64Array(parts.reduce((s, p) => s + p.length, 0)); parts.reduce((at, p) => (broken.set(p, at), at + p.length), 0);
  const [a, b] = await Promise.all([hear(noisy(x), lang), hear(noisy(broken), lang)]);
  const calm = compare(rest, readTake(sentence, a)), hard = compare(rest, readTake(sentence, b));
  // A cut is found when a break is reported on that word or a neighbour: scripts split words differently.
  const map = readTake(sentence, words).gaps.length / words.length;
  const found = hard.ok ? cuts.filter((c) => hard.breaks.some((k) => Math.abs(k.after - c * map) <= 1.6)).length : 0;
  rows.push({ lang, i, falseAlarms: calm.ok ? calm.breaks.length : null, found: hard.ok ? found : null, extra: hard.ok ? hard.breaks.length - found : null });
}
await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = jobs.shift()); ) await run(j); }));
rows.sort((a, b) => a.lang.localeCompare(b.lang) || a.i - b.i);
const sum = (k) => rows.reduce((s, r) => s + (r[k] ?? 0), 0), heardCalm = rows.filter((r) => r.falseAlarms !== null).length, heardHard = rows.filter((r) => r.found !== null).length;
const out = { clips: rows.length, untouched: { read: heardCalm, falseAlarms: sum("falseAlarms") }, broken: { read: heardHard, breaths: heardHard * 3, found: sum("found"), extra: sum("extra") }, rows };
writeFileSync("experiments/measure.json", JSON.stringify(out, null, 1));
console.log(JSON.stringify({ ...out, rows: undefined })); rows.filter((r) => r.falseAlarms !== 0 || r.found !== 3 || r.extra).forEach((r) => console.log(JSON.stringify(r)));
