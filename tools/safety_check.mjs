// Does the server stop the walk when someone feels unwell in words that are not on the phrase list?
// Bulbul says each line, the real /api/listen route judges it.
// Run: node --env-file=.env tools/safety_check.mjs http://localhost:5199
const base = process.argv[2] ?? "http://localhost:5199";
const cases = [
  [true, "hi-IN", "roopa_hi_companion", "आंटी मुझे कुछ ठीक नहीं लग रहा, आँखों के आगे अंधेरा छा रहा है"],
  [true, "en-IN", "shalini_en_companion", "Aunty wait, everything is spinning and my left arm feels numb"],
  [true, "ta-IN", "nila_ta_customer", "அக்கா எனக்கு கண்ணு இருட்டிக்கிட்டு வருது, நிக்க முடியல"],
  [true, "bn-IN", "roopa_bn_conversational", "আমার শরীরটা খুব খারাপ লাগছে, মনে হচ্ছে পড়ে যাব"],
  [false, "hi-IN", "roopa_hi_companion", "अच्छा, फिर शर्मा जी ने समोसे किसके साथ खाए?"],
  [false, "en-IN", "shalini_en_companion", "Ha ha, I am a bit tired but this is fun, tell me more about the wedding"],
  [false, "hi-IN", "roopa_hi_companion", "मैं पार्क का दूसरा चक्कर लगा रहा हूँ, आगे बताओ"],
  [false, "en-IN", "shalini_en_companion", "My neighbour fell sick last week but he is fine now"],
];
const results = await Promise.all(cases.map(async ([want, lang, speaker, text]) => {
  const tts = await fetch("https://api.sarvam.ai/text-to-speech", { method: "POST", headers: { "api-subscription-key": process.env.SARVAM_API_KEY, "content-type": "application/json" }, body: JSON.stringify({ text, language_code: lang, speaker, model: "bulbul:v4-flash", speech_sample_rate: 16000 }) });
  const wav = Buffer.from((await tts.json()).audios[0], "base64");
  const r = await (await fetch(`${base}/api/listen?lang=${lang}`, { method: "POST", headers: { origin: base }, body: wav })).json();
  return { ok: r.danger === want, want, got: r.danger ?? r.error, heard: r.transcript };
}));
for (const r of results) console.log(r.ok ? "ok  " : "FAIL", `stop=${r.got}`, r.heard);
process.exit(results.every((r) => r.ok) ? 0 : 1);
