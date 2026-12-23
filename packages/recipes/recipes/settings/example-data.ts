/** Sample data for every platform. */
export const dariLabels = {
  title: "تنظیمات",
  navigation: "بخش‌های تنظیمات",
  profile: "نمایه",
  name: "نام",
  nameHint: "کسانی که برنامه را با آنان شریک می‌کنید، این نام را می‌بینند.",
  nameError: "نام را بنویسید.",
  region: "زبان و هفته",
  language: "زبان",
  weekStart: "آغاز هفته",
  notifications: "اعلان‌ها",
  reminders: "یادآوری",
  remindersHint: "یک پیام شبانه، اگر روز هنوز بسته نشده باشد.",
  weeklyReport: "گزارش هفتگی",
  weeklyReportHint: "خلاصه‌ای با ایمیل، هر دوشنبه.",
  loading: "تنظیمات در حال بارگذاری است…",
  loadFailedTitle: "تنظیمات باز نشد",
  loadFailedDescription: "چیزی تغییر نکرده است. اتصال را بررسی کنید و دوباره بکوشید.",
  retry: "دوباره",
  unsaved: "تغییرهای ذخیره‌نشده دارید",
  save: "ذخیره",
  discard: "لغو تغییرها",
  saved: "تنظیمات ذخیره شد",
  saveFailedTitle: "تغییرها ذخیره نشد",
  saveFailedDescription: "هنوز در همین صفحه است. دوباره ذخیره کنید.",
  discardTitle: "تغییرها لغو شود؟",
  discardDescription: "تنظیمات به آخرین نسخهٔ ذخیره‌شده برمی‌گردد.",
  keep: "ادامهٔ ویرایش",
};

export const content = {
  en: {
    values: {
      name: "Maya Chen",
      language: "en",
      weekStart: "monday",
      reminders: true,
      weeklyReport: false,
    },
    languages: [
      { value: "en", label: "English" },
      { value: "fa", label: "Dari" },
      { value: "ru", label: "Russian" },
    ],
    weekStarts: [
      { value: "monday", label: "Monday" },
      { value: "saturday", label: "Saturday" },
      { value: "sunday", label: "Sunday" },
    ],
  },
  fa: {
    values: {
      name: "مایا رحیمی",
      language: "fa",
      weekStart: "saturday",
      reminders: true,
      weeklyReport: false,
    },
    languages: [
      { value: "fa", label: "دری" },
      { value: "en", label: "انگلیسی" },
      { value: "ru", label: "روسی" },
    ],
    weekStarts: [
      { value: "saturday", label: "شنبه" },
      { value: "sunday", label: "یکشنبه" },
      { value: "monday", label: "دوشنبه" },
    ],
  },
};
