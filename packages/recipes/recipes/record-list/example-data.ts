import type { RecipeLocale } from "@prism-system/recipes/live";

/** Sample data for every platform. */
export const dariLabels = {
  title: "پروژه‌ها",
  create: "پروژهٔ تازه",
  search: "جست‌وجو با نام",
  status: "وضعیت",
  allStatuses: "همهٔ وضعیت‌ها",
  statuses: { active: "در جریان", review: "در بازبینی", archived: "بایگانی" },
  results: (count: number) => `${count.toLocaleString("fa")} پروژه`,
  actions: (name: string) => `کارها: ${name}`,
  rename: "تغییر نام",
  archive: "بایگانی",
  restore: "بازگرداندن",
  updated: (when: string) => `به‌روزرسانی: ${when}`,
  archivedToast: (name: string) => `«${name}» بایگانی شد`,
  undo: "برگرداندن",
  close: "بستن",
  notifications: "اعلان‌ها",
  loading: "پروژه‌ها در حال بارگذاری است…",
  emptyTitle: "هنوز پروژه‌ای نیست",
  emptyDescription: "پروژه هدف‌ها، یادداشت‌ها و نتیجه‌ها را یک‌جا نگه می‌دارد.",
  noMatchTitle: "چیزی پیدا نشد",
  noMatchDescription: "نوشته را بررسی کنید یا همهٔ وضعیت‌ها را نشان دهید.",
  clear: "پاک کردن جست‌وجو",
  failedTitle: "پروژه‌ها باز نشد",
  failedDescription: "همه سالم است. اتصال را بررسی کنید و دوباره بکوشید.",
  retry: "دوباره",
};

interface SampleRecord {
  id: string;
  href: string;
  name: string;
  summary: string;
  status: "active" | "review" | "archived";
  updated: string;
}

export const records: Record<RecipeLocale, SampleRecord[]> = {
  en: [
    {
      id: "garden",
      href: "#garden",
      name: "Winter garden",
      summary: "Seeds, light, and a watering plan until March.",
      status: "active",
      updated: "today",
    },
    {
      id: "thesis",
      href: "#thesis",
      name: "Thesis, chapter two",
      summary: "The review is with the supervisor.",
      status: "review",
      updated: "yesterday",
    },
    {
      id: "move",
      href: "#move",
      name: "Moving house",
      summary: "Boxes are unpacked, the address is changed.",
      status: "archived",
      updated: "in October",
    },
  ],
  fa: [
    {
      id: "garden",
      href: "#garden",
      name: "باغچهٔ زمستانی",
      summary: "بذر، نور و برنامهٔ آبیاری تا ماه مارچ.",
      status: "active",
      updated: "امروز",
    },
    {
      id: "thesis",
      href: "#thesis",
      name: "پایان‌نامه، فصل دوم",
      summary: "بازبینی نزد استاد راهنماست.",
      status: "review",
      updated: "دیروز",
    },
    {
      id: "move",
      href: "#move",
      name: "کوچ به خانهٔ تازه",
      summary: "جعبه‌ها باز شد و نشانی تغییر کرد.",
      status: "archived",
      updated: "در اکتبر",
    },
  ],
};
