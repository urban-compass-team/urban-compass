import type { Applicability, Coverage, Outcome } from "@/lib/proposal/evaluate";

/** Arabic copy for the applicant's project proposal form and its findings. */
export const arProposal = {
  title: "فحص مشروع على هذه القطعة",
  landUse: (value: string | null) =>
    value ? `نوع الاستخدام: ${value} · محدد مسبقاً من بطاقة القطعة` : "نوع الاستخدام: غير متاح لهذه القطعة",
  demoSystem: (code: string) =>
    `نظام البناء ${code} على هذه القطعة افتراض توضيحي (DEMO) لتجربة النموذج، وليس من سجل رسمي.`,
  activityLabel: "النشاط",
  activityPlaceholder: "اختر النشاط",
  inputsTitle: "مدخلات المشروع",
  inputsNote: "القيم التي تكتبها تُحفظ كـ«إفادة المستفيد»، وتُقارن بالبنود مباشرة.",
  parcelFactsTitle: "بيانات القطعة",
  parcelFactsNote: "صفات القطعة نفسها، لا مما يغيّره التصميم. تُقارن بحدود النمط المختار ولا تدخل في نسبة المطابقة.",
  factFromCard: "من بطاقة القطعة",
  factNotOnCard: "غير متاح في بطاقة القطعة · اكتبه كإفادة منك",
  factNotMet: "لا يستوفي الحد",
  parcelVerdict: {
    meets: "القطعة تستوفي حدود هذا النمط في البنود المجهّزة.",
    fails:
      "القطعة لا تستوفي حدّاً من حدود هذا النمط. هذا لا يعالجه تعديل التصميم؛ يُحال للمراجع المختص، وقد ينطبق استثناء مذكور في الدليل.",
    incomplete: (labels: string[]) => `لم يُحسم استيفاء القطعة لحدود النمط: ينقص ${labels.map((label) => `«${label}»`).join("، ")}.`,
  },
  ratioExcludesParcel: "لا تدخل بيانات القطعة في هذه النسبة.",
  page: (page: number) => `ص ${page}`,

  summaryTitle: "نسبة مطابقة مدخلاتك للاشتراطات",
  ratio: (satisfied: number, checked: number, percent: number) => `${satisfied} من ${checked} · ${percent}٪`,
  ratioUnavailable: "غير متاحة",
  ratioUnavailableNote: "لم يُفحص أي بند بعد. أدخل قيمة واحدة على الأقل.",
  completeness: (checked: number, prepared: number) => `اكتمال الفحص: فُحص ${checked} من ${prepared} بنداً مجهّزاً في هذه النسخة.`,
  guideSize: (count: number) => `في الدليل ${count} بنداً رقمياً لهذا النمط؛ ما لم يُجهّز منها لم يُفحص.`,
  disclaimer: "فحص استرشادي لمدخلات صرّح بها المستفيد. عدم ظهور ملاحظات لا يعني اجتياز المشروع، والقرار للمراجع المختص.",
  source: (title: string, version: string, year: number | null) =>
    `المرجع: ${title} · الإصدار ${version}${year ? ` (${year})` : ""}`,
  sourceCaveat: "سجلات مستخرجة آلياً لم تُراجع بشرياً بعد، والإصدار الحاكم لهذه القطعة غير محسوم.",

  findingsTitle: "الاشتراطات",
  element: "العنصر:",
  limit: "الحد:",
  detailsSummary: "لماذا ظهر؟ والنص والمصدر",
  exceptions: "استثناءات مذكورة:",
  recordSource: (code: string, version: string, page: number, section: string, recordId: string) =>
    `${code} · الإصدار ${version} · ص ${page} · ${section} · سجل ${recordId} · توثيق جزئي`,

  outcome: {
    satisfied: "مستوفى",
    "needs-change": "يحتاج تعديلاً",
    "missing-input": "ينقصه بيان",
    "needs-review": "يحتاج مراجعة مختص",
  } satisfies Record<Outcome, string>,
  applicability: {
    applicable: "منطبق",
    "not-applicable": "غير منطبق",
    unresolved: "لم يُحسم انطباقه",
  } satisfies Record<Applicability, string>,

  coverage(coverage: Exclude<Coverage, { kind: "ready" }>, activityAr: string): string {
    switch (coverage.kind) {
      case "no-basis":
        return `لا يوجد في الأدلة السكنية المتاحة للنظام سند لنشاط «${activityAr}». لم يُحسم السماح به، ويُحال الطلب للمراجع المختص. نسبة المطابقة غير متاحة.`;
      case "no-system":
        return "نظام البناء لهذه القطعة غير معروف، فلا يمكن تحديد الدليل الذي تُفحص مقابله المدخلات.";
      case "no-guide":
        return `بنود نظام البناء ${coverage.systemCode} غير مجهّزة في هذه النسخة.`;
      case "type-not-in-guide":
        return `دليل ${coverage.systemCode} في ملفات الفريق لا يتضمن نمط «${activityAr}». الأنماط المذكورة فيه: ${coverage.guideTypesAr.join("، ")}. لم يُحسم السماح، ويُحال الطلب للمراجع المختص.`;
      case "rules-not-prepared":
        return `نمط «${activityAr}» مذكور في دليل ${coverage.systemCode}، لكن بنوده لم تُجهّز للفحص في هذه النسخة. عدم ظهور ملاحظات لا يعني اجتياز المشروع.`;
    }
  },
};
