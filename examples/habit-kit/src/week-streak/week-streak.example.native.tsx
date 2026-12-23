import { useState } from "react";
import { WeekStreak } from "./week-streak";
import { EXAMPLE_WEEK } from "./week-streak.example-data";
import type { WeekStreakDay } from "./week-streak.types";

export function WeekStreakExample() {
  return <WeekStreak label="Reading, this week" days={EXAMPLE_WEEK} variant="card" />;
}

/** Pressing a day toggles it between done and missed. */
export function WeekStreakSelectableExample() {
  const [days, setDays] = useState(EXAMPLE_WEEK);
  const toggle = ({ id }: WeekStreakDay) =>
    setDays((current) =>
      current.map((day) =>
        day.id === id ? { ...day, status: day.status === "done" ? "missed" : "done" } : day,
      ),
    );
  return (
    <WeekStreak
      label="Reading, this week. Press a day to change it."
      days={days}
      size="sm"
      onDaySelect={toggle}
    />
  );
}
