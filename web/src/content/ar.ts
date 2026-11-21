/** Arabic UI copy, kept in one place so wording can be reviewed and extended. */
export const ar = {
  appName: "بوصلة العمران",
  appTagline: "مساعد للأدلة والاشتراطات العمرانية في مدينة الرياض",
  prototypeBadge: "نموذج أولي",

  selectedLocationTitle: "الموقع المحدد",
  emptySelection: "انقر على أي نقطة في الخريطة لعرض إحداثياتها.",
  latitudeLabel: "خط العرض",
  longitudeLabel: "خط الطول",
  coordinateNotParcel: "هذه الإحداثيات تمثّل نقطة على الخريطة، وليست قطعة أرض مُعرَّفة.",
  unverifiedNotice: "لم يتم التحقق من بيانات قطعة الأرض أو نظام البناء لهذا الموقع",

  dataSourceTitle: "مصدر البيانات",
  dataSourceBody:
    "الخريطة الأساسية من OpenFreeMap وبيانات OpenStreetMap، وهي للسياق البصري فقط وليست مصدراً معتمداً لحدود القطع أو أنظمة البناء.",
  dataStatus: "حالة البيانات: تجريبية — غير متحقق منها",

  mapRegionLabel: "خريطة تفاعلية لمدينة الرياض",
  mapLoading: "جارٍ تحميل الخريطة…",
  mapErrorTitle: "تعذّر تحميل الخريطة",
  mapErrorBody: "تحقّق من اتصالك بالإنترنت ثم أعد المحاولة.",
  mapRetry: "إعادة المحاولة",
  mapTileWarning: "تعذّر تحميل بعض أجزاء الخريطة الأساسية.",

  statuses: {
    verified: "موثّق",
    partial: "جزئي",
    unknown: "غير معروف",
    conflicting: "متعارض",
    demo: "توضيحي",
  },

  demo: {
    bannerTitle: "نسخة توضيحية",
    bannerBody:
      "جميع الحدود والجهات والبنود والقيم المعروضة اصطناعية أعدّها الفريق لأغراض العرض، وليست بيانات تنظيمية رسمية ولا نتيجة امتثال.",

    startTitle: "جرّب السيناريو التوضيحي",
    startBody:
      "ثلاث جهات توضيحية تنشر ثلاثة نطاقات متداخلة فوق موقع واحد. انتقل إلى القطعة ثم انقر عليها لعرض «هويتها المكانية».",
    goToParcel: "الانتقال إلى القطعة التوضيحية",
    viewScopes: "عرض النطاقات الثلاثة",

    outsideTitle: "خارج تغطية البيانات التوضيحية",
    outsideBody:
      "بيانات هذه النقطة غير متوفرة في النسخة التجريبية. هذا لا يعني عدم وجود اشتراطات عليها.",

    parcelCardTitle: "بطاقة القطعة التوضيحية",
    parcelIdLabel: "معرّف القطعة",
    approxAreaLabel: "مساحة تقريبية محسوبة من الشكل التوضيحي",
    areaUnit: "م²",
    landUseLabel: "استخدام الأرض",

    identityTitle: "الهوية المكانية — النطاقات المتقاطعة",
    identityBody:
      "قد تتقاطع نطاقات عدة جهات فوق الموقع نفسه. كل علاقة أدناه محسوبة هندسيًا من الأشكال التوضيحية.",
    spatial: {
      inside: "داخل النطاق بالكامل",
      partial: "تقاطع جزئي",
      outside: "خارج النطاق",
      unknown: "غير معروف",
    },
    legendTitle: "النطاقات التوضيحية على الخريطة",
    precedenceNote:
      "لا توجد أولوية معتمدة بين الجهات عند تعارض الاشتراطات؛ يُعرض التعارض كما هو للمراجعة البشرية.",

    activityTitle: "النشاط المقترح",
    activityBody:
      "اختيار النشاط يرشّح البنود المعروضة فقط، ولا يعني السماح بالنشاط على هذه القطعة.",

    clausesTitle: "الاشتراطات المرشّحة",
    pageAbbrev: "ص",
    editionLabel: "نسخة توضيحية 1",

    show3D: "عرض الكتلة ثلاثية الأبعاد (توضيحي)",
    hide3D: "إخفاء الكتلة ثلاثية الأبعاد",
    massingNote: (setbackM: number, heightM: number) =>
      `الكتلة المعروضة توضيح هندسي لارتداد أمامي ${setbackM} أمتار وارتفاع أقصى ${heightM} أمتار من بنود توضيحية — وليست نتيجة امتثال.`,

    explainTitle: "اسأل مساعد الشرح",
    explainBody:
      "يشرح المساعد النتائج المعروضة فقط ولا يصدر أحكامًا. يُرسل سؤالك إلى مزوّد نموذج خارجي (DeepSeek).",
    explainPlaceholder: "مثال: لماذا يظهر اشتراط الوادي مع أنه غير محسوم؟",
    explainSubmit: "اشرح النتائج",
    explainLoading: "جارٍ توليد الشرح…",
    explainModelBadge: "إجابة مولّدة من نموذج ذكاء اصطناعي — للشرح فقط",
    explainDeterministicBadge: "شرح آلي حتمي (النموذج غير متاح حاليًا)",
    explainError: "تعذّر توليد الشرح. حاول مرة أخرى.",
  },
} as const;
