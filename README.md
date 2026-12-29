# Chalo Aunty

**She walks with you after dinner, tells you what the colony is hiding, and hears it in your voice when you run out of breath.** Sarvam Year-End Hackathon, track: Hit the Gym.

**Try it: https://chalo-aunty.adoranto737.workers.dev**

**Watch the film (3:38): https://youtu.be/7JyYHxFSc7I**

**On Android: [download the app](https://github.com/LSUDOKO/chalo-aunty/releases/latest/download/chalo-aunty.apk)**, so she keeps walking with you when the screen is off.

![Home page: the words chalo aunty beside a torn paper edge, with Aunty beckoning from a lane at night](docs/home.webp)

## Who it is for

Doctors say "walk briskly". Nobody says what brisk feels like. A step counter knows how many steps you took and not how hard they were for you. [49% of adults in India, and 57% of women, were not active enough in 2022](https://cdn.who.int/media/docs/default-source/searo/pa-factsheet2024/pa-factsheet-_india2024.pdf) (WHO, modelled estimates).

Chalo Aunty is for a parent in their fifties who has a phone, no smartwatch, and no wish to read a fitness app in English.

## How it works

You walk with a nosy neighbourhood aunty in your earphones. She gossips in your language, then makes you repeat one long, juicy sentence. You said the same sentence while sitting down. Where your breath breaks it now tells her how hard you are working:

| What she hears | What it means | What she says |
| --- | --- | --- |
| The whole sentence, no breaks | You are strolling | Walk a little faster |
| A breath or two in the middle | A good pace | Stay at this speed |
| More breaks than you can afford | Too hard | Slow down and breathe |
| Not enough of the sentence | No verdict | Say it once more |

The limit starts at the same place for everyone, about two and a half breaks in ten seconds of speech, and moves when you tell her it felt easier or harder.

No watch, no strap, no heart rate sensor. She speaks Hindi, English, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi and Odia.

## Try it

1. **No microphone:** open the app and choose "Hear how she does it". Two clips in your language go to Sarvam live, and the sentence tears where the breaths were.
2. **Two-minute test:** say the sentence twice sitting down, do 30 seconds of jumping jacks, say it again, and compare.
3. **A walk:** 3 to 30 minutes with a breath check every couple of minutes.

![Result: the same sentence on a whole strip of paper, and torn by four breaths](docs/result.webp)

## Why you come back tomorrow

- **Seven evenings, one secret.** Each walk is one episode of a colony mystery. Aunty reacts to what you say, and always stops at the best part.
- **She reads the doctor's note.** Take a photo. The words about walking are shown exactly as written, and the time is set only when you press the button. If the note says to rest, the start button is locked until you remove the note.
- **English under her words**, for family who do not speak her language. It is one switch.
- **A voice note for the family.** After a walk she records a short message in your language about how long you walked. You hear it first, then share it on WhatsApp or anywhere else. The words are fixed and only the numbers change, so the note never claims more than what happened.
- **A report for your doctor.** The note sets a daily goal, and the week can go back to the doctor: days walked, minutes each day, days the goal was reached, and how the breath checks went. It is plain English text made on the phone from saved walks ([`src/engine/report.ts`](src/engine/report.ts)). Nothing is sent until you share it, and it says it is not a medical measurement.
- **An evening reminder**, at about the time you choose, in the Android app.
- **Buttons in your language.** Every walking screen comes in all eleven languages. Pick a language beside "Aunty speaks".

## What Sarvam does

- **Saaras v4** hears the sentence. Its word timings are the sensor: the app has no other way to know how hard you are working.
- **Bulbul v4 Flash** is Aunty's voice.
- **Sarvam 105B** tells the story, answers what you say and picks up where the last walk ended. A reply in the wrong language or script is thrown away and asked for again.
- **Sarvam 105B** also writes the English lines. We compared it with Mayura and Sarvam Translate on real story lines. It gets her words and tonight's names, not the story. When it had the story, it filled the English with events she never mentioned.
- **Document AI** reads the photo of the doctor's note and returns four fields: the walking advice, the minutes, whether it says to rest, and any warning about movement.
- **Prism** judges whether off-script talk means you feel unwell, alongside a phrase list in 11 languages. Either one stops the walk and shows 112.

## How the breath reading works

The code is in [`src/engine/breath.ts`](src/engine/breath.ts).

1. The words Saaras heard are aligned to the sentence, so a misheard or extra word does not shift everything.
2. Two resting takes become your own baseline. A pause you always make is not a breath.
3. A break is a silence of at least 0.3 s that is 0.25 s longer than at rest.
4. Saaras sometimes stretches a short word over the silence after it and reports no gap. In one real response "के" grew from 0.05 s to 0.77 s. So the time from one word's start to the next is compared as well, scaled to your overall tempo.
5. If a word is missing, the gap around it is unknown, not a breath. If you stop before the end with no breaks, there is no verdict. Someone who ran out of air must never be told to speed up.

## What was measured, and what was not

[`experiments/measure.mjs`](experiments/measure.mjs) sends all 33 sentences to Saaras with noise at 10 dB signal to noise, once untouched and once with three breaths cut in:

| | Result |
| --- | --- |
| Inserted breaths found | 97 of 99 |
| False breaths in untouched clips | 0 in 33 clips |

The untouched clips come from the same recordings as the resting voice, which makes that second number easier than real life.

These are **computer voices with inserted pauses**. They show that the timing sensor works in every language. They do not show that it reads real people correctly after exercise. That test has not been done yet.

The note reader was tried on four sample notes that we made ourselves, three in English and one partly in Hindi. One of them says bed rest. It has not been tried on a real doctor's handwriting.

## Limits

- Not a medical device. It guides pace and cannot detect illness.
- Aunty's lines and the translated buttons were drafted with Sarvam 105B. Native speakers have not reviewed them.
- Brisk walking may not add a breath in everyone's sentence. She is better at noticing too hard than at grading easy.
- Wind and traffic reduce accuracy. Earphones with a mic help.
- In a browser, keep the screen on, because phones cut a web page's microphone when they lock. A "Black screen for the pocket" button helps. The Android app does not have this limit. It has been tested on an emulator and not yet on a real phone.

## Privacy

Clips go to Sarvam to be turned into words and timings. Chalo Aunty does not save them. A photo of a note is shrunk on your phone first, which also removes the place and time stored inside it. Sarvam's documentation says uploaded documents are kept for 45 days, so the app asks you to cover your name. What Sarvam keeps is covered by [Sarvam's own privacy policy](https://www.sarvam.ai/privacy-policy). Walk history and resting timings stay on your device, and one button deletes them.

## What came before

The talk test is an established way to judge exercise effort. RunEasy compares speech during exercise with a resting recording on Apple Watch, and AktivTalk is recent research in the same area. Chalo Aunty's own part is using word timings from Indian-language speech recognition as the sensor, and hiding the test inside gossip.

## Run it

You need Node 22 or newer and a [Sarvam API key](https://dashboard.sarvam.ai).

```bash
npm install
cp .env.example .dev.vars   # then put your key in .dev.vars
npm run dev                 # http://localhost:5199
npm run check               # types, unit tests, build
tools/api_check.sh          # every server route, against the live API
node tools/e2e.mjs          # the app in a real Chrome
node tools/phone.mjs        # a walk on an Android emulator with the screen off
```

The Android app is in [`android/`](android) and builds with `./gradlew assembleRelease`. It shows the live site and keeps the microphone alive.

The key stays in the Worker. The public routes accept only same-origin requests, cap clip length, limit each visitor and stop at a daily total.

## Credits

Illustrations were generated with Codex image generation. Type is Outfit, with Noto Serif for each Indian script. Motion uses GSAP and Motion.

MIT licence.
