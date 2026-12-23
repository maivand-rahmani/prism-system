import type { WeekStreakDay } from "./week-streak.types";

export const EXAMPLE_WEEK: readonly WeekStreakDay[] = [
  { id: "mon", label: "Mon", name: "Monday", status: "done" },
  { id: "tue", label: "Tue", name: "Tuesday", status: "done" },
  { id: "wed", label: "Wed", name: "Wednesday", status: "missed" },
  { id: "thu", label: "Thu", name: "Thursday", status: "rest" },
  { id: "fri", label: "Fri", name: "Friday", status: "done", current: true },
  { id: "sat", label: "Sat", name: "Saturday", status: "upcoming" },
  { id: "sun", label: "Sun", name: "Sunday", status: "upcoming" },
];
