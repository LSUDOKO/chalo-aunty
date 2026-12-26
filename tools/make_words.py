"""Writes src/data/words.json: the walking screens in ten languages, drafted by Sarvam 105B.

Usage: tools/make_words.py [lang ...]. Existing words are kept, so only new or changed keys cost anything.
A draft is refused if a {placeholder} went missing. No native speaker has checked these yet.
"""
import concurrent.futures, json, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).parent.parent
KEY = next(l.split("=", 1)[1].strip().strip("\"'") for l in (ROOT / ".env").read_text().splitlines() if l.startswith("SARVAM_API_KEY"))
EN = dict(re.findall(r'^  (\w+): "(.*)",$', (ROOT / "src/data/words.ts").read_text(), re.M))
LANGS = {"hi-IN": "Hindi", "bn-IN": "Bengali", "ta-IN": "Tamil", "te-IN": "Telugu", "kn-IN": "Kannada", "ml-IN": "Malayalam", "mr-IN": "Marathi", "gu-IN": "Gujarati", "pa-IN": "Punjabi", "od-IN": "Odia"}
OUT = ROOT / "src/data/words.json"
AUNTY = {"hi-IN": "आंटी", "bn-IN": "আন্টি", "ta-IN": "ஆன்ட்டி", "te-IN": "ఆంటీ", "kn-IN": "ಆಂಟಿ", "ml-IN": "ആന്റി", "mr-IN": "आंटी", "gu-IN": "આંટી", "pa-IN": "ਆਂਟੀ", "od-IN": "ଆଣ୍ଟି"}
holes = lambda s: sorted(re.findall(r"\{\w+\}", s))


def draft(lang, want):
    ask = f"""Translate the values of this JSON into everyday spoken {LANGS[lang]}, in its own script, for buttons and labels in a walking app used by people aged 50 and over. title1 to hook7 are the names and teasers of seven light evening stories; \"Pune\" is the city.
"Aunty" is the app's friendly neighbourhood coach, a woman: write her name in the {LANGS[lang]} script. Be short, polite and plain. Common English words people really say (minute, phone, test, screen, app, mic) may stay, written in the {LANGS[lang]} script.
Do not reveal whether the user is a man or a woman: choose wording whose verbs do not show it, and never write both forms with a slash. In a sentence, "Aunty" alone is always in the {LANGS[lang]} script. Keep every {{placeholder}}, the number 112 and the names Sarvam and Chalo Aunty exactly as they are. Reply with only the JSON, same keys.
{json.dumps(want, ensure_ascii=False)}"""
    body = {"model": "sarvam-105b-conversations", "temperature": 0.2, "max_tokens": 4000, "messages": [{"role": "user", "content": ask}]}
    req = urllib.request.Request("https://api.sarvam.ai/v1/chat/completions", json.dumps(body).encode(), {"api-subscription-key": KEY, "Content-Type": "application/json"})
    text = json.load(urllib.request.urlopen(req, timeout=100))["choices"][0]["message"]["content"] or ""
    got = json.loads(text[text.index("{"):text.rindex("}") + 1])
    return {k: got[k].strip() for k in want if isinstance(got.get(k), str) and got[k].strip() and holes(got[k]) == holes(want[k])}


def fill(lang, have):
    for _ in range(3):
        missing = {k: v for k, v in EN.items() if k not in have}
        if not missing: break
        for i in range(0, len(missing), 30):
            try: have |= draft(lang, dict(list(missing.items())[i:i + 30]))
            except Exception as e: print(lang, type(e).__name__, str(e)[:120])
    return lang, {k: re.sub(r"(?<!Chalo )Aunty(?![a-z])-?", AUNTY[lang], have[k]) for k in EN if k in have}


saved = json.loads(OUT.read_text())
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    for lang, words in pool.map(lambda l: fill(l, saved.get(l, {})), sys.argv[1:] or LANGS):
        saved[lang] = words
        print(lang, len(words), "of", len(EN), [k for k in EN if k not in words])
OUT.write_text(json.dumps(saved, ensure_ascii=False, indent=1) + "\n")
