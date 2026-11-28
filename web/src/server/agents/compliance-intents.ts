import { z } from "zod";

export const intentSchema = z.enum([
  "overview", "category", "use", "height", "setbacks", "requirements", "design", "conflicts", "referral", "sources", "gaps",
]);
export type Intent = z.infer<typeof intentSchema>;

function normalize(value: string): string {
  return value.normalize("NFKC").replace(/[\u064B-\u065F\u0670ـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي");
}

const patterns: ReadonlyArray<readonly [Intent, RegExp]> = [
  ["category", /تصنيف.*(?:البناء|المبني|المبنى)|فئ[هة]|نوع (?:البناء|المبني)|فلل كبيرة|T3\.1/i],
  ["use", /استخدام|تجاري|سكني|نشاط|مطعم|كوفي|مقهي|محل|ترخيص|رخصة|usage|commercial|residential/i],
  ["height", /ارتفاع|(?:كم|عدد)\s*(?:ال)?(?:دور|ادوار|طابق|طوابق)|الدور|ارتفاعات|height|storeys/i],
  ["setbacks", /ارتداد|(?:كم|لازم|اقدر).*ابعد|بعد.*(?:الشارع|الجار)|مسافة.*(?:الجار|حدود)|setback/i],
  ["requirements", /اشتراط|ضوابط|متطلبات|شروط|انظمة البناء|requirements/i],
  ["design", /تصميم|مخالف|مطابق|مستوفي|مستوف|مطابقة|violation|design/i],
  ["conflicts", /تعارض|تناقض|يتناقض|تضارب|(?:الدليلين|الدليلان|اللوايح|اللوائح|الوثيقتان|النصين).*مختلف|كل دليل.*(?:شي|كلام)|conflict/i],
  ["referral", /من اراجع|مين اراجع|وش اسوي|لمين اروح|جهة مختصة|مين اسال|مع من اتواصل|اين اتوجه|من الجهة|مين الجهة|من المسؤول|مرجع الشكوي/i],
  ["sources", /مصدر|مراجع|المستند|رقم (?:ال)?(?:بند|صفحة)|رابط|استندت|اصدار|وين مكتوب|وثق لي|بند رقم|citation/i],
  ["gaps", /ناقص|نقص|مجهول|تحقق|تحتاجون|وش اللي باقي|ايش باقي|ليش.*(?:مؤكد|واضح)|ما الذي ينقص|unknown|missing|gaps/i],
];

export function detectIntents(question: string, prior: readonly Intent[]): Intent[] {
  const normalized = normalize(question);
  const located = patterns.flatMap(([intent, pattern]) => {
    const hit = pattern.exec(normalized);
    return hit ? [{ intent, index: hit.index }] : [];
  }).sort((a, b) => a.index - b.index);
  const intents = located.map(({ intent }) => intent).filter((intent) =>
    intent !== "requirements" || !located.some(({ intent }) => intent === "height" || intent === "setbacks"));
  if (intents.length) return intents;
  return /^(?:طيب\s*)?(?:و?كم(?:\s*يعني)?|و?وش يعني|اي منها|وهذا|وهذي|وبعدين|وضحها|وش قصدك|كيف يعني|والمقصود)[؟?!\s]*$/.test(normalized)
    ? [...prior] : [];
}

export function requirementIntent(value: string): "height" | "setbacks" | undefined {
  const text = normalize(value);
  if (/ارتداد|setback/i.test(text)) return "setbacks";
  if (/ارتفاع|عدد.*(?:ادوار|طوابق)|height|storeys|floors/i.test(text)) return "height";
}
