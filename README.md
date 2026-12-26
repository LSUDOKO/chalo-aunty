# Chalo Aunty

**A walking coach that hears your breath in your gossip.** Sarvam Year-End Hackathon, track: Hit the Gym.

**Try it: https://chalo-aunty.adoranto737.workers.dev**

![Home screen: Aunty walking in a park beside the headline Aunty can hear you run out of breath](docs/home.webp)

You walk with a nosy neighbourhood aunty in your earphones. She gossips in your language, then makes you repeat one long, juicy sentence. You said the same sentence while sitting down. Where your breath breaks it now tells her how hard you are working:

| What she hears | What it means | What she says |
| --- | --- | --- |
| The whole sentence, no breaks | You are strolling | Walk a little faster |
| A breath or two in the middle | Right effort | Stay at this speed |
| The sentence in many pieces | Too hard | Slow down and breathe |
| Not enough of the sentence | No verdict | Say it once more |

No watch, no strap, no heart rate sensor. She speaks Hindi, English, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi and Odia.

## Try it

1. **No microphone:** open the app and choose "Hear an example". Two clips go to Sarvam live, and you see the breaks appear.
2. **Two-minute test:** say the sentence twice sitting down, do 30 seconds of jumping jacks, say it again, and compare.
3. **A walk:** 3 to 30 minutes of gossip with a breath check every couple of minutes.

![Result: the same sentence whole, and broken by four breaths](docs/result.webp)

## What Sarvam does

- **Saaras v4** hears the sentence. Its word timings are the sensor: the app has no other way to know how hard you are working.
- **Bulbul v4 Flash** is Aunty's voice.
- **Sarvam 105B** makes up the gossip and answers what you say. She picks up where the last walk ended.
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

These are **computer voices with inserted pauses**. They show that the timing sensor works in every language. They do not show that it reads real people correctly after exercise. That test has not been done yet.

## Limits

- Not a medical device. It guides pace and cannot detect illness.
- Aunty's fixed lines and sentences were drafted with Sarvam 105B and corrected by hand against back translations. Native speakers have not reviewed them.
- Wind and traffic reduce accuracy. Earphones with a mic help.
- Keep the screen on. Most phones cut a web page's microphone when the screen locks.

## Privacy

Clips go to Sarvam to be turned into words and timings. Chalo Aunty does not save them. Walk history and resting timings stay in your browser, and one button deletes them.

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
```

The key stays in the Worker. The public routes accept only same-origin requests, cap clip length, limit each visitor and stop at a daily total.

## Credits

Illustrations were generated with Codex image generation. Type is [Anek](https://github.com/EkType/Anek) by Ek Type, which covers all eleven languages. Motion uses GSAP and Motion.

MIT licence.
