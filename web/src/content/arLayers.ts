/** Arabic UI text for authority layers (public map hover and the editor's layers panel). */
export const arLayers = {
  tooltipTitle: "الجهات في هذا الموقع",
  approximate: "حدود تقريبية مرسومة يدويًا، وليست حدودًا رسمية.",
  approximateShort: "حدود تقريبية",

  atPoint: {
    title: "ما ينطبق هنا (مرشّح)",
    close: "إغلاق",
    loading: "جارٍ البحث عن النطاقات والمستندات…",
    error: "تعذّر جلب النطاقات لهذه النقطة.",
    none: "لا توجد نطاقات مرسومة تغطي هذه النقطة.",
    noDocuments: "لم يُربط بهذا النطاق أي مستند بعد.",
    viewRequirements: (count: number) => `عرض البنود المستخرجة (${count.toLocaleString("ar-SA")})`,
    openSource: "فتح المصدر الرسمي",
  },
  legendTitle: "طبقات الجهات",
  loadFailed: "تعذّر تحميل طبقات الجهات.",
  retry: "إعادة المحاولة",
  legendToggle: (count: number) => `طبقات الجهات (${count})`,
  regionCount: (count: number) => (count === 0 ? "لا نطاقات" : count === 1 ? "نطاق واحد" : `${count} نطاقات`),
  documentCount: (count: number) => (count === 0 ? "لا مستندات" : count === 1 ? "مستند واحد" : `${count} مستندات`),
  requirementCount: (count: number) => (count === 1 ? "بند واحد مستخرج" : `${count} بنداً مستخرجاً`),

  panel: {
    title: "طبقات الجهات",
    help: "كل طبقة تخص جهة واحدة: مستنداتها، والنطاقات التي ترسمها لها على الخريطة.",
    add: "طبقة جديدة",
    addLabel: "إضافة طبقة جهة جديدة",
    empty: "لا توجد طبقات بعد. اضغط + لإضافة أول جهة.",
    active: "الطبقة النشطة",
    activeHint: "النطاقات الجديدة تُضاف إلى الطبقة النشطة.",
    noActive: "اختر طبقة نشطة قبل الرسم.",
    show: "إظهار",
    documents: "المستندات",
    noDocuments: "لا توجد مستندات لهذه الجهة بعد.",
    addDocument: "إضافة مستند",
    readOnly: "عرض فقط: سجّل الدخول كمحرر لإضافة الطبقات وحفظ النطاقات.",
  },

  form: {
    title: "طبقة جهة جديدة",
    name: "اسم الجهة",
    namePlaceholder: "اختر من القائمة أو اكتب اسم الجهة",
    color: "لون الطبقة",
    documentsTitle: "مستندات الجهة",
    documentsHelp: "مراجع فقط (العنوان والرابط والإصدار)؛ لا تُرفع ملفات.",
    fromRegister: "من سجل المستندات الرسمية",
    manual: "مستند آخر",
    docTitle: "عنوان المستند",
    docUrl: "الرابط (https)",
    docEdition: "الإصدار",
    docEffective: "تاريخ السريان",
    docStatus: "حالة الدليل",
    addRow: "إضافة مستند آخر",
    removeRow: "إزالة",
    save: "حفظ الطبقة",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ…",
  },

  region: {
    layer: "طبقة الجهة",
    documents: "المستندات التي تنطبق في هذا النطاق",
    saved: "محفوظ",
    unsaved: "غير محفوظ",
    save: "حفظ في الخادم",
    update: "حفظ التعديلات",
    saving: "جارٍ الحفظ…",
    needsLayer: "اختر طبقة الجهة لهذا النطاق قبل الحفظ.",
  },

  gate: {
    title: "محرر النطاقات — للجهات المختصة",
    audience:
      "هذه الصفحة مخصّصة للجهات المختصة التي ترسم حدود النطاقات، مثل موظفي أمانة منطقة الرياض. تظهر أدوات الرسم بعد تسجيل الدخول فقط.",
    sharedPasscode: "الدخول حاليًا برمز مشترك لفريق التحرير؛ الحسابات الفردية لكل جهة ضمن خطة التطوير.",
    checking: "جارٍ التحقق من جلسة الدخول…",
    sessionFailed: "تعذّر التحقق من جلسة الدخول. أعد تحميل الصفحة.",
    backToMap: "← العودة إلى الخريطة",
  },

  session: {
    title: "دخول المحررين",
    name: "اسمك (يُسجَّل مع كل تعديل)",
    passcode: "رمز المحررين",
    signIn: "دخول",
    signOut: "خروج",
    signedInAs: (name: string) => `مسجّل كمحرر: ${name}`,
    disabled: "التحرير غير مفعّل في هذه النسخة (لم يُضبط رمز المحررين).",
  },

  storage: {
    unconfigured: "لا توجد قاعدة بيانات مضبوطة؛ لا يمكن حفظ شيء الآن.",
    memory: "تخزين مؤقت للتطوير: يضيع عند إعادة تشغيل الخادم.",
  },

  errors: {
    load: "تعذّر تحميل طبقات الجهات.",
    unauthorized: "انتهت جلسة المحرر؛ سجّل الدخول مجددًا.",
    wrong_passcode: "رمز المحررين غير صحيح.",
    duplicate: "توجد طبقة لهذه الجهة مسبقًا.",
    conflict: "عدّل شخص آخر هذا النطاق؛ أعد تحميل الصفحة ثم حاول مجددًا.",
    invalid: "البيانات غير صالحة؛ تحقّق من الحقول وشكل النطاق.",
    rate_limited: "تعديلات كثيرة خلال دقيقة؛ انتظر قليلًا.",
    storage_unconfigured: "لا توجد قاعدة بيانات مضبوطة؛ لم يُحفظ شيء.",
    editing_disabled: "التحرير غير مفعّل في هذه النسخة.",
    generic: "تعذّر الحفظ؛ لم يُحفظ شيء.",
  },
} as const;

export type LayersErrorCode = keyof typeof arLayers.errors;

export function layersErrorMessage(code: string | undefined): string {
  return code && code in arLayers.errors ? arLayers.errors[code as LayersErrorCode] : arLayers.errors.generic;
}
