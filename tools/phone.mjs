// Proves the Android app keeps a walk alive with the screen off, on a connected phone or emulator.
// Needs `wrangler dev --port 5199` and the debug APK installed. Usage: node tools/phone.mjs [screenshot folder]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const out = process.argv[2], app = "app.chaloaunty.debug";
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 5e7 }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => out && writeFileSync(`${out}/${n}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 5e7 }));
adb("reverse", "tcp:5199", "tcp:5199");
adb("shell", "pm", "clear", app);
for (const p of ["RECORD_AUDIO", "POST_NOTIFICATIONS"]) adb("shell", "pm", "grant", app, `android.permission.${p}`);
adb("shell", "input", "keyevent", "KEYCODE_WAKEUP"); adb("shell", "wm", "dismiss-keyguard");
adb("shell", "am", "start", "-W", "-n", `${app}/app.chaloaunty.MainActivity`);
await sleep(5000);
const pid = adb("shell", "pidof", app); adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
const target = (await (await fetch("http://localhost:9333/json")).json()).find((t) => t.type === "page");
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
ws.onclose = () => { console.log("FAIL the app closed"); process.exit(1); };
let id = 0; const waiting = new Map();
ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m); };
const run = async (code) => {
  const m = await new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: code, awaitPromise: true, returnByValue: true, userGesture: true } })); });
  if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description ?? "page error");
  return m.result?.result?.value;
};
const until = async (code, ms, what) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(500)) if (await run(code)) return; throw new Error(`waited too long for ${what}; page says: ${await run("document.querySelector('main')?.innerText.slice(0, 300)")}`); };
shot("phone-home");
// The real microphone is opened, so Android's rules apply to it. The walker's voice comes from the example clips.
await run(`(() => { const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); let ctx, dest;
  navigator.mediaDevices.getUserMedia = async (c) => { window.realMic = await real(c); ctx = new AudioContext(); dest = ctx.createMediaStreamDestination(); return dest.stream; };
  const say = async (u) => { const b = await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer()); const n = new AudioBufferSourceNode(ctx, { buffer: b }); n.connect(dest); n.start(); };
  const plain = window.fetch; window.heard = []; window.fetch = async (...a) => { const r = await plain(...a); if (String(a[0]).includes('/api/listen')) r.clone().json().then((j) => window.heard.push(String(a[0]).split('?')[1] + ' ' + a[1].body.size + ' ' + (j.words?.map((w) => w.text ?? w.word ?? w[0]).join(' ') ?? j.error))); return r; };
  let was; window.turns = 0; setInterval(() => { const s = document.querySelector(".session"), mode = s?.dataset.mode; if (mode === "you" && was !== "you" && s.dataset.sentence) { window.turns++; setTimeout(() => say(s.dataset.take ? "/example/hi-IN/rest.wav" : "/example/hi-IN/after.wav"), 700); } was = mode; }, 200); })()`);
await run(`(() => { document.querySelector("fieldset input[type=radio]").click(); setTimeout(() => document.querySelector("[data-go=walk]").click(), 300); })()`); await sleep(900);
await run(`(() => { const c = document.querySelector("form [type=checkbox]"); if (!c.checked) c.click(); })()`); await sleep(400); shot("phone-ready");
await run(`document.querySelector("form .go").click()`);
await until(`!!document.querySelector(".session")`, 8000, "the session"); await sleep(3000); shot("phone-session");
adb("shell", "input", "keyevent", "KEYCODE_SLEEP"); await sleep(1500);
const asleep = /mWakefulness=(Asleep|Dozing)/.test(adb("shell", "dumpsys", "power")); console.log("screen off:", asleep);
const mic = () => { const l = adb("shell", "dumpsys", "audio").split("\n").filter((x) => x.includes("pack:" + app) && /silenced/.test(x)); return l.length ? l.at(-1).match(/silenced:?\s*\w+|not silenced/)?.[0] : "no recorder"; };
const began = Date.now(), log = new Set();
let done = false;
while (!done && Date.now() - began < 330_000) {
  await sleep(15_000);
  done = await run(`!document.querySelector(".session")`);
  const state = `${await run("window.realMic?.getAudioTracks()[0]?.readyState + (window.realMic?.getAudioTracks()[0]?.muted ? ' muted' : '')")}, ${mic()}`;
  if (!done) log.add(state);
}
const walk = await run(`JSON.parse(localStorage["chalo-aunty"] ?? "{}").walks?.[0]`);
console.log("mic while dark:", [...log].join(" | ")); console.log("turns answered:", await run("window.turns"), "walk:", JSON.stringify(walk && { seconds: Math.round(walk.seconds), zones: walk.zones }));
if (!done || !walk) console.log("page says:", await run("document.querySelector('main')?.innerText.slice(0, 400)"));
console.log("heard:", await run("window.heard.join('\\n')"));
const service = adb("shell", "dumpsys", "activity", "services", app).includes("WalkService"); console.log("service left running:", service);
adb("shell", "input", "keyevent", "KEYCODE_WAKEUP"); adb("shell", "wm", "dismiss-keyguard"); await sleep(1500); shot("phone-done");

process.exit(asleep && done && walk?.zones.length && !service && ![...log].some((l) => /muted|silenced:? ?true|ended/.test(l)) ? 0 : 1);
