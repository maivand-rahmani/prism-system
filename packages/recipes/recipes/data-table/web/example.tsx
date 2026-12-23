"use client";

import * as React from "react";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  DataTable,
  dataTableLabels,
  type DataTableLabels,
  type TableQuery,
  type TableRow,
  type TableSource,
} from "./data-table";

const labels: Record<RecipeLocale, DataTableLabels> = {
  en: dataTableLabels,
  fa: {
    title: "هزینه‌ها",
    description: "هزینه‌های ماه انتخاب‌شده",
    search: "جست‌وجو",
    clearSearch: "پاک کردن جست‌وجو",
    selectAll: "انتخاب همهٔ ردیف‌های این صفحه",
    selectRow: (name) => `انتخاب ${name}`,
    selected: (count) => `${count.toLocaleString("fa")} انتخاب شد`,
    remove: "حذف",
    removeTitle: (count) => `${count.toLocaleString("fa")} هزینه حذف شود؟`,
    removeDescription: "از همهٔ گزارش‌ها پاک می‌شود و برگشت ندارد.",
    cancel: "لغو",
    name: "نام",
    status: "وضعیت",
    date: "تاریخ",
    amount: "مبلغ",
    pages: "صفحه‌های هزینه",
    previous: "قبلی",
    next: "بعدی",
    page: (page) => `صفحهٔ ${page.toLocaleString("fa")}`,
    pageNumber: (page) => page.toLocaleString("fa"),
    loading: "هزینه‌ها در حال بارگذاری است…",
    emptyTitle: "هزینه‌ای نیست",
    emptyDescription: "چیزی با جست‌وجو نمی‌خواند، یا این ماه هنوز خالی است.",
    failedTitle: "هزینه‌ها باز نشد",
    failedDescription: "اتصال را بررسی کنید و دوباره بکوشید.",
    retry: "دوباره",
  },
};

const PAGE_SIZE = 4;
type Expense = { id: string; name: string; paid: boolean; day: number; amount: number };

const names: Record<RecipeLocale, [string, ...string[]]> = {
  en: ["Rent", "Groceries", "Internet", "Books", "Bus pass", "Dentist", "Gift for Omar"],
  fa: ["کرایهٔ خانه", "خوراک", "اینترنت", "کتاب", "بلیت بس", "دندانپزشک", "هدیه برای عمر"],
};
const statuses = { en: ["Paid", "Waiting"], fa: ["پرداخت شد", "در انتظار"] } as const;
const amounts = [640, 182.4, 35, 48.9, 60, 120, 27.5];

const expensesOf = (locale: RecipeLocale): Expense[] =>
  names[locale].map((name, index) => ({
    id: `expense-${index}`,
    name,
    paid: index % 3 !== 1,
    day: 3 + index * 3,
    amount: amounts[index] ?? 0,
  }));

function toRow(expense: Expense, locale: RecipeLocale): TableRow {
  const [paid, waiting] = statuses[locale];
  const date = new Date(Date.UTC(2026, 11, expense.day));
  return {
    id: expense.id,
    name: expense.name,
    status: expense.paid ? { text: paid, tone: "success" } : { text: waiting, tone: "warning" },
    date: {
      dateTime: date.toISOString().slice(0, 10),
      text: date.toLocaleDateString(locale === "fa" ? "fa-u-ca-gregory" : "en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
    },
    amount: expense.amount.toLocaleString(locale === "fa" ? "fa" : "en-US", {
      style: "currency",
      currency: "EUR",
    }),
  };
}

/** Stands in for the server: search, order, and pages over the whole list. */
function answer(expenses: Expense[], { search, sort, page }: TableQuery, locale: RecipeLocale) {
  const found = expenses.filter(({ name }) =>
    name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  const sign = sort.direction === "ascending" ? 1 : -1;
  found.sort((left, right) => {
    if (sort.key === "name") return sign * left.name.localeCompare(right.name, locale);
    return sort.key === "date"
      ? sign * (left.day - right.day)
      : sign * (left.amount - right.amount);
  });
  return {
    rows: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => toRow(row, locale)),
    pages: Math.ceil(found.length / PAGE_SIZE),
  };
}

const firstQuery: TableQuery = {
  search: "",
  sort: { key: "date", direction: "descending" },
  page: 1,
};

export function Example({ state, locale }: RecipeExampleProps) {
  const [expenses, setExpenses] = React.useState(() =>
    state === "empty" ? [] : expensesOf(locale),
  );
  const [query, setQuery] = React.useState(firstQuery);
  const [retried, setRetried] = React.useState(false);
  const source: TableSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", ...answer(expenses, query, locale) };
  return (
    // A router replaces this handler: page links are real addresses.
    <div
      onClick={(event) => {
        const href = (event.target as Element).closest("a")?.getAttribute("href");
        if (!href?.startsWith("#page-")) return;
        event.preventDefault();
        setQuery({ ...query, page: Number(href.slice("#page-".length)) });
      }}
    >
      <DataTable
        source={source}
        query={query}
        queryHref={({ page }) => `#page-${page}`}
        onQueryChange={setQuery}
        onRemove={(ids) =>
          setExpenses((current) => current.filter((expense) => !ids.includes(expense.id)))
        }
        onRetry={() => setRetried(true)}
        labels={labels[locale]}
      />
    </div>
  );
}
