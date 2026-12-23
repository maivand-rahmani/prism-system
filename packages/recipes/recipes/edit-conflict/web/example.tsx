"use client";

import * as React from "react";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  EditConflict,
  editConflictLabels,
  type ConflictField,
  type ConflictSource,
  type EditConflictLabels,
} from "./edit-conflict";

type Content = { labels: EditConflictLabels; savedBy: string; fields: ConflictField[] };

const content: Record<RecipeLocale, Content> = {
  en: {
    labels: editConflictLabels,
    savedBy: "Saved from your phone at 21:40",
    fields: [
      { id: "sleep", label: "Sleep", mine: "7 h 30 min", theirs: "6 h 50 min" },
      { id: "result", label: "Main result", mine: "Report sent", theirs: "Report moved to Monday" },
    ],
  },
  fa: {
    labels: {
      title: "این یادداشت پیش از شما ذخیره شده است",
      description: (savedBy) =>
        `${savedBy}. در هر بخش بگویید کدام بماند. تا دکمه را نزنید، چیزی ذخیره نمی‌شود.`,
      mine: "از شما",
      theirs: "ذخیره‌شده",
      save: "ذخیرهٔ نسخهٔ انتخاب‌شده",
      allTheirs: "گذشتن از تغییرهای من",
      loading: "نسخهٔ ذخیره‌شده در حال بارگذاری است…",
      loadFailedTitle: "نسخهٔ ذخیره‌شده باز نشد",
      loadFailedDescription: "تغییرهای شما هنوز در همین پنجره است. دوباره بکوشید.",
      retry: "دوباره",
      saveFailedTitle: "یادداشت یک بار دیگر تغییر کرد",
      saveFailedDescription: "تازه‌ترین نسخه را باز کنید و دوباره انتخاب کنید.",
      savedTitle: "یادداشت ذخیره شد",
      savedDescription: "همان چیزهایی را دارد که انتخاب کردید.",
    },
    savedBy: "ساعت ۲۱:۴۰ از گوشی شما ذخیره شد",
    fields: [
      { id: "sleep", label: "خواب", mine: "۷ ساعت و ۳۰ دقیقه", theirs: "۶ ساعت و ۵۰ دقیقه" },
      {
        id: "result",
        label: "نتیجهٔ اصلی",
        mine: "گزارش فرستاده شد",
        theirs: "گزارش به دوشنبه ماند",
      },
    ],
  },
};

export function Example({ state, locale }: RecipeExampleProps) {
  const { labels, savedBy, fields } = content[locale];
  const [retried, setRetried] = React.useState(false);
  const source: ConflictSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", fields, savedBy };
  return (
    <EditConflict
      source={source}
      initialStatus={state === "success" ? "saved" : "choosing"}
      onRetry={() => setRetried(true)}
      onResolve={() => new Promise((resolve) => setTimeout(resolve, 400))}
      labels={labels}
    />
  );
}
