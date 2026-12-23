"use client";

import * as React from "react";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  Settings,
  settingsLabels,
  type SettingsLabels,
  type SettingsOption,
  type SettingsSource,
  type SettingsValues,
} from "./settings";

type Content = {
  labels: SettingsLabels;
  values: SettingsValues;
  languages: SettingsOption[];
  weekStarts: SettingsOption[];
};

const content: Record<RecipeLocale, Content> = {
  en: {
    labels: settingsLabels,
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
    labels: {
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
    },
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

export function Example({ state, locale }: RecipeExampleProps) {
  const { labels, values, languages, weekStarts } = content[locale];
  const [retried, setRetried] = React.useState(false);
  // The error example fails twice: once to load, once to save. Then everything works.
  const failSave = React.useRef(state === "error");
  const source: SettingsSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", values };

  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (failSave.current) {
      failSave.current = false;
      throw new Error("The server did not answer.");
    }
  }

  return (
    <Settings
      source={source}
      languages={languages}
      weekStarts={weekStarts}
      onSave={save}
      onRetry={() => setRetried(true)}
      initialSaveStatus={state === "success" ? "saved" : "idle"}
      labels={labels}
    />
  );
}
