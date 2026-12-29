<div align="center">

<a href="https://youtu.be/7JyYHxFSc7I"><img src="docs/film/cover.webp" alt="Aunty whispering beside the words: She hears you run out of breath. Click to watch the film." width="100%"></a>

# Chalo Aunty

**An after-dinner walking coach who tells you colony gossip in your language,<br>and hears from your own voice when you are walking too fast.**

No watch. No strap. No account.

### [▶ Watch the film (3:38)](https://youtu.be/7JyYHxFSc7I) &nbsp;·&nbsp; [Try it live](https://chalo-aunty.adoranto737.workers.dev) &nbsp;·&nbsp; [Get the Android app](https://github.com/LSUDOKO/chalo-aunty/releases/latest/download/chalo-aunty.apk)

Sarvam Year-End Hackathon · Track: **Hit the Gym** · 5 Sarvam products · 11 languages

</div>

---

**Contents:** [In 30 seconds](#in-30-seconds) · [The problem](#the-problem) · [The idea](#the-idea) · [Try it](#try-it) · [A walk with Aunty](#a-walk-with-aunty) · [What Sarvam does](#what-sarvam-does) · [How the breath reading works](#how-the-breath-reading-works) · [Research](#research) · [What was measured](#what-was-measured-and-what-was-not) · [Architecture](#architecture) · [Safety](#safety) · [Privacy](#privacy) · [Run it](#run-it) · [Limits](#limits)

## In 30 seconds

You say one long, juicy sentence sitting down. You say it again while walking. Where your breath breaks the sentence tells Aunty how hard you are working.

<img src="docs/film/breath.webp" alt="The same Hindi sentence, whole when sitting, then torn into five strips of paper by four breaths" width="100%">

<img src="docs/film/verdict.webp" alt="Four breaths in the middle. Aunty says: slowly, dear, your words are breaking" width="100%">

*From the film. The phone shows the live app. The voice is a computer voice with four breaths cut into it.*

| What a judge may look for | Where to see it |
| --- | --- |
| **Does it work?** | [Live app](https://chalo-aunty.adoranto737.workers.dev), no login. "Hear how she does it" runs a real check without a microphone |
| **Sarvam depth** | [Five products, each with a job the app cannot do without](#what-sarvam-does). Saaras word timings are the sensor |
| **Usefulness** | [For a parent in their fifties](#the-problem) with a phone, no smartwatch and a doctor's note |
| **Originality** | [A fitness test hidden inside gossip](#the-idea) |
| **Polish** | [The film](https://youtu.be/7JyYHxFSc7I), one art style throughout, and every walking screen in 11 languages |
| **Honesty** | [What was measured, and what was not](#what-was-measured-and-what-was-not) |

## The problem

Doctors say "walk briskly". Nobody says what brisk feels like.

- [49% of adults in India, and 57% of women, were not active enough in 2022](https://cdn.who.int/media/docs/default-source/searo/pa-factsheet2024/pa-factsheet-_india2024.pdf) (WHO, modelled estimates).
- A step counter knows how many steps you took. It does not know how hard they were for you.
- Most coaches need a watch, or English, or both.

Chalo Aunty is for a parent in their fifties who has a phone, no smartwatch, and no wish to read a fitness app in English.

## The idea

Exercise science already has a test that needs no equipment. How easily you can talk shows how hard you are working. It is called the talk test, and it has one flaw. Nobody goes for a walk to take a test.

So the test is hidden inside something people do anyway. A nosy neighbourhood aunty walks beside you, tells you what the colony is hiding, and asks you to repeat the juiciest line. You think you are gossiping. She is listening to your breath.

| What she hears | What it means | What she says |
| --- | --- | --- |
| The whole sentence, no breaks | You are strolling | Walk a little faster |
| A breath or two in the middle | A good pace | Stay at this speed |
| More breaks than you can afford | Too hard | Slow down and breathe |
| Not enough of the sentence | No verdict | Say it once more |

The limit starts at the same place for everyone, about two and a half breaks in ten seconds of speech, and moves when you tell her it felt easier or harder.

## Try it

**[chalo-aunty.adoranto737.workers.dev](https://chalo-aunty.adoranto737.workers.dev)** (no login)

1. **No microphone, one minute:** choose "Hear how she does it". Two clips in your language go to Sarvam live, and the sentence tears where the breaths were.
2. **Two-minute test:** say the sentence twice sitting down, do 30 seconds of jumping jacks, say it again, and compare.
3. **A walk:** 3 to 30 minutes, with a breath check every couple of minutes. Earphones with a mic help.

On Android, [the app](https://github.com/LSUDOKO/chalo-aunty/releases/latest/download/chalo-aunty.apk) keeps her walking with you when the screen is off.

<img src="docs/film/pocket.webp" alt="Lock the phone, put it in your pocket, and she keeps talking" width="100%">

<img src="docs/home.webp" alt="Home page: the words chalo aunty beside a torn paper edge, with Aunty beckoning from a lane at night" width="100%">

## A walk with Aunty

Every phone screen here is the real app.

<table>
<tr>
<td width="25%"><img src="docs/screens/home.webp" alt="Home screen on a phone"></td>
<td width="25%"><img src="docs/screens/note.webp" alt="Tonight's episode, The red car, with a doctor's note read as: brisk walk 20 min after dinner, daily"></td>
<td width="25%"><img src="docs/screens/listening.webp" alt="Aunty leaning in to listen while a sentence is spoken"></td>
<td width="25%"><img src="docs/screens/story.webp" alt="Aunty talking in Hindi with English underneath"></td>
</tr>
<tr>
<td align="center"><b>1. Open it</b><br>Pick her language</td>
<td align="center"><b>2. Set the time</b><br>Or show her the doctor's note</td>
<td align="center"><b>3. Say it back</b><br>Sitting, then walking</td>
<td align="center"><b>4. Walk and gossip</b><br>English under her words is a switch</td>
</tr>
<tr>
<td><img src="docs/screens/result.webp" alt="Result: That was hard work, with the sentence torn by four breaths"></td>
<td><img src="docs/screens/unwell.webp" alt="Stop and sit down, with a large Call 112 button"></td>
<td><img src="docs/screens/after.webp" alt="After the walk: the story so far, the breath check and the voice note"></td>
<td><img src="docs/screens/report.webp" alt="A sample walk report for the doctor"></td>
</tr>
<tr>
<td align="center"><b>5. See your breath</b><br>Each tear is a pause, in seconds</td>
<td align="center"><b>6. Unwell? She stops</b><br>One tap, or just say it</td>
<td align="center"><b>7. How it went</b><br>And a voice note for the family</td>
<td align="center"><b>8. Back to the doctor</b><br>The week in plain text (sample)</td>
</tr>
</table>

### Ask her anything

Between checks it is a conversation. She answers what you said, then carries the story one step forward.

<img src="docs/film/chat.webp" alt="The walker asks whose name was on the box, and Aunty answers in Hindi with English subtitles" width="100%">

### Seven evenings, one secret

Each walk is one episode of a colony mystery. She always stops at the best part, so there is a reason to walk again tomorrow.

<img src="docs/film/nights.webp" alt="Seven illustrated episode cards and the words: seven evenings, one secret, to be continued" width="100%">

### She reads the doctor's note

Take a photo. The words about walking are shown exactly as written, and the time is set only when you press the button. If the note says to rest, the Start button is locked until you remove the note.

<img src="docs/film/note.webp" alt="A sample note asking for a brisk walk sets 20 minutes. A second note asking for bed rest locks the start button" width="100%">

### Eleven languages

Hindi, English, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi and Odia. Not only her voice: every walking screen and button too.

<img src="docs/film/languages.webp" alt="A wall of phones showing the app in many Indian languages" width="100%">

<table>
<tr>
<td width="25%"><img src="docs/screens/bn.webp" alt="The app in Bengali"></td>
<td width="25%"><img src="docs/screens/ta.webp" alt="The app in Tamil"></td>
<td width="25%"><img src="docs/screens/te.webp" alt="The app in Telugu"></td>
<td width="25%"><img src="docs/screens/od.webp" alt="The app in Odia"></td>
</tr>
<tr><td align="center">বাংলা</td><td align="center">தமிழ்</td><td align="center">తెలుగు</td><td align="center">ଓଡ଼ିଆ</td></tr>
</table>

### After the walk

- **A voice note for the family.** Aunty records how long you walked, in your language. You hear it first, then share it on WhatsApp or anywhere else. The words are fixed and only the numbers change, so the note never claims more than what happened.
- **A report for your doctor.** The note sets a daily goal, and the week can go back: days walked, minutes each day, days the goal was reached, and how the breath checks went. It is made on the phone ([`src/engine/report.ts`](src/engine/report.ts)), sent only if you share it, and says it is not a medical measurement.
- **An evening reminder**, at about the time you choose, in the Android app.

<img src="docs/film/after.webp" alt="The end screen, then the family voice note with its Hindi words and English meaning" width="100%">

## What Sarvam does

| Product | Its job here | What breaks without it |
| --- | --- | --- |
| **Saaras v4** | Hears the sentence and times every word | The sensor. The app has no other way to know how hard you are working |
| **Bulbul v4 Flash** | Aunty's voice in 11 languages | The walk is on earphones, so without a voice there is no coach |
| **Sarvam 105B** | Tells the story, answers what you say, picks up where the last walk ended, and writes the English subtitles | The reason to come back tomorrow |
| **Document AI** | Reads the photo of the doctor's note into four fields: walking advice, minutes, whether it says to rest, and any warning about movement | The doctor's own words setting the walk |
| **Prism** | Judges whether what you said means you feel unwell | Catching a worrying sentence that is not on our phrase list |

Three things we learned while building on them:

- **Saaras sometimes hides a breath inside a word.** In one real response "के" grew from 0.05 s to 0.77 s and no gap was reported. The engine now also compares the time from one word's start to the next.
- **A translator that knows the story will tell the story.** When 105B had the plot, it filled the English subtitles with events Aunty never mentioned. Now it gets only her words and tonight's names. We compared it with Mayura and Sarvam Translate on real story lines before choosing it.
- **Check the script, not only the text.** A reply in the wrong language or script is thrown away and asked for again ([`src/engine/tongue.ts`](src/engine/tongue.ts)).

## How the breath reading works

The whole engine is one file with no model in it: [`src/engine/breath.ts`](src/engine/breath.ts). It runs on the phone.

```mermaid
flowchart TD
  A[You repeat the sentence] --> B[Saaras: a time for every word]
  B --> C[Match the words to the sentence]
  C --> D[Compare gaps with your resting voice]
  D --> E{Breaks}
  E -->|none| F[Walk faster]
  E -->|one or two| G[Good pace]
  E -->|more| H[Slow down]
  E -->|not enough heard| I[No verdict]
```

1. **Match.** The words Saaras heard are aligned to the sentence, so a misheard or extra word does not shift everything.
2. **Baseline.** Two resting takes become your own baseline. A pause you always make is not a breath.
3. **Find breaks.** A break is a silence of at least 0.3 s that is 0.25 s longer than at rest.
4. **Look inside stretched words.** The time from one word's start to the next is compared as well, scaled to your overall tempo, so speaking slowly is not mistaken for breathlessness.
5. **Refuse to guess.** If a word is missing, the gap around it is unknown, not a breath. If you stop before the end with no breaks, there is no verdict. Someone who ran out of air must never be told to speed up.

## Research

**Why speech can show effort**

| Source | What it found | How we use it |
| --- | --- | --- |
| [Persinger et al., 2004](https://pubmed.ncbi.nlm.nih.gov/15354048/) | On treadmill and cycle, the point where speech first became difficult almost exactly matched the ventilatory threshold (16 people) | Talking is a fair stand-in for a lab test |
| [Foster et al., 2008](https://pubmed.ncbi.nlm.nih.gov/18277826/) | The talk test tracked the threshold even when training or blood donation moved it. Its errors leaned towards passing people who were working too hard | We count breaks instead of asking "can you talk?" |
| [Bok et al., 2022](https://pubmed.ncbi.nlm.nih.gov/35507232/) | A review: the talk test appears valid for judging intensity, with no lab test needed first | It suits people who will never visit a lab |
| [Trouvain and Truong, 2015](https://www.isca-archive.org/interspeech_2015/trouvain15_interspeech.pdf) | After hard running, the average pause while reading aloud grew from 0.39 s to 0.74 s, and it grew for all 21 speakers. The number of pauses did not rise | We compare how long each pause is with your own resting pause |
| [Zhou et al., 2025](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2025.1483828/full) | In 92 students, pauses were more and longer after a running test than at rest | The same signal, seen in a larger group |

**Why after dinner**

- In 41 adults with type 2 diabetes, advice to walk for 10 minutes after each meal lowered blood sugar after eating by 12% compared with one 30-minute walk a day. After the evening meal the difference was 22% ([Reynolds et al., 2016](https://doi.org/10.1007/s00125-016-4085-2)).
- A review of 8 trials found that walking soon after a meal helps blood sugar more than waiting longer or walking before eating ([Engeroff et al., 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10036272/)).

These studies are about walking and the talk test. None of them tested Chalo Aunty.

**What came before**

- [RunEasy](https://runeasy.info/) scores how you sound against a resting recording, on an Apple Watch, for runners.
- [AktivTalk](https://doi.org/10.1145/3786579.3804952) (ACM Interactive Health 2026) puts the talk test on a phone, and explores a neural classifier with 20 participants.

Chalo Aunty's own part is using **word timings from Indian-language speech recognition** as the sensor, and hiding the test inside gossip.

## What was measured, and what was not

[`experiments/measure.mjs`](experiments/measure.mjs) sends all 33 sentences, three in each language, to Saaras with noise at 10 dB signal to noise: once untouched and once with three breaths cut in. Raw results: [`experiments/measure.json`](experiments/measure.json).

| | Result |
| --- | --- |
| Inserted breaths found | **97 of 99** |
| False breaths in untouched clips | **0 in 33 clips** |

The untouched clips come from the same recordings as the resting voice, which makes that second number easier than real life.

**These are computer voices with inserted pauses.** They show that the timing sensor works in every language. They do not show that it reads real people correctly after exercise. That test has not been done yet.

The note reader was tried on four sample notes that we made ourselves, three in English and one partly in Hindi. One of them says bed rest. It has not been tried on a real doctor's handwriting.

## Architecture

<img src="docs/architecture.webp" alt="Your phone talks to one small Cloudflare Worker, which holds the key and calls Saaras, Prism, Sarvam 105B, Document AI and Bulbul. The breath engine runs on the phone" width="100%">

| Part | Built with | Where |
| --- | --- | --- |
| App | React 19, TypeScript, Vite, GSAP, Motion | [`src/`](src) |
| Breath engine | Plain TypeScript, no network | [`src/engine/breath.ts`](src/engine/breath.ts) |
| Server | One Cloudflare Worker with four routes | [`worker/index.ts`](worker/index.ts) |
| Daily limit | A Durable Object that counts calls | [`worker/index.ts`](worker/index.ts) |
| Android | A small native app that keeps the microphone alive with the screen off | [`android/`](android) |

| Route | What it does | Sarvam |
| --- | --- | --- |
| `/api/listen` | A clip in, words with times out, plus a check for "I feel unwell" | Saaras, Prism |
| `/api/gossip` | Aunty's next lines, spoken, with English if you want it | 105B, Bulbul |
| `/api/advice` | A photo of a note in, only its words about walking out | Document AI |
| `/api/note` | The voice note for the family | Bulbul |

The Sarvam key stays in the Worker. The routes accept only same-origin requests, cap clip length, limit each visitor to 20 calls a minute and stop at a daily total.

## Safety

A walking coach for people over fifty has to know when to stop being a coach.

<img src="docs/film/unwell.webp" alt="One tap on I feel unwell stops the walk and shows Call 112" width="100%">

- **"I feel unwell"** is on every walking screen. One tap stops the walk and shows 112.
- **Saying it works too.** A phrase list in 11 languages and Prism both listen. Either one stops the walk.
- **A note that says rest locks the Start button.**
- **Doubt never means "faster".** "Walk faster" needs nearly every word heard, right up to the end.

## Privacy

- **Voice clips** go to Sarvam to be turned into words and timings. Chalo Aunty does not save them.
- **A photo of a note** is shrunk on your phone first, which also removes the place and time stored inside it. Sarvam's documentation says uploaded documents are kept for 45 days, so the app asks you to cover your name.
- **Walk history** and resting timings stay on your device, and one button deletes them.
- **No account.** What Sarvam keeps is covered by [Sarvam's own privacy policy](https://www.sarvam.ai/privacy-policy).

## Run it

You need Node 22 or newer and a [Sarvam API key](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/LSUDOKO/chalo-aunty && cd chalo-aunty
npm install
cp .env.example .dev.vars   # then put your key in .dev.vars
npm run dev                 # http://localhost:5199
```

| Check | What it covers |
| --- | --- |
| `npm run check` | Types, 62 unit tests, build |
| `tools/api_check.sh` | Every server route, against the live API |
| `node tools/e2e.mjs` | The app in a real Chrome |
| `node tools/phone.mjs` | A walk on an Android emulator with the screen off |

The Android app builds with `./gradlew assembleRelease` inside [`android/`](android). It shows the live site and keeps the microphone alive.

## Limits

- Not a medical device. It guides pace and cannot detect illness.
- The breath reading has not been tested on real people out of breath.
- Aunty's lines and the translated buttons were drafted with Sarvam 105B. Native speakers have not reviewed them.
- Brisk walking may not add a breath in everyone's sentence. She is better at noticing too hard than at grading easy.
- Wind and traffic reduce accuracy.
- In a browser, keep the screen on, because phones cut a web page's microphone when they lock. A "Black screen for the pocket" button helps. The Android app does not have this limit. It has been tested on an emulator and not yet on a real phone.

## Links

| | |
| --- | --- |
| Film (3:38) | https://youtu.be/7JyYHxFSc7I |
| Live app | https://chalo-aunty.adoranto737.workers.dev |
| Android app | https://github.com/LSUDOKO/chalo-aunty/releases/latest |
| First working demo (Checkpoint 2) | https://youtu.be/LIfhftKBs6Y |
| Hackathon | https://www.sarvam.ai/year-end-hackathon |

## Credits

Illustrations were generated with Codex image generation. Type is Outfit, with Noto Serif for each Indian script. Motion uses GSAP and Motion. The narrator in the film is Sarvam Bulbul.

[MIT licence](LICENSE).
