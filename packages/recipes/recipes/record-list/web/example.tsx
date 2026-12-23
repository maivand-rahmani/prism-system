"use client";

import * as React from "react";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  RecordList,
  recordListLabels,
  type ListRecord,
  type RecordListLabels,
  type RecordSource,
} from "./record-list";

const labels: Record<RecipeLocale, RecordListLabels> = {
  en: recordListLabels,
  fa: {
    title: "پروژه‌ها",
    create: "پروژهٔ تازه",
    search: "جست‌وجو با نام",
    status: "وضعیت",
    allStatuses: "همهٔ وضعیت‌ها",
    statuses: { active: "در جریان", review: "در بازبینی", archived: "بایگانی" },
    results: (count) => `${count.toLocaleString("fa")} پروژه`,
    actions: (name) => `کارها: ${name}`,
    rename: "تغییر نام",
    archive: "بایگانی",
    restore: "بازگرداندن",
    updated: (when) => `به‌روزرسانی: ${when}`,
    archivedToast: (name) => `«${name}» بایگانی شد`,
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
  },
};

const records: Record<RecipeLocale, ListRecord[]> = {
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

export function Example({ state, locale }: RecipeExampleProps) {
  const [items, setItems] = React.useState(state === "empty" ? [] : records[locale]);
  const [retried, setRetried] = React.useState(false);
  const source: RecordSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", records: items };
  return (
    <RecordList
      source={source}
      onCreate={() => setItems(records[locale])}
      onRename={() => {}}
      onStatusChange={({ id }, status) =>
        setItems((current) =>
          current.map((record) => (record.id === id ? { ...record, status } : record)),
        )
      }
      onRetry={() => setRetried(true)}
      labels={labels[locale]}
    />
  );
}
