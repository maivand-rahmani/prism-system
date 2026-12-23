"use client";

import * as React from "react";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  DetailPage,
  detailPageLabels,
  type DetailPageLabels,
  type DetailRecord,
  type DetailSource,
} from "./detail-page";

type Content = {
  labels: DetailPageLabels;
  parents: { href: string; label: string }[];
  record: DetailRecord;
};

const content: Record<RecipeLocale, Content> = {
  en: {
    labels: detailPageLabels,
    parents: [
      { href: "#library", label: "Library" },
      { href: "#reading", label: "Reading now" },
    ],
    record: {
      title: "A field guide to rivers",
      summary: "Borrowed until January. Chapters five to eight are for the winter course.",
      status: { text: "Reading", tone: "info" },
      facts: [
        { id: "author", name: "Author", value: "Nadia Karim" },
        { id: "pages", name: "Pages", value: "312" },
        { id: "place", name: "Now on", value: "Page 148" },
        { id: "due", name: "Return by", value: "January 14" },
      ],
      history: [
        {
          id: "chapter",
          title: "Chapter four finished",
          dateTime: "2026-12-20",
          time: "Dec 20",
          detail: "Two pages of notes.",
        },
        { id: "start", title: "Started", dateTime: "2026-12-02", time: "Dec 2" },
      ],
    },
  },
  fa: {
    labels: {
      path: "مسیر",
      facts: "جزئیات",
      history: "گذشته",
      edit: "ویرایش",
      remove: "حذف",
      removeTitle: (title) => `«${title}» حذف شود؟`,
      removeDescription: "یادداشت و گذشتهٔ آن برای همه پاک می‌شود و برگشت ندارد.",
      cancel: "نگه داشتن",
      loading: "در حال بارگذاری…",
      failedTitle: "این صفحه باز نشد",
      failedDescription: "شاید حذف شده باشد یا اتصال قطع شده است.",
      retry: "دوباره",
    },
    parents: [
      { href: "#library", label: "کتابخانه" },
      { href: "#reading", label: "در حال خواندن" },
    ],
    record: {
      title: "راهنمای رودها",
      summary: "تا ماه جنوری به امانت است. فصل‌های پنج تا هشت برای درس زمستانی است.",
      status: { text: "در حال خواندن", tone: "info" },
      facts: [
        { id: "author", name: "نویسنده", value: "نادیه کریم" },
        { id: "pages", name: "صفحه‌ها", value: "۳۱۲" },
        { id: "place", name: "اکنون", value: "صفحهٔ ۱۴۸" },
        { id: "due", name: "بازگرداندن تا", value: "۱۴ جنوری" },
      ],
      history: [
        {
          id: "chapter",
          title: "فصل چهارم تمام شد",
          dateTime: "2026-12-20",
          time: "۲۰ دسامبر",
          detail: "دو صفحه یادداشت.",
        },
        { id: "start", title: "آغاز شد", dateTime: "2026-12-02", time: "۲ دسامبر" },
      ],
    },
  },
};

export function Example({ state, locale }: RecipeExampleProps) {
  const { labels, parents, record } = content[locale];
  const [retried, setRetried] = React.useState(false);
  const source: DetailSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", record };
  return (
    <DetailPage
      source={source}
      parents={parents}
      editHref="#edit"
      onRemove={() => {}}
      onRetry={() => setRetried(true)}
      labels={labels}
    />
  );
}
