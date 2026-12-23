"use client";

import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import { StepForm, stepFormLabels, type GoalDraft, type StepFormLabels } from "./step-form";

type Option = { value: string; label: string };
type Content = { labels: StepFormLabels; rhythms: [Option, ...Option[]]; draft: GoalDraft };

const content: Record<RecipeLocale, Content> = {
  en: {
    labels: stepFormLabels,
    rhythms: [
      { value: "daily", label: "Every day" },
      { value: "weekdays", label: "On weekdays" },
      { value: "weekly", label: "Once a week" },
    ],
    draft: { name: "Read before bed", minutes: "25", rhythm: "daily" },
  },
  fa: {
    labels: {
      steps: "گام‌ها",
      stepNames: ["هدف", "آهنگ", "مرور"],
      done: "انجام شد",
      now: "اکنون",
      later: "بعد",
      goalTitle: "چه می‌خواهید انجام دهید؟",
      name: "نام هدف",
      nameHint: "یک فعل کمک می‌کند: «خواندن»، «پیاده‌روی»، «تمرین زبان».",
      nameError: "برای هدف نامی بنویسید.",
      rhythmTitle: "چند بار و چه مدت؟",
      rhythm: "چند بار",
      minutes: "دقیقه در هر بار",
      minutesError: "عددی از ۵ تا ۲۴۰ بنویسید.",
      reviewTitle: "همه چیز درست است؟",
      minutesValue: (minutes) => `${Number(minutes).toLocaleString("fa")} دقیقه`,
      change: (field) => `تغییر: ${field}`,
      back: "بازگشت",
      next: "بعدی",
      submit: "ساختن هدف",
      failedTitle: "هدف ساخته نشد",
      failedDescription: "پاسخ‌های شما هنوز اینجاست. دوباره بکوشید.",
      createdTitle: "هدف آماده است",
      createdDescription: "از فردا در برنامه دیده می‌شود.",
      again: "ساختن یکی دیگر",
    },
    rhythms: [
      { value: "daily", label: "هر روز" },
      { value: "weekdays", label: "روزهای کاری" },
      { value: "weekly", label: "هفته‌ای یک بار" },
    ],
    draft: { name: "خواندن پیش از خواب", minutes: "25", rhythm: "daily" },
  },
};

export function Example({ state, locale }: RecipeExampleProps) {
  const { labels, rhythms, draft } = content[locale];
  const started = state !== "default";
  return (
    <StepForm
      rhythms={rhythms}
      labels={labels}
      initialDraft={started ? draft : undefined}
      initialStep={started ? 2 : 0}
      initialStatus={state === "error" ? "failed" : state === "success" ? "created" : "editing"}
      onSubmit={() => new Promise((resolve) => setTimeout(resolve, 400))}
    />
  );
}
