"use client";

import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  ContactForm,
  contactFormLabels,
  type ContactFormLabels,
  type ContactRequest,
  type ContactTopic,
} from "./contact-form";

const labels: Record<RecipeLocale, ContactFormLabels> = {
  en: contactFormLabels,
  fa: {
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
  },
};

const topics: Record<RecipeLocale, [ContactTopic, ...ContactTopic[]]> = {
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

const written: Record<RecipeLocale, ContactRequest> = {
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

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 400));

export function Example({ state, locale }: RecipeExampleProps) {
  return (
    <ContactForm
      topics={topics[locale]}
      labels={labels[locale]}
      initialRequest={state === "default" ? undefined : written[locale]}
      initialStatus={state === "error" ? "failed" : state === "success" ? "sent" : "editing"}
      onSubmit={wait}
    />
  );
}
