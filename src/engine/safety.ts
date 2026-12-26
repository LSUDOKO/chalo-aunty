import { tokens } from "./breath";

/** Phrases that mean "stop now". Every language is checked every time, since people mix them. */
const DANGER = [
  "chest pain", "chest hurts", "chest is hurting", "dizzy", "feel faint", "going to faint", "cant breathe", "cannot breathe", "heart attack", "help me",
  "सीने में दर्द", "छाती में दर्द", "चक्कर आ", "बेहोश", "सांस नहीं", "दिल का दौरा", "घबराहट", "बचाओ",
  "বুকে ব্যথা", "বুকে ব্যাথা", "মাথা ঘুর", "অজ্ঞান", "শ্বাস নিতে পার", "দম বন্ধ", "বাঁচাও",
  "நெஞ்சு வலி", "நெஞ்சுவலி", "மார்பு வலி", "தலை சுத்து", "தலைசுத்து", "தலை சுற்று", "தலைசுற்று", "மயக்கம்", "மூச்சு விட முடிய", "மூச்சு முட்டு", "காப்பாத்து",
  "ఛాతీ నొప్పి", "ఛాతి నొప్పి", "గుండె నొప్పి", "కళ్ళు తిరుగు", "తల తిరుగు", "స్పృహ తప్ప", "ఊపిరి ఆడ", "కాపాడండి",
  "ಎದೆ ನೋವು", "ಎದೆನೋವು", "ತಲೆ ಸುತ್ತು", "ತಲೆಸುತ್ತು", "ಉಸಿರಾಡಲು ಆಗ", "ಉಸಿರು ಕಟ್ಟ", "ಮೂರ್ಛೆ", "ಕಾಪಾಡಿ",
  "നെഞ്ചുവേദന", "നെഞ്ച് വേദന", "തലകറ", "തല കറ", "ശ്വാസം മുട്ട", "ശ്വാസം കിട്ടു", "ബോധം കെട", "ബോധം പോ", "രക്ഷിക്ക",
  "छातीत दुख", "छातीत कळ", "चक्कर ये", "श्वास घेता येत नाही", "बेशुद्ध", "वाचवा",
  "છાતીમાં દુખ", "છાતીમાં દુઃખ", "ચક્કર આવ", "શ્વાસ નથી", "બેભાન", "ગભરામણ", "બચાવો",
  "ਛਾਤੀ ਵਿੱਚ ਦਰਦ", "ਛਾਤੀ ਚ ਦਰਦ", "ਚੱਕਰ ਆ", "ਸਾਹ ਨਹੀਂ", "ਬੇਹੋਸ਼", "ਬਚਾਓ",
  "ଛାତି ଯନ୍ତ୍ରଣା", "ଛାତିରେ ଯନ୍ତ୍ରଣା", "ମୁଣ୍ଡ ବୁଲା", "ଅଚେତ", "ନିଶ୍ୱାସ ନେଇ ପାରୁ", "ବଞ୍ଚାଅ",
];
const plain = (s: string) => ` ${tokens(s.normalize("NFC").replaceAll("ँ", "ं")).join(" ")}`;
const NEEDLES = DANGER.map(plain);

export const soundsDangerous = (transcript: string): boolean => {
  const said = plain(transcript);
  return NEEDLES.some((n) => said.includes(n));
};

/** How many words were said that are not part of the sentence. A few means the walker is talking to us. */
export const offScript = (transcript: string, sentence: string): number => {
  const known = new Set(tokens(sentence));
  return tokens(transcript).filter((t) => !known.has(t)).length;
};
