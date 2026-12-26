"""Make the no-mic example in every language: the app's own voice clip, whole, then with four breaths cut in.

These are computer voices with known gaps, and the app says so. They show the pipeline, not a person.
Run: python3 tools/make_example.py [http://localhost:5199]   (needs numpy and ffmpeg)
With a server address it also saves what Sarvam heard, for the day the live limit is used up.
"""
import json, os, subprocess, sys, time, urllib.request, wave
import numpy as np
SR = 16000; rng = np.random.default_rng(3); CHECK = json.load(open("src/data/voice-check.json")); heard = {}
def breath(sec, level):
    n = int(sec*SR); f = np.fft.rfft(rng.normal(size=n)); f /= np.sqrt(np.arange(len(f))+1); y = np.fft.irfft(f, n)
    return y/y.std()*level*.35*np.hanning(n)
def save(path, y):
    with wave.open(path,"wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.clip(y,-32768,32767).astype(np.int16).tobytes())
for lang in sorted(k.split("/")[0] for k in CHECK if k.endswith("/s0")):
    os.makedirs(f"public/example/{lang}", exist_ok=True)
    raw = subprocess.run(["ffmpeg","-v","error","-i",f"public/voice/{lang}/s0.mp3","-ac","1","-ar",str(SR),"-f","s16le","-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(float); words = CHECK[f"{lang}/s0"]["words"]; level = np.abs(x).mean(); parts, last = [], 0
    for part, sec in [(.2,.6),(.42,.75),(.62,.55),(.75,.7)]:
        i = round(part*(len(words)-2)); at = int(SR*(words[i]["end"]+words[i+1]["start"])/2); parts += [x[last:at], breath(sec, level)]; last = at
    for name, y in ("rest", x), ("after", np.concatenate(parts+[x[last:]])):
        path = f"public/example/{lang}/{name}.wav"; save(path, y)
        if len(sys.argv) > 1:
            time.sleep(3.2)  # stay under the server's 20 calls a minute
            req = urllib.request.Request(f"{sys.argv[1]}/api/listen?lang={lang}&s=0", open(path,"rb").read(), {"origin": sys.argv[1], "content-type": "audio/wav"})
            heard.setdefault(lang, {})[name] = json.load(urllib.request.urlopen(req, timeout=40))["words"]
    print(lang, len(words), "words", round(len(x)/SR, 1), "s", flush=True)
if heard: json.dump(heard, open("src/data/example.json", "w"), ensure_ascii=False, separators=(",", ":"))
