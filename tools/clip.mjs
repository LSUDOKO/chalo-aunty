// Records the no-mic example with its sound, as a short clip for progress updates.
// Usage: node tools/clip.mjs http://localhost:5199 out.mp4   (needs ffmpeg)
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { chromium } from "playwright";
const [base, out] = process.argv.slice(2), dir = mkdtempSync(`${tmpdir()}/clip-`), size = { width: 1280, height: 720 };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome-stable", args: ["--autoplay-policy=no-user-gesture-required"] });
const context = await browser.newContext({ viewport: size, recordVideo: { dir, size } }), p = await context.newPage(), t0 = Date.now(), now = () => (Date.now() - t0) / 1000;
await p.addInitScript(() => { const start = AudioBufferSourceNode.prototype.start; window.starts = []; AudioBufferSourceNode.prototype.start = function (...a) { window.starts.push([Date.now(), this.buffer.duration]); return start.apply(this, a); }; });
await p.goto(base); await p.waitForTimeout(1500); await p.getByRole("button", { name: "Hear how she does it" }).click();
await p.getByRole("heading", { name: "That was hard work" }).waitFor({ timeout: 60_000 }); await p.waitForTimeout(6500);
const starts = (await p.evaluate(() => window.starts)).map(([t]) => (t - t0) / 1000), end = now(), video = await p.video().path();
await context.close(); await browser.close();
const from = starts[1] - 0.6, files = ["public/example/hi-IN/after.wav", "public/voice/hi-IN/hard.mp3"];
const delays = files.map((_, i) => Math.round((starts[i + 1] - from) * 1000));
execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(from), "-i", video, ...files.flatMap((f) => ["-i", f]), "-filter_complex", `[1]adelay=${delays[0]}:all=1[a];[2]adelay=${delays[1]}:all=1[b];[a][b]amix=2:normalize=0,apad[s]`, "-map", "0:v", "-map", "[s]", "-t", String(Math.min(end - from, 19)), "-r", "30", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", out]);
console.log(out, "starts", starts.map((s) => s.toFixed(1)).join(" "), "length", (end - from).toFixed(1));
