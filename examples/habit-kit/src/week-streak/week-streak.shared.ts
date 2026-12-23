import type { WeekStreakDay, WeekStreakStatus } from "./week-streak.types";

export const DEFAULT_STATUS_LABELS: Readonly<Record<WeekStreakStatus, string>> = {
  done: "done",
  missed: "missed",
  rest: "rest day",
  upcoming: "upcoming",
};

/** Shapes carry the status, so it never depends on color alone. */
export const STATUS_MARKS: Readonly<Record<WeekStreakStatus, string>> = {
  done: "✓",
  missed: "×",
  rest: "–",
  upcoming: "",
};

export function describeDay(
  day: WeekStreakDay,
  statusLabels: Readonly<Record<WeekStreakStatus, string>>,
): string {
  return `${day.name}, ${statusLabels[day.status]}`;
}
