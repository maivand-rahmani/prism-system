"use client";

import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import { MessagePage, type PageMessage } from "./message-page";

type Kind = "default" | "error" | "success";
type Content = {
  messages: Record<Kind, PageMessage>;
  home: string;
  help: string;
  retry: string;
};

const content: Record<RecipeLocale, Content> = {
  en: {
    messages: {
      default: {
        status: { text: "404", tone: "info" },
        title: "This page has moved or never existed",
        description: "Check the address, or start again from your day.",
      },
      error: {
        status: { text: "Failed", tone: "danger" },
        title: "The report did not open",
        description: "Your data is safe. Try again, or come back in a few minutes.",
        reference: "Reference for support: R-7F3A",
      },
      success: {
        status: { text: "Done", tone: "success" },
        title: "Your email is confirmed",
        description: "You can sign in from any device now.",
      },
    },
    home: "Open my day",
    help: "Get help",
    retry: "Try again",
  },
  fa: {
    messages: {
      default: {
        status: { text: "۴۰۴", tone: "info" },
        title: "این صفحه جابه‌جا شده یا هرگز نبوده است",
        description: "نشانی را بررسی کنید یا از صفحهٔ امروز آغاز کنید.",
      },
      error: {
        status: { text: "ناموفق", tone: "danger" },
        title: "گزارش باز نشد",
        description: "داده‌های شما سالم است. دوباره بکوشید یا چند دقیقه بعد برگردید.",
        reference: "شمارهٔ پیگیری: R-7F3A",
      },
      success: {
        status: { text: "انجام شد", tone: "success" },
        title: "ایمیل شما تأیید شد",
        description: "اکنون می‌توانید از هر دستگاهی وارد شوید.",
      },
    },
    home: "باز کردن امروز",
    help: "کمک",
    retry: "دوباره",
  },
};

export function Example({ state, locale }: RecipeExampleProps) {
  const { messages, home, help, retry } = content[locale];
  const kind: Kind = state === "error" || state === "success" ? state : "default";
  return (
    <MessagePage
      message={messages[kind]}
      primary={{ label: home, href: "#home" }}
      secondary={{ label: help, href: "#help" }}
      onRetry={kind === "error" ? { label: retry, run: () => {} } : undefined}
      focusTitle={kind === "error"}
    />
  );
}
