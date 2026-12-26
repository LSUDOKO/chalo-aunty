"""Draft the gossip sentences for every language, then check that Bulbul can say them and Saaras hears them back.

Sarvam 105B writes the draft, Mayura translates it back to English so a person can review it.
Run: set -a; . ./.env; set +a; python3 tools/make_sentences.py > /dev/null
"""
import base64, concurrent.futures as cf, difflib, json, os, re, sys, time, urllib.request, uuid
KEY = os.environ["SARVAM_API_KEY"]
L = {"hi-IN":("Hindi","roopa_hi_companion"),"en-IN":("Indian English","shalini_en_companion"),"bn-IN":("Bengali","roopa_bn_conversational"),"ta-IN":("Tamil","nila_ta_customer"),"te-IN":("Telugu","kavitha_te_conversation"),"kn-IN":("Kannada","chaitra_kn_conversation"),"ml-IN":("Malayalam","anagha_ml_companion"),"mr-IN":("Marathi","ishita_mr_conversational"),"gu-IN":("Gujarati","pooja_gu_conversational"),"pa-IN":("Punjabi","harpreet_pa_narration"),"od-IN":("Odia","rashmita_or_companion")}
EN = ["Yesterday evening the neighbour's daughter sat in her new red car, drove straight to the market and brought hot jalebis for everyone in the building",
      "The uncle on the second floor told his wife he was going for a walk but he was standing outside the sweet shop eating samosas with his old friend",
      "Last night somebody's cat came in through the kitchen window, drank all the milk, knocked over the steel plates and slept on the new sofa until morning"]
def post(path, body, ctype="application/json"):
    data = body if isinstance(body, bytes) else json.dumps(body).encode()
    r = urllib.request.Request("https://api.sarvam.ai"+path, data, {"api-subscription-key": KEY, "Content-Type": ctype})
    for wait in (1, 3, None):
        try: return json.load(urllib.request.urlopen(r, timeout=20))
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503) or wait is None: raise RuntimeError(f"{path} {e.code} {e.read()[:200]}")
        except (urllib.error.URLError, TimeoutError):
            if wait is None: raise
        time.sleep(wait)
def norm(s): return re.sub(r"[^\w\s]|_", " ", s).split() if s.isascii() else re.sub(r"[।,.?!;:\"'“”‘’-]", " ", s).split()
def one(a):
    lang, i = a; name, spk = L[lang]
    if lang == "en-IN": text = EN[i]
    else: text = post("/v1/chat/completions", dict(model="sarvam-105b-conversations", temperature=.3, max_tokens=300, messages=[dict(role="user", content=f"Say this in natural, colloquial spoken {name}, the way a neighbourhood aunty gossips. ONE flowing sentence, 17 to 23 words, no commas, no quotes, native script only, everyday words. Reply with the sentence only.\n\n{EN[i]}")]))["choices"][0]["message"]["content"]
    text = " ".join(norm(text.strip().split("\n")[0]))
    back = text if lang == "en-IN" else post("/translate", dict(input=text, source_language_code=lang, target_language_code="en-IN", model="mayura:v1"))["translated_text"]
    au = base64.b64decode(post("/text-to-speech", dict(text=text, language_code=lang, speaker=spk, model="bulbul:v4-flash", speech_sample_rate=16000))["audios"][0])
    B = uuid.uuid4().hex; body = b"".join(f'--{B}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in dict(model="saaras:v4", mode="verbatim", language_code=lang, timestamp_granularity="word").items())
    body += f'--{B}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode()+au+f"\r\n--{B}--\r\n".encode()
    ws = post("/speech-to-text", body, f"multipart/form-data; boundary={B}")["words"]
    heard = " ".join(w["text"] for w in ws)
    return dict(lang=lang, i=i, text=text, words=len(text.split()), back=back, heard=heard, match=round(difflib.SequenceMatcher(None, "".join(norm(text.lower())), "".join(norm(heard.lower()))).ratio(), 2), secs=round((len(au)-44)/32000, 1), maxgap=round(max(b["start"]-a["end"] for a, b in zip(ws, ws[1:])), 2))
def safe(a):
    t0 = time.time()
    try: o = one(a)
    except Exception as e: print(a, "FAILED", e, file=sys.stderr, flush=True); return None
    print(o["lang"], o["i"], o["words"], "w", o["secs"], "s match", o["match"], "gap", o["maxgap"], f"took {time.time()-t0:.0f}s\n  ", o["text"], "\n  ", o["back"], file=sys.stderr, flush=True); return o
OUT = "tools/sentences.draft.json"
have = json.load(open(OUT)) if os.path.exists(OUT) else []
todo = [(l, i) for l in L for i in range(3) if not any((o["lang"], o["i"]) == (l, i) for o in have)]
with cf.ThreadPoolExecutor(6) as ex:
    for f in cf.as_completed([ex.submit(safe, a) for a in todo]):
        if f.result(): have.append(f.result()); json.dump(sorted(have, key=lambda o: (list(L).index(o["lang"]), o["i"])), open(OUT, "w"), ensure_ascii=False, indent=1)
