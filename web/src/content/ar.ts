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
} as const;
