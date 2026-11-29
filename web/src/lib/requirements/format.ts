/** Arabic display helpers for requirement records (pure; safe for client components). */

type Constraint = { kind: string; comparator: string; value: unknown; valueMax?: unknown; unit: string | null };

const UNITS: Record<string, string> = {
  m: "م", cm: "سم", m2: "م²", percent: "٪", floors: "أدوار", spaces: "مواقف", K: "كلفن", ratio: "نسبة",
  units: "وحدات", seats: "مقاعد", "cd/m2": "شمعة/م²", trees: "أشجار", years: "سنوات", degrees: "درجات",
  sides: "جهات", buildings: "مبانٍ", "head/ha": "شخص/هكتار", weeks: "أسابيع",
};

const number = (value: unknown) => (typeof value === "number" ? value.toLocaleString("ar-SA") : String(value));

/** e.g. "لا يقل عن ٢٥٬٠٠٠ م²", "بين ٣٨ و٥٠ م". */
export function formatConstraint(constraint: Constraint | null): string | null {
  if (!constraint) return null;
  const unit = constraint.unit ? ` ${UNITS[constraint.unit] ?? constraint.unit}` : "";
  const value = number(constraint.value);
  switch (constraint.comparator) {
    case "min": return `لا يقل عن ${value}${unit}`;
    case "max": return `لا يزيد على ${value}${unit}`;
    case "range": return `بين ${value} و${number(constraint.valueMax)}${unit}`;
    case "eq": return `${value}${unit}`;
    default: return `${constraint.comparator} ${value}${unit}`;
  }
}

export const CATEGORY_LABELS: Record<string, string> = {
  architecture: "العمارة", parking: "المواقف", setback: "الارتدادات", height: "الارتفاع", fence: "الأسوار",
  use: "الاستخدامات", document_terms: "شروط الوثيقة", sidewalk: "الأرصفة", site: "الموقع", services: "الخدمات",
  courtyard: "الأفنية", materials: "المواد", lot: "القطعة", coverage: "نسبة التغطية", landscape: "تنسيق المواقع",
  environment: "البيئة", roof: "الأسطح", privacy: "الخصوصية", open_space: "الفراغات المفتوحة", massing: "الكتلة",
  green_spine: "الشريط الأخضر", built_area: "مساحة البناء", signage: "اللوحات", procedure: "الإجراءات",
};

export const categoryLabel = (category: string) => CATEGORY_LABELS[category] ?? category;
