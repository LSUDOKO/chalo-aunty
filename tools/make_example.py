"""Make the no-mic example: the app's own Hindi voice clip, whole, then with four breaths cut in.

This is a computer voice with known gaps, and the app says so. It shows the pipeline, not a person.
Run: python3 tools/make_example.py   (needs numpy and ffmpeg)
"""
import json, os, subprocess, wave
import numpy as np
SR = 16000; os.makedirs("public/example", exist_ok=True); rng = np.random.default_rng(3)
raw = subprocess.run(["ffmpeg","-v","error","-i","public/voice/hi-IN/s0.mp3","-ac","1","-ar",str(SR),"-f","s16le","-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.int16).astype(float); words = json.load(open("src/data/voice-check.json"))["hi-IN/s0"]["words"]
def breath(sec):
    n = int(sec*SR); f = np.fft.rfft(rng.normal(size=n)); f /= np.sqrt(np.arange(len(f))+1); y = np.fft.irfft(f, n)
    return y/y.std()*np.abs(x).mean()*.35*np.hanning(n)
def save(name, y):
    with wave.open(f"public/example/{name}.wav","wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.clip(y,-32768,32767).astype(np.int16).tobytes())
save("rest", x); parts, last = [], 0
for i, sec in [(4,.6),(9,.75),(14,.55),(19,.7)]:
    at = int(SR*(words[i]["end"]+words[i+1]["start"])/2); parts += [x[last:at], breath(sec)]; last = at
save("after", np.concatenate(parts+[x[last:]])); print(len(words), "words", len(x)/SR, "s")
