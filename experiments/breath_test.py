"""Does Saaras v4 word timing show breath gaps?

Bulbul speaks one sentence. We cut it at known words, insert breath-like noise of a known
length, add street-like noise, and compare the gaps Saaras reports with the gaps we inserted.
Run: set -a; . ./.env; set +a; python3 experiments/breath_test.py   (needs numpy, ~60 s, about 1 rupee)
"""
import base64, concurrent.futures as cf, io, json, os, urllib.request, uuid, wave
import numpy as np
KEY, SR, OUT = os.environ["SARVAM_API_KEY"], 16000, "experiments/audio"
os.makedirs(OUT, exist_ok=True)
SENT = {
 "hi-IN": ("aparna_hi_customer", "कल शाम को शर्मा जी की बेटी नई लाल गाड़ी में बैठकर सीधे बाज़ार गई और सबके लिए गरम जलेबी लेकर आई"),
 "ta-IN": ("gokul_ta_narration", "நேற்று மாலை பக்கத்து வீட்டு அக்கா புது சிவப்பு காரில் ஏறி நேராக கடைக்கு போய் எல்லோருக்கும் சூடான ஜிலேபி வாங்கி வந்தாங்க"),
}
def post(path, body, ctype):
    r = urllib.request.Request("https://api.sarvam.ai"+path, body, {"api-subscription-key": KEY, "Content-Type": ctype})
    try: return json.load(urllib.request.urlopen(r, timeout=60))
    except urllib.error.HTTPError as e: raise SystemExit(f"{path} {e.code} {e.read()[:300]}")
def tts(text, lang, spk):
    j = post("/text-to-speech", json.dumps(dict(text=text, language_code=lang, speaker=spk, model="bulbul:v4-flash", speech_sample_rate=SR)).encode(), "application/json")
    w = wave.open(io.BytesIO(base64.b64decode(j["audios"][0])))
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float)
def wav(x):
    b = io.BytesIO(); w = wave.open(b, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(np.clip(x, -32768, 32767).astype(np.int16).tobytes()); w.close(); return b.getvalue()
def stt(x, lang):
    B = uuid.uuid4().hex; f = dict(model="saaras:v4", mode="verbatim", language_code=lang, timestamp_granularity="word")
    body = b"".join(f'--{B}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in f.items())
    body += f'--{B}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode()+wav(x)+f"\r\n--{B}--\r\n".encode()
    return post("/speech-to-text", body, f"multipart/form-data; boundary={B}")["words"]
def gaps(ws): return [(b["start"]-a["end"]) for a, b in zip(ws, ws[1:])]
rng = np.random.default_rng(1)
def pink(n):
    f = np.fft.rfft(rng.normal(size=n)); f /= np.sqrt(np.arange(len(f))+1); y = np.fft.irfft(f, n); return y/y.std()
def noisy(x, snr): return x if snr is None else x + pink(len(x))*np.sqrt((x**2).mean())/10**(snr/20)
def run(lang):
    spk, text = SENT[lang]; x = tts(text, lang, spk); base = stt(x, lang); rows = []
    print(f"\n{lang}: {len(base)} words, {len(x)/SR:.1f}s, resting gaps max {max(gaps(base)):.2f}s\n  ", " ".join(w["text"] for w in base))
    def case(a):
        cuts, dur, snr = a; pieces, last = [], 0
        for c in cuts:
            at = int(SR*(base[c]["end"]+base[c+1]["start"])/2); n = int(dur*SR)
            pieces += [x[last:at], pink(n)*np.abs(x).mean()*.25*np.hanning(n)]; last = at
        y = noisy(np.concatenate(pieces+[x[last:]]), snr); ws = stt(y, lang); g = gaps(ws)
        return cuts, dur, snr, ws, g
    n = len(base); C2, C4 = [n//3, 2*n//3], [n//5, 2*n//5, 3*n//5, 4*n//5]
    jobs = [([], 0, None), ([], 0, 10), ([], 0, 5), (C2, .4, None), (C2, .6, None), (C4, .4, None), (C4, .6, None), (C4, .6, 10), (C4, .6, 5)]
    with cf.ThreadPoolExecutor(5) as ex:
        for cuts, dur, snr, ws, g in ex.map(case, jobs):
            found = [i for i, v in enumerate(g) if v >= .25]
            print(f"   inserted {len(cuts)} x {dur}s noise={snr}dB -> words {len(ws)}, gaps>=0.25s {len(found)} at {found} (true {cuts}) sizes {[round(g[i],2) for i in found]}")
for l in SENT: run(l)
