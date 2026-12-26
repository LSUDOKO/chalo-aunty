/** Launch languages, in menu order. `speaker` is the Bulbul v4 Flash voice that plays Aunty. */
export const VOICES = {
  "hi-IN": { name: "हिन्दी", english: "Hindi", speaker: "roopa_hi_companion" },
  "en-IN": { name: "English", english: "Indian English", speaker: "shalini_en_companion" },
  "bn-IN": { name: "বাংলা", english: "Bengali", speaker: "roopa_bn_conversational" },
  "ta-IN": { name: "தமிழ்", english: "Tamil", speaker: "nila_ta_customer" },
  "te-IN": { name: "తెలుగు", english: "Telugu", speaker: "kavitha_te_conversation" },
  "kn-IN": { name: "ಕನ್ನಡ", english: "Kannada", speaker: "chaitra_kn_conversation" },
  "ml-IN": { name: "മലയാളം", english: "Malayalam", speaker: "anagha_ml_companion" },
  "mr-IN": { name: "मराठी", english: "Marathi", speaker: "ishita_mr_conversational" },
  "gu-IN": { name: "ગુજરાતી", english: "Gujarati", speaker: "pooja_gu_conversational" },
  "pa-IN": { name: "ਪੰਜਾਬੀ", english: "Punjabi", speaker: "harpreet_pa_narration" },
  "od-IN": { name: "ଓଡ଼ିଆ", english: "Odia", speaker: "rashmita_or_companion" },
} as const;
export type Lang = keyof typeof VOICES;
