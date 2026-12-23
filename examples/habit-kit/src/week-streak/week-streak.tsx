import * as React from "react";
import { DEFAULT_STATUS_LABELS, STATUS_MARKS, describeDay } from "./week-streak.shared";
import type { WeekStreakDay, WeekStreakSharedProps } from "./week-streak.types";
import "./week-streak.css";

export interface WeekStreakProps
  extends
    WeekStreakSharedProps,
    Omit<React.ComponentPropsWithoutRef<"ul">, "children" | "aria-label"> {}

/** The full description is read; the mark and the short label are only seen. */
function DayContent({ day, description }: { day: WeekStreakDay; description: string }) {
  return (
    <>
      <span className="week-streak-description">{description}</span>
      <span aria-hidden="true" className="week-streak-content">
        <span className="week-streak-mark">{STATUS_MARKS[day.status]}</span>
        <span className="week-streak-label">{day.label}</span>
      </span>
    </>
  );
}

export const WeekStreak = React.forwardRef<HTMLUListElement, WeekStreakProps>(function WeekStreak(
  {
    label,
    days,
    variant = "plain",
    size = "md",
    onDaySelect,
    statusLabels = DEFAULT_STATUS_LABELS,
    className,
    ...props
  },
  ref,
) {
  return (
    // Safari drops list semantics from an unstyled list unless the role is explicit.
    <ul
      {...props}
      ref={ref}
      role="list"
      aria-label={label}
      className={["week-streak", className].filter(Boolean).join(" ")}
      data-variant={variant}
      data-size={size}
    >
      {days.map((day) => {
        const current = day.current ? "date" : undefined;
        return (
          <li key={day.id} className="week-streak-day" data-status={day.status}>
            {onDaySelect ? (
              <button
                type="button"
                className="week-streak-target"
                aria-current={current}
                onClick={() => onDaySelect(day)}
              >
                <DayContent day={day} description={describeDay(day, statusLabels)} />
              </button>
            ) : (
              <span className="week-streak-target" aria-current={current}>
                <DayContent day={day} description={describeDay(day, statusLabels)} />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
});
