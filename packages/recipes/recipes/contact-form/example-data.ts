import type { RecipeLocale } from "@prism-system/recipes/live";

type Topic = { value: string; label: string };

/** Sample data for every platform. */
export const dariLabels = {
  title: "نوشتن به پشتیبانی",
  description: "در یک روز کاری پاسخ می‌دهیم.",
  email: "ایمیل",
  emailHint: "فقط برای پاسخ دادن به شما استفاده می‌شود.",
  emailError: "نشانی را مانند name@company.com بنویسید.",
  topic: "موضوع",
  message: "پیام",
  messageHint: "چه شد، کجا و چه وقت. دو یا سه جمله کافی است.",
  messageError: "کمی بیشتر توضیح دهید: دست‌کم ۲۰ نویسه.",
  submit: "فرستادن",
  failedTitle: "پیام فرستاده نشد",
  failedDescription: "متن شما هنوز اینجاست. اتصال را بررسی کنید و دوباره بفرستید.",
  sentTitle: "پیام فرستاده شد",
  sentDescription: "پاسخ به نشانی شما می‌آید.",
  sendAnother: "نوشتن پیام دیگر",
};

export const topics: Record<RecipeLocale, [Topic, ...Topic[]]> = {
  en: [
    { value: "problem", label: "Something is broken" },
    { value: "idea", label: "An idea" },
    { value: "billing", label: "Billing" },
  ],
  fa: [
    { value: "problem", label: "چیزی کار نمی‌کند" },
    { value: "idea", label: "یک پیشنهاد" },
    { value: "billing", label: "پرداخت" },
  ],
};

export const written = {
  en: {
    email: "maya@example.com",
    topic: "problem",
    message: "The weekly report shows Monday twice since yesterday morning.",
  },
  fa: {
    email: "maya@example.com",
    topic: "problem",
    message: "از دیروز صبح، گزارش هفتگی روز دوشنبه را دو بار نشان می‌دهد.",
  },
};
