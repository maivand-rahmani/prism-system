"use client";

import * as React from "react";
import type { WeekStreakDay } from "@prism-examples/habit-kit";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  HabitWeek,
  habitWeekLabels,
  type Habit,
  type HabitSource,
  type HabitWeekLabels,
} from "./habit-week";

const labels: Record<RecipeLocale, HabitWeekLabels> = {
  en: habitWeekLabels,
  fa: {
    title: "عادت‌های این هفته",
    kept: (done, planned) => `${done.toLocaleString("fa")} از ${planned.toLocaleString("fa")} روز`,
    week: (habit) => `${habit}: برای تغییر، روز را فشار دهید`,
    add: "افزودن عادت",
    loading: "عادت‌ها در حال بارگذاری است…",
    emptyTitle: "هنوز عادتی نیست",
    emptyDescription: "با یک کار کوچک آغاز کنید که هر روز از عهده‌اش برمی‌آیید.",
    failedTitle: "عادت‌ها باز نشد",
    failedDescription: "نشانه‌های شما سالم است. دوباره بکوشید.",
    retry: "دوباره",
    notSavedTitle: "نشانهٔ آخر ذخیره نشد",
    notSavedDescription: "روز به وضعیت پیشین برگشت. یک بار دیگر فشار دهید.",
    statuses: { done: "انجام شد", missed: "انجام نشد", rest: "روز استراحت", upcoming: "در پیش" },
  },
};

const dayNames: Record<RecipeLocale, [label: string, name: string][]> = {
  en: [
    ["Mon", "Monday"],
    ["Tue", "Tuesday"],
    ["Wed", "Wednesday"],
    ["Thu", "Thursday"],
    ["Fri", "Friday"],
    ["Sat", "Saturday"],
    ["Sun", "Sunday"],
  ],
  fa: [
    ["ش", "شنبه"],
    ["۱ش", "یکشنبه"],
    ["۲ش", "دوشنبه"],
    ["۳ش", "سه‌شنبه"],
    ["۴ش", "چهارشنبه"],
    ["۵ش", "پنجشنبه"],
    ["ج", "جمعه"],
  ],
};

const habits = [
  {
    id: "reading",
    name: { en: "Reading", fa: "خواندن" },
    statuses: ["done", "done", "missed", "rest", "done", "upcoming", "upcoming"],
  },
  {
    id: "walk",
    name: { en: "Evening walk", fa: "پیاده‌روی شبانه" },
    statuses: ["done", "done", "done", "done", "done", "upcoming", "upcoming"],
  },
] as const;

const habitsOf = (locale: RecipeLocale): Habit[] =>
  habits.map(({ id, name, statuses }) => ({
    id,
    name: name[locale],
    days: dayNames[locale].map(([label, dayName], index): WeekStreakDay => ({
      id: `day-${index}`,
      label,
      name: dayName,
      status: statuses[index] ?? "upcoming",
      current: index === 4,
    })),
  }));

export function Example({ state, locale }: RecipeExampleProps) {
  const [retried, setRetried] = React.useState(false);
  // The error example refuses the first mark as well, to show the rollback.
  const refuse = React.useRef(state === "error");
  const source: HabitSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", habits: state === "empty" ? [] : habitsOf(locale) };

  async function mark() {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (refuse.current) {
      refuse.current = false;
      throw new Error("The server did not answer.");
    }
  }

  return (
    <HabitWeek
      source={source}
      addHref="#add"
      onMark={mark}
      onRetry={() => setRetried(true)}
      labels={labels[locale]}
    />
  );
}
