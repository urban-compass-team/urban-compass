/**
 * What a visitor's question is about, so the agent receives the matching
 * extracted requirements instead of a fixed sample. Deterministic keyword
 * matching on normalised Arabic: no model and no embeddings decide this.
 */

/** Arabic normalised for matching: diacritics, tatweel, hamza/alef forms, alef maqsura, taa marbuta. */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[ً-ْٰـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase();
}

/** Category → words (prefix-matched on a token) and phrases (matched anywhere). */
type TopicInput = { category: string; words: string[]; phrases?: string[] };
const TOPICS: { category: string; words: string[]; phrases: string[] }[] = ([

  { category: "height", words: ["ارتفاع", "ادوار", "دور", "طابق", "طوابق", "علو"] },
  { category: "setback", words: ["ارتداد"] },
  { category: "coverage", words: ["تغطيه"], phrases: ["نسبه البناء"] },
  { category: "built_area", words: ["مسطح"], phrases: ["مساحه البناء", "مساحات البناء"] },
  { category: "parking", words: ["موقف", "مواقف", "سياره", "سيارات"] },
  { category: "fence", words: ["سور", "اسوار", "سياج", "تسوير"] },
  { category: "use", words: ["استخدام", "نشاط", "انشطه", "مطعم", "مطاعم", "تجاري"] },
  { category: "lot", words: [], phrases: ["مساحه الارض", "مساحه القطعه", "عرض القطعه", "واجهه القطعه", "تقسيم"] },
  { category: "roof", words: ["سطح", "اسطح", "ملحق"] },
  { category: "architecture", words: ["واجهه", "واجهات", "طراز", "معماري"] },
  { category: "courtyard", words: ["فناء", "افنيه"] },
  { category: "landscape", words: ["تشجير", "اشجار", "تنسيق"] },
  { category: "sidewalk", words: ["رصيف", "ارصفه"] },
  { category: "signage", words: ["لوحه", "لوحات", "لافته"] },
  { category: "privacy", words: ["خصوصيه", "اطلاله", "اطلالات"] },
  { category: "materials", words: ["مواد", "تشطيب"] },
  { category: "open_space", words: ["حديقه", "فراغ"] },
  { category: "massing", words: ["كتله", "كتل"] },
  { category: "services", words: ["خدمات"] },
  { category: "environment", words: ["بيئه", "بيئي"] },
  { category: "density", words: ["كثافه"] },
] as TopicInput[]).map(({ category, words, phrases = [] }) => ({
  category,
  words: words.map(normalizeArabic),
  phrases: phrases.map(normalizeArabic),
}));

const STOP_WORDS = new Set(
  ["ما", "ماذا", "كم", "هل", "هو", "هي", "في", "على", "من", "عن", "الى", "هذا", "هذه", "هنا", "عدد", "اقصى", "ادنى",
    "حد", "الحد", "مطلوب", "مطلوبه", "يجب", "يمكن", "مسموح", "المسموح", "لي", "او", "مع", "كيف", "متى", "اين", "لماذا"]
    .map(normalizeArabic),
);

/** A token and its forms without common attached prefixes (ال، و، ب، ل، ف، ك، لل). */
function stems(token: string): string[] {
  const forms = new Set([token]);
  for (const prefix of ["وال", "بال", "فال", "كال", "لل", "ال", "و", "ب", "ل", "ف", "ك"]) {
    if (token.startsWith(prefix) && token.length - prefix.length >= 2) forms.add(token.slice(prefix.length));
  }
  return [...forms];
}

export type QuestionFocus = {
  /** Requirement categories the question names, in the order of `TOPICS`. */
  categories: string[];
  /** Normalised content words, for matching a requirement's title and text. */
  terms: string[];
};

export function questionFocus(question: string): QuestionFocus {
  const text = normalizeArabic(question);
  const tokens = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const tokenStems = tokens.map(stems);
  const categories = TOPICS.filter(({ words, phrases }) =>
    phrases.some((phrase) => text.includes(phrase)) ||
    tokenStems.some((forms) => forms.some((form) => words.some((word) => form.startsWith(word))))).map(({ category }) => category);
  const terms = [...new Set(tokenStems
    .map((forms) => forms[forms.length - 1])
    .filter((term) => term.length >= 3 && !STOP_WORDS.has(term)))];
  return { categories, terms };
}

/** Distinct question terms found in a requirement's title or text (normalised). */
export function termsMatched(terms: readonly string[], ...fields: (string | null | undefined)[]): number {
  const haystack = normalizeArabic(fields.filter(Boolean).join(" "));
  return terms.filter((term) => haystack.includes(term)).length;
}
