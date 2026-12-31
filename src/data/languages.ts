export interface LoveLanguage {
  name: string;
  /** Name of the writing system. */
  script: string;
  phrase: string;
  transliteration?: string;
  font?: string;
  rtl?: boolean;
}

const L = (name: string, phrase: string): LoveLanguage => ({ name, script: "Latin", phrase });
const C = (name: string, phrase: string, transliteration: string): LoveLanguage => ({
  name,
  script: "Cyrillic",
  phrase,
  transliteration,
});
const N = (
  name: string,
  script: string,
  phrase: string,
  transliteration: string,
  font: string,
  rtl = false,
): LoveLanguage => ({ name, script, phrase, transliteration, font, rtl });

/** Exactly sixty. English stays first: the film opens on it. */
export const LANGUAGES: readonly LoveLanguage[] = [
  L("English", "I love you"),
  N("Urdu", "Nastaliq", "مجھے تم سے محبت ہے", "Mujhe tum se mohabbat hai", "Noto Nastaliq Urdu", true),
  N("Arabic", "Arabic", "أنا أحبك", "Ana uhibbuk", "Noto Naskh Arabic", true),
  L("French", "Je t’aime"),
  L("Spanish", "Te amo"),
  L("German", "Ich liebe dich"),
  L("Italian", "Ti amo"),
  L("Portuguese", "Eu te amo"),
  N("Japanese", "Kanji and Hiragana", "愛してる", "Aishiteru", "Noto Serif JP"),
  N("Korean", "Hangul", "사랑해", "Saranghae", "Noto Serif KR"),
  N("Chinese", "Simplified Han", "我爱你", "Wǒ ài nǐ", "Noto Serif SC"),
  N("Hindi", "Devanagari", "मैं तुमसे प्यार करता हूँ", "Main tumse pyaar karta hoon", "Noto Serif Devanagari"),
  L("Turkish", "Seni seviyorum"),
  N("Persian", "Perso-Arabic", "دوستت دارم", "Dustat dâram", "Noto Naskh Arabic", true),
  C("Russian", "Я тебя люблю", "Ya tebya lyublyu"),
  { name: "Greek", script: "Greek", phrase: "Σ’ αγαπώ", transliteration: "S’ agapó" },
  L("Dutch", "Ik hou van jou"),
  L("Swedish", "Jag älskar dig"),
  L("Norwegian", "Jeg elsker deg"),
  L("Danish", "Jeg elsker dig"),
  L("Polish", "Kocham cię"),
  C("Ukrainian", "Я тебе кохаю", "Ya tebe kokhayu"),
  N("Bengali", "Bengali", "আমি তোমাকে ভালোবাসি", "Ami tomake bhalobashi", "Noto Serif Bengali"),
  N("Punjabi", "Gurmukhi", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "Main tainu pyaar karda haan", "Noto Serif Gurmukhi"),
  N("Tamil", "Tamil", "நான் உன்னை காதலிக்கிறேன்", "Naan unnai kaadhalikkiren", "Noto Serif Tamil"),
  N("Telugu", "Telugu", "నేను నిన్ను ప్రేమిస్తున్నాను", "Nenu ninnu premistunnanu", "Noto Serif Telugu"),
  N("Thai", "Thai", "ฉันรักเธอ", "Chan rak thoe", "Noto Serif Thai"),
  L("Vietnamese", "Anh yêu em"),
  L("Indonesian", "Aku cinta kamu"),
  L("Malay", "Saya cintakan awak"),
  L("Filipino", "Mahal kita"),
  L("Swahili", "Nakupenda"),
  N("Hebrew", "Hebrew", "אני אוהב אותך", "Ani ohev otakh", "Noto Serif Hebrew", true),
  L("Irish", "Tá grá agam duit"),
  L("Welsh", "Rydw i’n dy garu di"),
  L("Latin", "Te amo"),
  L("Romanian", "Te iubesc"),
  L("Hungarian", "Szeretlek"),
  L("Czech", "Miluji tě"),
  L("Slovak", "Ľúbim ťa"),
  L("Croatian", "Volim te"),
  C("Serbian", "Волим те", "Volim te"),
  C("Bulgarian", "Обичам те", "Obicham te"),
  L("Finnish", "Minä rakastan sinua"),
  L("Icelandic", "Ég elska þig"),
  N("Nepali", "Devanagari", "म तिमीलाई माया गर्छु", "Ma timilai maya garchhu", "Noto Serif Devanagari"),
  N("Sinhala", "Sinhala", "මම ඔයාට ආදරෙයි", "Mama oyata adarei", "Noto Serif Sinhala"),
  N("Gujarati", "Gujarati", "હું તને પ્રેમ કરું છું", "Hun tane prem karun chhun", "Noto Serif Gujarati"),
  N("Marathi", "Devanagari", "माझं तुझ्यावर प्रेम आहे", "Majha tujhyavar prem aahe", "Noto Serif Devanagari"),
  N("Kannada", "Kannada", "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ", "Naanu ninnannu preetisuttene", "Noto Serif Kannada"),
  N("Malayalam", "Malayalam", "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു", "Njan ninne snehikkunnu", "Noto Serif Malayalam"),
  N("Burmese", "Burmese", "မင်းကို ချစ်တယ်", "Min ko chit tal", "Noto Serif Myanmar"),
  N("Khmer", "Khmer", "ខ្ញុំស្រលាញ់អ្នក", "Khnhom sralanh neak", "Noto Serif Khmer"),
  N("Lao", "Lao", "ຂ້ອຍຮັກເຈົ້າ", "Khoi hak jao", "Noto Serif Lao"),
  C("Mongolian", "Би чамд хайртай", "Bi chamd khairtai"),
  N("Amharic", "Ethiopic", "እወድሻለሁ", "Ewedishalehu", "Noto Serif Ethiopic"),
  L("Zulu", "Ngiyakuthanda"),
  L("Yoruba", "Mo nífẹ̀ẹ́ rẹ"),
  L("Afrikaans", "Ek is lief vir jou"),
  N("Georgian", "Mkhedruli", "მიყვარხარ", "Miqvarkhar", "Noto Serif Georgian"),
];

export const DEFAULT_FONT = "Playfair Display";
const FALLBACK = '"Noto Serif", Georgia, serif';

export function fontFor(lang: LoveLanguage, px: number): string {
  const weight = lang.font ? 700 : 800;
  return `${weight} ${px}px "${lang.font ?? DEFAULT_FONT}", ${FALLBACK}`;
}

/** One stylesheet holding only the letters the sixty phrases use. */
export function phraseFontsUrl(): string {
  const families = [...new Set(LANGUAGES.flatMap((l) => (l.font ? [l.font] : [])))];
  const glyphs = [...new Set(LANGUAGES.map((l) => l.phrase).join(""))].join("");
  const query = [`Playfair Display:wght@800`, ...families.map((f) => `${f}:wght@700`)]
    .map((f) => `family=${f.replaceAll(" ", "+")}`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${query}&text=${encodeURIComponent(glyphs)}&display=block`;
}
