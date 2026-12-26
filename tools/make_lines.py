"""Build src/data/speech.json: the reviewed sentences plus aunty's fixed lines in 11 languages.

Sentences come from sentences.draft.json with the hand corrections below.
Lines are drafted by Sarvam 105B; Mayura's back translation is printed for review.
Run: set -a; . ./.env; set +a; python3 tools/make_lines.py
"""
import concurrent.futures as cf, json, os, sys, time, urllib.request
KEY = os.environ["SARVAM_API_KEY"]
NAMES = {"en-IN":"Indian English","hi-IN":"Hindi","bn-IN":"Bengali","ta-IN":"Tamil","te-IN":"Telugu","kn-IN":"Kannada","ml-IN":"Malayalam","mr-IN":"Marathi","gu-IN":"Gujarati","pa-IN":"Punjabi","od-IN":"Odia"}
EN_S = ["Yesterday evening the neighbour's daughter sat in her new red car, drove straight to the market and brought hot jalebis for the whole building",
        "The uncle on the second floor told his wife he was going for a walk but he was outside the sweet shop eating samosas with his old friend",
        "Last night somebody's cat came in through the kitchen window, drank all the milk, knocked over the steel plates and slept on the new sofa"]
FIX = {
 ("hi-IN",1): "दूसरे फ्लोर वाले अंकल बीवी से टहलने का बोलकर निकले और मिठाई की दुकान पर पुराने दोस्त के साथ समोसे खाते हुए पकड़े गए",
 ("hi-IN",2): "कल रात किसी की बिल्ली रसोई की खिड़की से अंदर घुस आई और सारा दूध पीकर स्टील की प्लेटें गिराकर नए सोफे पर सो गई",
 ("gu-IN",0): "ગઈકાલે સાંજે પાડોશીની છોકરી એની નવી લાલ ગાડીમાં બેઠી અને સીધી બજારમાં જઈને આખા બિલ્ડિંગ માટે ગરમ જલેબી લઈ આવી",
 ("gu-IN",1): "બીજા માળના કાકા પોતાની પત્નીને ચાલવા જાઉં છું એમ કહીને મીઠાઈની દુકાન બહાર જૂના ભાઈબંધ સાથે સમોસા ખાતા ઊભા હતા",
 ("mr-IN",1): "दुसऱ्या मजल्यावरचे काका बायकोला चालायला जातो असं सांगून मिठाईच्या दुकानाबाहेर जुन्या मित्रासोबत समोसे खात उभे होते",
 ("mr-IN",2): "काल रात्री कोणाची तरी मांजर स्वयंपाकघराच्या खिडकीतून आत आली आणि सगळं दूध पिऊन स्टीलची ताटं पाडून नवीन सोफ्यावर झोपली",
 ("ml-IN",0): "ഇന്നലെ വൈകുന്നേരം അടുത്ത വീട്ടിലെ പെൺകുട്ടി അവളുടെ പുതിയ ചുവന്ന കാർ എടുത്ത് നേരെ കടയിൽ പോയി എല്ലാവർക്കും ചൂടുള്ള ജിലേബി വാങ്ങിക്കൊണ്ടുവന്നു",
 ("ml-IN",2): "ഇന്നലെ രാത്രി ആരുടെയോ പൂച്ച അടുക്കള ജനലിലൂടെ അകത്ത് കയറി പാലെല്ലാം കുടിച്ച് സ്റ്റീൽ പ്ലേറ്റുകൾ തട്ടിമറിച്ച് പുതിയ സോഫയിൽ കിടന്ന് ഉറങ്ങി",
 ("te-IN",2): "నిన్న రాత్రి ఎవరిదో పిల్లి వంట గది కిటికీలోంచి లోపలికి వచ్చి పాలు తాగేసి స్టీలు ప్లేట్లు కింద పడేసి కొత్త సోఫా మీద పడుకుందట",
 ("od-IN",2): "କାଲି ରାତିରେ କାହାର ଗୋଟେ ବିଲେଇ ରୋଷେଇ ଘର ଝରକା ଦେଇ ପଶି ଆସି ସବୁ କ୍ଷୀର ପିଇଦେଲା ଆଉ ଷ୍ଟିଲ୍ ଥାଳି ଠେଲିଦେଇ ନୂଆ ସୋଫା ଉପରେ ଶୋଇଗଲା",
 ("pa-IN",1): "ਦੂਜੀ ਮੰਜ਼ਿਲ ਵਾਲੇ ਤਾਇਆ ਜੀ ਘਰਵਾਲੀ ਨੂੰ ਸੈਰ ਦਾ ਕਹਿ ਕੇ ਨਿਕਲੇ ਤੇ ਮਿਠਾਈ ਵਾਲੀ ਦੁਕਾਨ ਕੋਲ ਪੁਰਾਣੇ ਯਾਰ ਨਾਲ ਸਮੋਸੇ ਖਾਂਦੇ ਫੜੇ ਗਏ",
}
LINES = {
 "greet": "Come, come, let's walk! There is so much gossip today.",
 "rest": "First sit down comfortably. Listen to this secret, then say it back to me in one go.",
 "again": "Arre, what was that secret? Say the whole thing again, in one go.",
 "jacks": "Now do jumping jacks for thirty seconds. Start!",
 "easy": "The whole thing in one breath! You are only strolling. Walk a little faster.",
 "enough": "You are still talking easily. If this feels brisk to you, stay right here.",
 "right": "Very good! You stopped for a small breath. This speed is just right.",
 "hard": "Slowly, slowly, dear. Your words are breaking. Slow down and breathe.",
 "unclear": "That was not clear. Say it once more, a little louder.",
 "stop": "Stop walking and sit down now. If you don't feel better quickly, call 112 for help.",
 "done": "What a good walk! Come tomorrow, there is more gossip waiting.",
}
HI = {
 "greet": "आओ आओ, चलो टहलते हैं! आज तो बहुत सारी गपशप है।",
 "rest": "पहले आराम से बैठ जाओ। ये राज़ की बात सुनो, फिर एक ही बार में मुझे वापस सुनाओ।",
 "again": "अरे, वो राज़ की बात क्या थी? पूरी बात फिर से, एक ही बार में सुनाओ।",
 "jacks": "अब तीस सेकंड तक जंपिंग जैक करो। शुरू!",
 "easy": "पूरी बात एक ही सांस में! ये तो बस टहलना हुआ। थोड़ा तेज़ चलो।",
 "enough": "अभी भी आराम से बात हो रही है। अगर यही रफ़्तार तेज़ लग रही है, तो बस ऐसे ही चलो।",
 "right": "बहुत बढ़िया! बीच में एक छोटी सी सांस ली। बस यही रफ़्तार सही है।",
 "hard": "धीरे धीरे, बेटा। तुम्हारे शब्द टूट रहे हैं। रफ़्तार कम करो और सांस लो।",
 "unclear": "बात साफ़ नहीं आई। एक बार फिर, थोड़ा ज़ोर से बोलो।",
 "stop": "चलना बंद करो और अभी बैठ जाओ। जल्दी आराम न मिले तो एक सौ बारह पर फ़ोन करो।",
 "done": "क्या बढ़िया सैर हुई! कल फिर आना, और भी गपशप बाकी है।",
}
# Hand corrections, made after reading the drafts and their back translations.
FIX_LINES = {
 "ta-IN": {"greet":"வா வா, நடக்கலாம்! இன்னைக்கு நிறைய கதை இருக்கு.","easy":"முழுசையும் ஒரே மூச்சுல சொல்லிட்ட! இது சும்மா உலாத்தல் தான். கொஞ்சம் வேகமா நட.","right":"ரொம்ப நல்லது! நடுவுல சின்னதா ஒரு மூச்சு எடுத்த. இந்த வேகம் சரியா இருக்கு.","hard":"மெதுவா, மெதுவா கண்ணா. உன் வார்த்தை உடையுது. மெதுவா நட, நல்லா மூச்சு விடு.","stop":"நடக்குறத நிறுத்து, இப்பவே உட்காரு. சீக்கிரம் சரியாகலைன்னா ஒன்று ஒன்று இரண்டுக்கு போன் பண்ணு.","done":"நல்ல நடை! நாளைக்கும் வா, இன்னும் நிறைய கதை இருக்கு."},
 "kn-IN": {"greet":"ಬಾ ಬಾ, ನಡೆಯೋಣ! ಇವತ್ತು ತುಂಬಾ ಗಾಸಿಪ್ ಇದೆ.","easy":"ಪೂರ್ತಿ ಮಾತು ಒಂದೇ ಉಸಿರಲ್ಲಿ ಹೇಳಿಬಿಟ್ಟೆ! ಇದು ಬರೀ ಅಡ್ಡಾಟ. ಸ್ವಲ್ಪ ವೇಗವಾಗಿ ನಡಿ.","right":"ತುಂಬಾ ಒಳ್ಳೆಯದು! ಮಧ್ಯೆ ಒಂದು ಸಣ್ಣ ಉಸಿರು ತಗೊಂಡೆ. ಈ ವೇಗ ಸರಿಯಾಗಿದೆ.","hard":"ನಿಧಾನ, ನಿಧಾನ ಮಗು. ನಿನ್ನ ಮಾತು ತುಂಡಾಗ್ತಿದೆ. ನಿಧಾನವಾಗಿ ನಡಿ, ಉಸಿರು ತಗೋ.","stop":"ನಡೆಯೋದು ನಿಲ್ಲಿಸು, ಈಗಲೇ ಕೂತ್ಕೋ. ಬೇಗ ಹುಷಾರಾಗದಿದ್ದರೆ ಒಂದು ಒಂದು ಎರಡಕ್ಕೆ ಫೋನ್ ಮಾಡು.","done":"ಎಷ್ಟು ಒಳ್ಳೆ ನಡಿಗೆ! ನಾಳೆನೂ ಬಾ, ಇನ್ನೂ ಗಾಸಿಪ್ ಇದೆ."},
 "te-IN": {"greet":"రా రా, నడుద్దాం! ఈ రోజు చాలా కబుర్లు ఉన్నాయి.","easy":"మొత్తం ఒక్క ఊపిరిలో చెప్పేశావు! ఇది ఊరికే తిరగడమే. కొంచెం వేగంగా నడువు.","right":"చాలా బాగుంది! మధ్యలో ఒక చిన్న ఊపిరి తీసుకున్నావు. ఈ వేగం సరిగ్గా ఉంది.","hard":"నెమ్మది, నెమ్మది. నీ మాటలు తెగిపోతున్నాయి. నెమ్మదిగా నడువు, ఊపిరి పీల్చుకో.","stop":"నడక ఆపి ఇప్పుడే కూర్చో. త్వరగా తగ్గకపోతే ఒకటి ఒకటి రెండుకి ఫోన్ చెయ్.","done":"ఎంత మంచి నడక! రేపు మళ్ళీ రా, ఇంకా చాలా కబుర్లు ఉన్నాయి."},
 "bn-IN": {"greet":"এসো এসো, হাঁটতে চলো! আজ অনেক গল্প জমে আছে।","easy":"পুরো কথা এক নিঃশ্বাসে! এ তো শুধু ঘুরে বেড়ানো। একটু জোরে হাঁটো।","hard":"ধীরে, ধীরে। তোমার কথা ভেঙে যাচ্ছে। একটু আস্তে হাঁটো আর শ্বাস নাও।","stop":"হাঁটা থামাও আর এখনই বসে পড়ো। তাড়াতাড়ি ভালো না লাগলে এক এক দুই নম্বরে ফোন করো।"},
 "mr-IN": {"greet":"ये ये, चल फिरायला! आज खूप गप्पा आहेत.","easy":"सगळं एका श्वासात! हा तर नुसता फेरफटका झाला. थोडं जोरात चाल.","right":"खूप छान! मध्ये एक छोटा श्वास घेतला. हीच गती योग्य आहे.","hard":"हळू, हळू बाळा. तुझे शब्द तुटतायत. थोडं हळू चाल आणि श्वास घे.","stop":"चालणं थांबव आणि आत्ताच खाली बस. लवकर बरं वाटलं नाही तर एक एक दोन वर फोन कर."},
 "gu-IN": {"greet":"આવ આવ, ચાલો ચાલવા જઈએ! આજે તો ઘણી વાતો છે.","easy":"આખી વાત એક જ શ્વાસમાં! આ તો ખાલી આંટા મારવા જેવું થયું. થોડું ઝડપથી ચાલ.","right":"બહુ સરસ! વચ્ચે એક નાનો શ્વાસ લીધો. આ જ ઝડપ બરાબર છે.","hard":"ધીમે ધીમે બેટા. તારા શબ્દો તૂટી રહ્યા છે. થોડું ધીમે ચાલ અને શ્વાસ લે.","stop":"ચાલવાનું બંધ કર અને અત્યારે જ બેસી જા. જલ્દી સારું ન લાગે તો એક એક બે પર ફોન કર."},
 "ml-IN": {"rest":"ആദ്യം സുഖമായി ഇരിക്കൂ. ഈ രഹസ്യം കേൾക്കൂ, എന്നിട്ട് ഒറ്റയടിക്ക് എന്നോട് തിരിച്ചു പറയൂ.","easy":"മുഴുവനും ഒറ്റ ശ്വാസത്തിൽ പറഞ്ഞല്ലോ! ഇത് വെറുതെ ഉലാത്തലാണ്. കുറച്ചുകൂടി വേഗത്തിൽ നടക്കൂ.","right":"വളരെ നല്ലത്! ഇടയ്ക്ക് ഒരു ചെറിയ ശ്വാസം എടുത്തു. ഈ വേഗത ശരിയാണ്.","hard":"പതുക്കെ, പതുക്കെ. നിന്റെ വാക്കുകൾ മുറിഞ്ഞുപോകുന്നു. പതുക്കെ നടക്കൂ, ശ്വാസമെടുക്കൂ.","stop":"നടക്കുന്നത് നിർത്തി ഇപ്പോൾ തന്നെ ഇരിക്കൂ. വേഗം സുഖം തോന്നിയില്ലെങ്കിൽ ഒന്ന് ഒന്ന് രണ്ടിൽ വിളിക്കൂ."},
 "pa-IN": {"greet":"ਆਜਾ, ਆਜਾ, ਸੈਰ ਕਰੀਏ! ਅੱਜ ਬਹੁਤ ਗੱਲਾਂ ਨੇ।","easy":"ਸਾਰੀ ਗੱਲ ਇੱਕੋ ਸਾਹ ਵਿੱਚ! ਇਹ ਤਾਂ ਬਸ ਟਹਿਲਣਾ ਹੋਇਆ। ਥੋੜ੍ਹਾ ਤੇਜ਼ ਚੱਲ।","right":"ਬਹੁਤ ਵਧੀਆ! ਵਿਚਕਾਰ ਇੱਕ ਛੋਟਾ ਸਾਹ ਲਿਆ। ਇਹ ਰਫ਼ਤਾਰ ਬਿਲਕੁਲ ਠੀਕ ਹੈ।","hard":"ਹੌਲੀ, ਹੌਲੀ ਪੁੱਤ। ਤੇਰੇ ਸ਼ਬਦ ਟੁੱਟ ਰਹੇ ਨੇ। ਹੌਲੀ ਚੱਲ ਤੇ ਸਾਹ ਲੈ।","stop":"ਚੱਲਣਾ ਬੰਦ ਕਰ ਤੇ ਹੁਣੇ ਬੈਠ ਜਾ। ਜੇ ਛੇਤੀ ਠੀਕ ਨਾ ਲੱਗੇ ਤਾਂ ਇੱਕ ਇੱਕ ਦੋ ਤੇ ਫੋਨ ਕਰ।","done":"ਕਿੰਨੀ ਵਧੀਆ ਸੈਰ ਹੋਈ! ਕੱਲ੍ਹ ਫਿਰ ਆਵੀਂ, ਹੋਰ ਵੀ ਗੱਲਾਂ ਬਾਕੀ ਨੇ।"},
 "od-IN": {"greet":"ଆସ ଆସ, ଚାଲ ଟିକେ ବୁଲିବା! ଆଜି ବହୁତ ଗପ ଅଛି।","easy":"ପୂରା କଥା ଗୋଟିଏ ନିଶ୍ୱାସରେ! ଏହା ତ ଖାଲି ବୁଲାବୁଲି। ଟିକେ ଜୋରରେ ଚାଲ।","hard":"ଧୀରେ, ଧୀରେ। ତୁମ କଥା ଭାଙ୍ଗିଯାଉଛି। ଧୀରେ ଚାଲ ଏବଂ ନିଶ୍ୱାସ ନିଅ।","stop":"ଚାଲିବା ବନ୍ଦ କର ଏବଂ ଏବେ ବସିପଡ଼। ଶୀଘ୍ର ଭଲ ନଲାଗିଲେ ଏକ ଏକ ଦୁଇ କୁ ଫୋନ କର।"},
}
ENOUGH = {
 "ta-IN": "இன்னும் நல்லா பேசுற. இதுவே வேகமா தெரிஞ்சா, இப்படியே நட.",
 "kn-IN": "ಇನ್ನೂ ಆರಾಮಾಗಿ ಮಾತಾಡ್ತಿದ್ದೀಯ. ಇದೇ ವೇಗ ಜೋರು ಅನ್ನಿಸಿದ್ರೆ, ಹೀಗೇ ನಡಿ.",
 "te-IN": "ఇంకా హాయిగా మాట్లాడుతున్నావు. ఇదే వేగంగా అనిపిస్తే, ఇలాగే నడువు.",
 "bn-IN": "এখনও আরামে কথা বলছ। এটাই যদি জোরে হাঁটা মনে হয়, তাহলে এভাবেই চলো।",
 "mr-IN": "अजूनही सहज बोलणं होतंय. हाच वेग जोरात वाटत असेल, तर असंच चाल.",
 "gu-IN": "હજી આરામથી વાત થાય છે. આ જ ઝડપ પૂરતી લાગે, તો આમ જ ચાલ.",
 "ml-IN": "ഇപ്പോഴും സുഖമായി സംസാരിക്കുന്നുണ്ട്. ഈ വേഗം മതിയെന്ന് തോന്നിയാൽ, ഇങ്ങനെ തന്നെ നടക്കൂ.",
 "pa-IN": "ਅਜੇ ਵੀ ਆਰਾਮ ਨਾਲ ਗੱਲ ਹੋ ਰਹੀ ਹੈ। ਜੇ ਇਹੀ ਰਫ਼ਤਾਰ ਤੇਜ਼ ਲੱਗੇ, ਤਾਂ ਇੰਝ ਹੀ ਚੱਲ।",
 "od-IN": "ଏବେ ବି ଆରାମରେ କଥା ହେଉଛ। ଏହି ବେଗ ଜୋର ଲାଗିଲେ, ଏମିତି ହିଁ ଚାଲ।",
}
for lang, text in ENOUGH.items(): FIX_LINES.setdefault(lang, {})["enough"] = text
def post(path, body):
    r = urllib.request.Request("https://api.sarvam.ai"+path, json.dumps(body).encode(), {"api-subscription-key": KEY, "Content-Type": "application/json"})
    for w in (1, 3, None):
        try: return json.load(urllib.request.urlopen(r, timeout=25))
        except Exception:
            if w is None: raise
            time.sleep(w)
def lines(lang):
    if lang == "en-IN": return lang, LINES, LINES
    if lang == "hi-IN": return lang, HI, LINES
    ask = f"Translate each value into warm, everyday spoken {NAMES[lang]}, as an elderly neighbour speaking to a younger person. Native script only. Never use a first-person verb form that shows the speaker's gender. Keep 112 spoken as digits one one two in words. Keep each about the same length. Return the same JSON keys and nothing else.\n"+json.dumps(LINES)
    t = post("/v1/chat/completions", dict(model="sarvam-105b", temperature=.2, max_tokens=6000, reasoning_effort=None, messages=[dict(role="user", content=ask)]))["choices"][0]["message"]["content"]
    o = json.loads(t[t.index("{"):t.rindex("}")+1]); assert set(o) == set(LINES)
    back = {k: post("/translate", dict(input=v, source_language_code=lang, target_language_code="en-IN", model="mayura:v1"))["translated_text"] for k, v in o.items()}
    return lang, o, back
draft = {(d["lang"], d["i"]): d["text"] for d in json.load(open("tools/sentences.draft.json"))}
OUT = "src/data/speech.json"; out = json.load(open(OUT)) if os.path.exists(OUT) else {}
with cf.ThreadPoolExecutor(4) as ex:
    for f in cf.as_completed([ex.submit(lines, l) for l in NAMES if l not in out]):
        try: lang, o, back = f.result()
        except Exception as e: print("FAILED", repr(e)[:200]); continue
        out[lang] = dict(sentences=[EN_S[i] if lang == "en-IN" else FIX.get((lang, i), draft[lang, i]).strip() for i in range(3)], lines=o)
        json.dump({k: out[k] for k in NAMES if k in out}, open(OUT, "w"), ensure_ascii=False, indent=1)
        if lang not in ("en-IN", "hi-IN"):
            print("==", lang); [print("  ", k, "|", o[k], "|", back[k], flush=True) for k in LINES]
out["en-IN"]["lines"], out["hi-IN"]["lines"] = LINES, HI
for lang, f in FIX_LINES.items():
    if lang in out: out[lang]["lines"].update(f)
json.dump({k: out[k] for k in NAMES if k in out}, open(OUT, "w"), ensure_ascii=False, indent=1)
print(len(out), "languages")
