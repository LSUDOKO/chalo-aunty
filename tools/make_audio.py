"""Pre-render every sentence and fixed line, and measure how well Saaras hears each one back.

Fixed text ships as static MP3 so a walk never waits on a network voice call.
Writes public/voice/<lang>/<name>.mp3 and src/data/voice-check.json. Resumes where it stopped.
Run: set -a; . ./.env; set +a; python3 tools/make_audio.py   (needs ffmpeg)
"""
import base64, concurrent.futures as cf, difflib, hashlib, json, os, re, subprocess, time, urllib.error, urllib.request, uuid
KEY = os.environ["SARVAM_API_KEY"]
VOICE = {"en-IN":"shalini_en_companion","hi-IN":"roopa_hi_companion","bn-IN":"roopa_bn_conversational","ta-IN":"nila_ta_customer","te-IN":"kavitha_te_conversation","kn-IN":"chaitra_kn_conversation","ml-IN":"anagha_ml_companion","mr-IN":"ishita_mr_conversational","gu-IN":"pooja_gu_conversational","pa-IN":"harpreet_pa_narration","od-IN":"rashmita_or_companion"}
CHECK = "src/data/voice-check.json"
def post(path, data, ctype="application/json"):
    r = urllib.request.Request("https://api.sarvam.ai"+path, data, {"api-subscription-key": KEY, "Content-Type": ctype})
    for w in (2, 5, 10, None):
        try: return json.load(urllib.request.urlopen(r, timeout=25))
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503) or w is None: raise RuntimeError(f"{path} {e.code} {e.read()[:200]}")
        except (urllib.error.URLError, TimeoutError):
            if w is None: raise
        time.sleep(w)
flat = lambda s: "".join(re.findall(r"[^\W_]|[\u0900-\u0d7f]", s.lower())).replace("।", "")
def one(job):
    lang, name, text, sig = job
    mp3 = f"public/voice/{lang}/{name}.mp3"; os.makedirs(os.path.dirname(mp3), exist_ok=True)
    wav = base64.b64decode(post("/text-to-speech", json.dumps(dict(text=text, language_code=lang, speaker=VOICE[lang], model="bulbul:v4-flash", speech_sample_rate=24000)).encode())["audios"][0])
    subprocess.run(["ffmpeg","-v","error","-y","-i","pipe:0","-af","loudnorm=I=-16:TP=-1.5","-ar","24000","-b:a","64k",mp3], input=wav, check=True)
    B = uuid.uuid4().hex
    body = b"".join(f'--{B}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in dict(model="saaras:v4", mode="verbatim", language_code=lang, timestamp_granularity="word").items())
    body += f'--{B}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n'.encode()+open(mp3,"rb").read()+f"\r\n--{B}--\r\n".encode()
    r = post("/speech-to-text", body, f"multipart/form-data; boundary={B}")
    heard = r["transcript"]
    return f"{lang}/{name}", dict(sig=sig, match=round(difflib.SequenceMatcher(None, flat(text), flat(heard), autojunk=False).ratio(), 2), text=text, heard=heard, words=r["words"] if name.startswith("s") and name[1:].isdigit() else None)
data = json.load(open("src/data/speech.json")); done = json.load(open(CHECK)) if os.path.exists(CHECK) else {}
jobs = []
for lang, d in data.items():
    for name, text in [(f"s{i}", s) for i, s in enumerate(d["sentences"])] + list(d["lines"].items()):
        sig = hashlib.sha1((VOICE[lang]+text).encode()).hexdigest()[:10]
        if done.get(f"{lang}/{name}", {}).get("sig") != sig or not os.path.exists(f"public/voice/{lang}/{name}.mp3"): jobs.append((lang, name, text, sig))
print(len(jobs), "to make", flush=True); fails = 0
with cf.ThreadPoolExecutor(6) as ex:
    for f in cf.as_completed([ex.submit(one, j) for j in jobs]):
        try: k, v = f.result()
        except Exception as e: fails += 1; print("FAILED", repr(e)[:160], flush=True); continue
        done[k] = v; json.dump(done, open(CHECK, "w"), ensure_ascii=False, indent=0, sort_keys=True)
print(len(done), "done", fails, "failed")
for k, v in sorted(done.items()):
    if v["match"] < .9: print(k, v["match"], "\n  said ", v["text"], "\n  heard", v["heard"])
