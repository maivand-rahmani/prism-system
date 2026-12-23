"use client";

import * as React from "react";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  StatsOverview,
  statsOverviewLabels,
  type StatsData,
  type StatsOverviewLabels,
  type StatsSource,
} from "./stats-overview";

type Content = {
  labels: StatsOverviewLabels;
  periods: { value: string; label: string }[];
  data: StatsData;
};

const content: Record<RecipeLocale, Content> = {
  en: {
    labels: statsOverviewLabels,
    periods: [
      { value: "week", label: "This week" },
      { value: "month", label: "This month" },
    ],
    data: {
      metrics: [
        {
          id: "focus",
          label: "Focused time",
          value: "21 h 40 min",
          change: { text: "+2 h 10 min", direction: "better" },
        },
        {
          id: "days",
          label: "Closed days",
          value: "5 of 7",
          change: { text: "+1", direction: "better" },
        },
        {
          id: "sleep",
          label: "Average sleep",
          value: "6 h 50 min",
          change: { text: "−25 min", direction: "worse" },
        },
        {
          id: "goals",
          label: "Weekly goals",
          value: "3 of 4",
          change: { text: "0", direction: "same" },
        },
      ],
      shares: [
        { id: "work", label: "Work", value: "26 h", percent: "41%" },
        { id: "study", label: "Study", value: "14 h 30 min", percent: "23%" },
        { id: "sport", label: "Sport", value: "5 h", percent: "8%" },
      ],
      events: [
        {
          id: "day",
          title: "Friday is closed",
          dateTime: "2026-12-18T21:40",
          time: "Dec 18, 21:40",
          detail: "All three results are done.",
        },
        {
          id: "goal",
          title: "Reading goal reached",
          dateTime: "2026-12-17T20:05",
          time: "Dec 17, 20:05",
        },
      ],
    },
  },
  fa: {
    labels: {
      title: "آمار",
      period: "بازه",
      shares: "وقت کجا رفت",
      events: "رویدادهای تازه",
      better: "بهتر",
      worse: "بدتر",
      same: "بدون تغییر",
      loading: "عددها در حال بارگذاری است…",
      emptyTitle: "برای این بازه هنوز عددی نیست",
      emptyDescription: "پس از نخستین روز ذخیره‌شده پیدا می‌شود.",
      emptyAction: "برنامه‌ریزی یک روز",
      failedTitle: "عددها باز نشد",
      failedDescription: "یادداشت‌های شما سالم است. دوباره بکوشید.",
      retry: "دوباره",
    },
    periods: [
      { value: "week", label: "این هفته" },
      { value: "month", label: "این ماه" },
    ],
    data: {
      metrics: [
        {
          id: "focus",
          label: "وقت تمرکز",
          value: "۲۱ ساعت و ۴۰ دقیقه",
          change: { text: "۲ ساعت بیشتر", direction: "better" },
        },
        {
          id: "days",
          label: "روزهای بسته‌شده",
          value: "۵ از ۷",
          change: { text: "۱ روز بیشتر", direction: "better" },
        },
        {
          id: "sleep",
          label: "میانگین خواب",
          value: "۶ ساعت و ۵۰ دقیقه",
          change: { text: "۲۵ دقیقه کمتر", direction: "worse" },
        },
        {
          id: "goals",
          label: "هدف‌های هفته",
          value: "۳ از ۴",
          change: { text: "مانند هفتهٔ پیش", direction: "same" },
        },
      ],
      shares: [
        { id: "work", label: "کار", value: "۲۶ ساعت", percent: "۴۱٪" },
        { id: "study", label: "درس", value: "۱۴ ساعت", percent: "۲۳٪" },
        { id: "sport", label: "ورزش", value: "۵ ساعت", percent: "۸٪" },
      ],
      events: [
        {
          id: "day",
          title: "روز جمعه بسته شد",
          dateTime: "2026-12-18T21:40",
          time: "۱۸ دسامبر، ۲۱:۴۰",
          detail: "هر سه نتیجه انجام شد.",
        },
        {
          id: "goal",
          title: "هدف مطالعه انجام شد",
          dateTime: "2026-12-17T20:05",
          time: "۱۷ دسامبر، ۲۰:۰۵",
        },
      ],
    },
  },
};

export function Example({ state, locale }: RecipeExampleProps) {
  const { labels, periods, data } = content[locale];
  const [period, setPeriod] = React.useState("week");
  const [refreshing, setRefreshing] = React.useState(false);
  const [retried, setRetried] = React.useState(false);

  const source: StatsSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : refreshing
          ? { status: "loading", previous: data }
          : { status: "ready", data: state === "empty" ? null : data };

  return (
    <StatsOverview
      source={source}
      periods={periods}
      period={period}
      onPeriodChange={(next) => {
        setPeriod(next);
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 600);
      }}
      onRetry={() => setRetried(true)}
      planHref="#plan"
      labels={labels}
    />
  );
}
