import type { Lang } from "./languages";

/** One story in seven evenings. The seed is what Aunty knows tonight. What the walker sees, title1 and hook1 onwards, is in words.ts. */
export const EPISODES = [
  { seed: "The neighbour's daughter Pinky came home in a new red car and sent hot jalebis to every flat. She will not say what she is celebrating. Aunty noticed a second name on the sweet box." },
  { seed: "A borrowed pressure cooker came back to the wrong flat. Inside was a folded note that said only: Sunday, seven o'clock, do not tell the committee. The handwriting looks familiar." },
  { seed: "The fat orange cat strolled out of the locked flat of Mr Rao, the quiet retired postmaster, with a string of marigolds around his neck. Mr Rao says he has no flowers at home." },
  { seed: "The boys' cricket ball went through a window on the second floor. When they climbed up for it they saw Mrs Fernandes, the music teacher, who told everyone she was in Pune this week. She was practising a wedding song." },
  { seed: "Every night at nine there are fairy lights by the water tank on the terrace, and tonight someone left a silver anklet on the ledge. The watchman heard two people laughing and counting dance steps." },
  { seed: "A wedding tent is going up in the colony ground. The tent man was paid in advance and told to say nothing. Every family swears it is not theirs. There is one gift already inside, with no name on it." },
  { seed: "Everyone's slippers are outside one door, with one golden sandal among them. Mr Rao the postmaster and Mrs Fernandes the music teacher, both past sixty and alone for years, are getting married, and Pinky arranged all of it. Tell the happy ending, and invite the walker to dance." },
] as const;

/** The next evening's episode. After the wedding the story starts again, told differently. */
export const episodeFor = (walks: number): number => walks % EPISODES.length;

/** How the story's names are written in each script. Left to itself the model misspells them, and Bulbul then says them wrong. */
const NAMES: Record<string, Partial<Record<Lang, string>>> = {
  Pinky: { "hi-IN": "पिंकी", "bn-IN": "পিঙ্কি", "ta-IN": "பிங்கி", "te-IN": "పింకీ", "kn-IN": "ಪಿಂಕಿ", "ml-IN": "പിങ്കി", "mr-IN": "पिंकी", "gu-IN": "પિંકી", "pa-IN": "ਪਿੰਕੀ", "od-IN": "ପିଙ୍କି" },
  Rao: { "hi-IN": "राव", "bn-IN": "রাও", "ta-IN": "ராவ்", "te-IN": "రావు", "kn-IN": "ರಾವ್", "ml-IN": "റാവു", "mr-IN": "राव", "gu-IN": "રાવ", "pa-IN": "ਰਾਓ", "od-IN": "ରାଓ" },
  Fernandes: { "hi-IN": "फ़र्नांडिस", "bn-IN": "ফার্নান্ডেজ", "ta-IN": "பெர்னாண்டஸ்", "te-IN": "ఫెర్నాండెజ్", "kn-IN": "ಫರ್ನಾಂಡಿಸ್", "ml-IN": "ഫെർണാണ്ടസ്", "mr-IN": "फर्नांडिस", "gu-IN": "ફર્નાન્ડિસ", "pa-IN": "ਫਰਨਾਂਡਿਸ", "od-IN": "ଫର୍ଣ୍ଣାଣ୍ଡେଜ" },
};
/** Only tonight's names: hearing about Mrs Fernandes on the first evening would give the story away. */
export const namesTonight = (episode: number, lang: Lang): string[] =>
  Object.entries(NAMES).flatMap(([name, written]) => (written[lang] && EPISODES[episode]!.seed.includes(name) ? [`${name} is ${written[lang]}`] : []));
