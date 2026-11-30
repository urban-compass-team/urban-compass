/** Arabic copy for candidate requirements by authority region, and the check against them. */
const n = (value: number) => value.toLocaleString("ar-SA");

export const arCandidates = {
  loading: "جارٍ تحميل البنود المرتبطة بنطاقات القطعة…",
  error: "تعذّر تحميل البنود المرتبطة بالنطاقات. أعد اختيار القطعة للمحاولة مجدداً.",
  outside: "القطعة خارج نطاقات الجهات المرسومة على الخريطة، فلا توجد بنود مرشّحة لها.",
  listIntro: "البنود المستخرجة المرتبطة بنطاق كل جهة تقع فيها القطعة. مرشّحة فقط؛ انطباق كل بند يُحدَّد في «فحص المشروع».",
  relation: { inside: "القطعة داخل النطاق", partial: "القطعة تتقاطع مع حد النطاق" },
  approximate: "حدود تقريبية",
  setMeta: (version: string | null, year: number | null, count: number) =>
    [version && `الإصدار ${version}`, year && String(year), `${n(count)} بنداً`].filter(Boolean).join(" · "),
  openSet: "صفحة المرجع",
  page: (page: number | string | null) => (page === null ? "" : `ص ${page}`),
  total: (records: number, sets: number) => `${n(records)} بنداً في ${n(sets)} مجموعة`,

  checkTitle: "نتيجة الفحص على البنود المرشّحة",
  caveat:
    "نتيجة استرشادية: حدود النطاقات تقريبية مرسومة يدوياً، والبنود بحالة «جزئي» لم تُراجع بشرياً، ونظام البناء للقطعة افتراض توضيحي. لا تثبت انطباقاً ولا امتثالاً.",
  applicabilityTitle: "نسبة الانطباق",
  applicabilityHelp: "البنود التي ثبت انطباقها ÷ إجمالي البنود المرشّحة",
  matchTitle: "نسبة المطابقة",
  matchHelp: "البنود التي طابقها المقترح ÷ البنود المنطبقة التي أمكن فحصها",
  unavailable: "النسبة غير متاحة",
  ratio: (part: number, whole: number) => `${part} من ${whole} · ${Math.round((part / whole) * 100)}٪`,
  status: { applicable: "منطبق", "not-applicable": "غير منطبق", unresolved: "لم يُحسم انطباقه" },
  countsLine: (applicable: number, notApplicable: number, unresolved: number) =>
    `منطبق: ${applicable} · غير منطبق: ${notApplicable} · لم يُحسم انطباقه: ${unresolved}`,
  unresolvedImpact: (unresolved: number) =>
    unresolved === 0 ? "لا توجد بنود معلّقة على بيانات ناقصة." : `${unresolved} بنداً لم يُحسم انطباقه لنقص البيانات، وهي تُحسب في المقام ولا تُعدّ منطبقة.`,
  matchCoverage: (checked: number, applicable: number) =>
    `أمكن فحص ${checked} من ${applicable} بنداً منطبقاً؛ الباقي لا يُفحص آلياً في هذه النسخة أو ينقصه مدخل أو يحتاج مراجعة مختص. بيانات القطعة (المساحة والواجهة) لا تدخل في هذه النسبة.`,
  noPreparedChecks: "لا توجد بنود مجهّزة للفحص الآلي من أدلة هذه القطعة في هذه النسخة، لذلك لا تُطلب مدخلات للمشروع.",
  chooseActivity: "اختر النشاط ليتحدد انطباق البنود على نوع المشروع.",
  check: {
    matched: "مطابق",
    "not-matched": "غير مطابق",
    "missing-input": "ينقصه مدخل",
    "needs-review": "يحتاج مراجعة مختص",
    "parcel-fact": "من بيانات القطعة",
    "not-checkable": "لا يُفحص آلياً",
  },
  source: (issuer: string, code: string, version: string | null) => `المصدر: ${issuer} · ${code}${version ? ` · الإصدار ${version}` : ""}`,
};
