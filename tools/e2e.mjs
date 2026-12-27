// Drives the built app in a real Chrome against the real server.
// The "microphone" plays the example clips whenever the app says it is your turn.
// Usage: node tools/e2e.mjs http://localhost:5199 [screenshot folder]
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:5199", out = process.argv[3];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome-stable", args: ["--autoplay-policy=no-user-gesture-required"] });
const problems = [];
const fakeMic = () => {
  let ctx, dest;
  navigator.mediaDevices.getUserMedia = async () => { ctx = new AudioContext(); dest = ctx.createMediaStreamDestination(); return dest.stream; };
  window.say = async (url) => { const b = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()); const n = new AudioBufferSourceNode(ctx, { buffer: b }); n.connect(dest); n.start(); };
};
async function page(name, size) {
  const p = await (await browser.newContext({ viewport: size, deviceScaleFactor: 1 })).newPage();
  p.on("console", (m) => m.type() === "error" && !m.text().includes("ERR_INTERNET_DISCONNECTED") && problems.push(`${name}: ${m.text()}`));
  p.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
  await p.addInitScript(fakeMic);
  await p.goto(base);
  return p;
}
const shot = (p, name, full) => out && p.screenshot({ path: `${out}/${name}.jpg`, quality: 80, type: "jpeg", fullPage: full });
const wide = { width: 1440, height: 900 }, phone = { width: 390, height: 844 };
const only = process.argv[4]?.split(",");
const h1 = (p, text, timeout = 60_000) => p.getByRole("heading", { level: 1, name: text }).waitFor({ timeout });
const begin = async (p, button) => { await p.getByRole("button", { name: button }).click(); await p.getByRole("checkbox").check(); };

const runs = {
  async look() {
    for (const [n, s] of [["wide", wide], ["phone", phone]]) {
      const p = await page(n, s); await p.waitForTimeout(3000); await shot(p, `home-${n}`);
      await p.getByRole("slider").fill("3"); await p.waitForTimeout(1500); await p.locator(".demo").scrollIntoViewIfNeeded(); await shot(p, `home-${n}-full`, true);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) problems.push(`${n}: page is ${over}px too wide`);
      if (n === "phone") { await p.getByRole("button", { name: "Start tonight's walk" }).click(); await p.waitForTimeout(600); await shot(p, "ready-phone"); }
    }
  },
  async example() {
    const p = await page("example", wide);
    await p.getByRole("button", { name: "Hear how she does it" }).click(); await p.waitForTimeout(2500); await shot(p, "example-session");
    await h1(p, "That was hard work"); await p.waitForTimeout(1600); await shot(p, "example-result", true);
    const n = await p.locator(".compare .sentence i[data-s]").count(); if (n !== 4) problems.push(`example: expected 4 breaths, saw ${n}`);
  },
  async test() {
    const p = await page("test", phone);
    // Answers every turn, also when the app asks again, the way a person would.
    let done = false, turns = 0;
    const talker = (async () => {
      while (!done) {
        await p.locator('.session[data-mode="you"]').waitFor({ timeout: 150_000 });
        const resting = await p.locator(".session[data-take]").isVisible();
        await p.waitForTimeout(700); turns++;
        await p.evaluate((u) => window.say(u), resting ? "/example/hi-IN/rest.wav" : "/example/hi-IN/after.wav");
        if (turns === 1) await shot(p, "test-you");
        await p.locator('.session[data-mode="you"]').waitFor({ state: "detached", timeout: 40_000 });
      }
    })().catch(() => {});
    await begin(p, /two-minute test/); await p.getByRole("button", { name: /start$/ }).click();
    await h1(p, "Jumping jacks", 110_000); await p.waitForTimeout(1000); await shot(p, "test-jacks");
    await h1(p, "That was hard work", 110_000); done = true; await p.waitForTimeout(1500); await shot(p, "test-result", true);
    console.log(`     test took ${turns} turns`);
    await p.getByRole("button", { name: "About right" }).click();
    if (!(await p.evaluate(() => JSON.parse(localStorage["chalo-aunty"]).bases["hi-IN"]))) problems.push("test: resting voice not saved");
    void talker;
  },
  // Slow: a real three minute walk with live gossip and at least one breath check.
  async walk() {
    const p = await page("walk", phone); const said = new Set();
    let done = false;
    (async () => {
      while (!done) {
        await p.locator('.session[data-mode="you"]').waitFor({ timeout: 100_000 });
        const check = await p.getByRole("heading", { name: "Say it back" }).isVisible(), resting = await p.locator(".session[data-take]").isVisible();
        await p.waitForTimeout(700);
        if (check) await p.evaluate((u) => window.say(u), resting ? "/example/hi-IN/rest.wav" : "/example/hi-IN/after.wav");
        await p.locator('.session[data-mode="you"]').waitFor({ state: "detached", timeout: 40_000 });
      }
    })().catch(() => {});
    const look = setInterval(async () => { const s = await p.locator('.session[data-mode="aunty"] .said').first().innerText({ timeout: 300 }).catch(() => ""); if (s) said.add(s); }, 1500); look.unref();
    await begin(p, "Start tonight's walk"); await p.getByRole("radio", { name: "3 min" }).check(); await p.getByRole("button", { name: /start$/ }).click();
    await p.getByText("left").waitFor({ timeout: 90_000 }); await p.waitForTimeout(9000); await shot(p, "walk");
    await h1(p, /minutes with Aunty/, 280_000); done = true; clearInterval(look); await p.waitForTimeout(1200); await shot(p, "walk-result", true);
    const s = await p.evaluate(() => JSON.parse(localStorage["chalo-aunty"]).walks[0]);
    console.log(`     walked ${Math.round(s.seconds)} s, checks ${JSON.stringify(s.zones)}, ${said.size} different things said`);
    if (!s.zones.includes("hard")) problems.push("walk: no breath check was read");
    await p.getByRole("button", { name: "Send the family a voice note" }).click(); await p.locator("audio").waitFor({ timeout: 40_000 });
    console.log(`     family note: ${await p.locator(".family p").innerText()}`); await shot(p, "walk-note", true);
    await p.getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(900); await p.locator(".week").scrollIntoViewIfNeeded(); await shot(p, "home-week", true);
  },
  // Picking a language on the ordinary page changes the walking screens too.
  async language() {
    const p = await page("language", phone); await p.locator(".hero select").selectOption("ta-IN"); await p.locator("[data-go=walk]").click();
    await p.locator("form.card").waitFor(); const title = await p.locator("form.card h1").innerText(); if (!/[\u0b80-\u0bff]/.test(title)) problems.push(`language: the Tamil page says ${title}`);
  },
  // The sample note is read by Sarvam, and only a press sets the minutes.
  async doctor() {
    const p = await page("doctor", phone); await p.goto(`${base}/?app`); const ten = p.getByRole("radio", { name: "10 min" }); await ten.waitFor();
    await p.locator('.doctor input[type="file"]').setInputFiles("public/example/note.jpg"); await p.locator(".slip blockquote").waitFor({ timeout: 60_000 });
    if (!/20 min/.test(await p.locator(".slip blockquote").innerText())) problems.push("doctor: the words of the note are missing");
    if (!(await ten.isChecked())) problems.push("doctor: minutes changed without asking");
    await p.locator(".slip .go").click(); if (!(await p.getByRole("radio", { name: "20 min" }).isChecked())) problems.push("doctor: 20 minutes not set");
    await p.waitForTimeout(400); await shot(p, "doctor", true);
    await p.locator('.doctor input[type="file"]').setInputFiles("tools/rest-note.jpg"); await p.locator('.slip[data-kind="stop"]').waitFor({ timeout: 60_000 });
    if (!(await p.locator(".go.big").isDisabled())) problems.push("doctor: a walk can start although the note says rest");
    await shot(p, "doctor-rest", true); await p.locator(".slip .link").click(); if (await p.locator(".go.big").isDisabled()) problems.push("doctor: removing the note does not free the button");
  },
  // Losing the connection two minutes in must not lose the walk.
  async offline() {
    const p = await page("offline", phone);
    await p.addInitScript(() => { const real = performance.now.bind(performance); let skip = 0; window.jump = (ms) => { skip += ms; }; performance.now = () => real() + skip; const base = JSON.parse(localStorage["chalo-aunty"] ?? "null"); if (!base) localStorage["chalo-aunty"] = JSON.stringify({ lang: "en-IN", own: false, remind: -1, limit: 2.4, english: true, minutes: 10, turn: 0, consent: true, walks: [], bases: { "en-IN": { index: 0, at: Date.now(), take: { gaps: [], steps: [], coverage: 1, finished: true, seconds: 8 } } } }); });
    await p.goto(`${base}/?app`); await p.locator("[data-go=walk]").click(); await p.locator('.session[data-mode="you"]').waitFor({ timeout: 60_000 });
    await p.evaluate(() => window.jump(65_000)); await p.locator('.session[data-mode="quiet"]').waitFor({ timeout: 40_000 }); await p.context().setOffline(true);
    await h1(p, /minutes with Aunty/, 150_000); if ((await p.evaluate(() => JSON.parse(localStorage["chalo-aunty"]).walks.length)) !== 1) problems.push("offline: the walk was lost");
  },
  // The installed app: tonight's screen in every language, nothing cut off.
  async tonight() {
    const p = await page("tonight", phone); await p.goto(`${base}/?app`); await p.waitForTimeout(800); await shot(p, "tonight", true);
    const seen = new Set();
    for (const lang of await p.locator("select option").evaluateAll((o) => o.map((x) => x.value))) {
      await p.locator("select").selectOption(lang);
      const own = p.locator(".settings [role=switch]").first(); if (await own.count() && !(await own.isChecked())) await own.check();
      seen.add(await p.locator("[data-go=walk]").innerText()); await p.waitForTimeout(150);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) problems.push(`tonight ${lang}: ${over}px too wide`);
      if (/ta|hi/.test(lang)) await shot(p, `tonight-${lang}`);
    }
    if (seen.size !== 11) problems.push(`tonight: ${seen.size} of 11 languages`);
    await p.locator("[data-go=walk]").click(); await p.waitForTimeout(700); await shot(p, "ready-own");
  },
  async unwell() {
    const p = await page("unwell", phone);
    await begin(p, "Start tonight's walk"); await p.getByRole("button", { name: /start$/ }).click();
    await p.getByRole("button", { name: "I feel unwell" }).click(); await h1(p, "Stop and sit down"); await p.waitForTimeout(500); await shot(p, "stop");
  },
};
await Promise.all(Object.entries(runs).filter(([n]) => !only || only.includes(n)).map(([n, f]) => f().then(() => console.log("ok  ", n), (e) => { problems.push(`${n}: ${e.message.split("\n")[0]}`); })));
await browser.close();
problems.forEach((p) => console.log("FAIL", p));
process.exit(problems.length ? 1 : 0);
