"use client";

import * as React from "react";
import { cn, PopoverPrimitive } from "@prism-system/ui-core";
import type { Accent } from "./shared.js";

/** A calendar date with no time or zone, as `YYYY-MM-DD`. */
export type IsoDate = string;

const toUtc = (iso: IsoDate) => {
  const [year = 1970, month = 1, day = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};
const toIso = (date: Date): IsoDate => date.toISOString().slice(0, 10);
const addDays = (iso: IsoDate, amount: number) => {
  const date = toUtc(iso);
  date.setUTCDate(date.getUTCDate() + amount);
  return toIso(date);
};
const addMonths = (iso: IsoDate, amount: number) => {
  const date = toUtc(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + amount);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return toIso(date);
};

export interface CalendarMark {
  accent: Accent;
  /** Added to the day's accessible name. */
  label?: string;
}

export interface CalendarProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onChange" | "defaultValue"
> {
  value: IsoDate | null;
  onValueChange: (value: IsoDate) => void;
  /** The current date, decided by the product so it matches the account's time zone. */
  today?: IsoDate;
  min?: IsoDate;
  max?: IsoDate;
  /** BCP 47 tag for month, weekday, and day names. Dates stay Gregorian. */
  locale: string;
  /** 1 is Monday, 7 is Sunday. */
  weekStartsOn?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  marks?: Readonly<Record<IsoDate, CalendarMark>>;
  labels: { previousMonth: string; nextMonth: string };
}

/** A month grid. Arrow keys move by day and week, Page Up and Page Down by month. */
export const Calendar = React.forwardRef<HTMLDivElement, CalendarProps>(function Calendar(
  {
    value,
    onValueChange,
    today,
    min,
    max,
    locale,
    weekStartsOn = 1,
    marks,
    labels,
    className,
    ...props
  },
  ref,
) {
  const [focused, setFocused] = React.useState<IsoDate>(value ?? today ?? "2026-01-01");
  const gridRef = React.useRef<HTMLTableElement>(null);
  const moveFocus = React.useRef(false);
  const titleId = React.useId();

  React.useEffect(() => {
    if (value) setFocused(value);
  }, [value]);

  React.useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${focused}"]`)?.focus();
  }, [focused]);

  const formats = React.useMemo(() => {
    const make = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC", ...options });
    return {
      title: make({ month: "long", year: "numeric" }),
      weekday: make({ weekday: "narrow" }),
      weekdayLong: make({ weekday: "long" }),
      day: make({ day: "numeric" }),
      full: make({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    };
  }, [locale]);

  const first = `${focused.slice(0, 7)}-01`;
  const isoWeekday = toUtc(first).getUTCDay() || 7;
  const start = addDays(first, -((isoWeekday - weekStartsOn + 7) % 7));
  const weeks = Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  ).filter((week) => week.some((day) => day.startsWith(focused.slice(0, 7))));

  const outside = (day: IsoDate) => (min ? day < min : false) || (max ? day > max : false);
  const go = (next: IsoDate, focus = true) => {
    moveFocus.current = focus;
    setFocused(min && next < min ? min : max && next > max ? max : next);
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLTableElement>) => {
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const weekday = ((toUtc(focused).getUTCDay() || 7) - weekStartsOn + 7) % 7;
    const target: Partial<Record<string, IsoDate>> = {
      ArrowLeft: addDays(focused, -forward),
      ArrowRight: addDays(focused, forward),
      ArrowUp: addDays(focused, -7),
      ArrowDown: addDays(focused, 7),
      Home: addDays(focused, -weekday),
      End: addDays(focused, 6 - weekday),
      PageUp: addMonths(focused, event.shiftKey ? -12 : -1),
      PageDown: addMonths(focused, event.shiftKey ? 12 : 1),
    };
    const next = target[event.key];
    if (!next) return;
    event.preventDefault();
    go(next);
  };

  const step = (amount: number, label: string) => (
    <button
      aria-label={label}
      className="maivand-plr-calendar-step"
      data-step={amount < 0 ? "previous" : "next"}
      disabled={
        amount < 0 ? Boolean(min && first <= min) : Boolean(max && addMonths(first, 1) > max)
      }
      onClick={() => go(addMonths(focused, amount), false)}
      type="button"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16">
        <path d={amount < 0 ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5"} />
      </svg>
    </button>
  );

  return (
    <div ref={ref} {...props} className={cn("maivand-plr-ui", "maivand-plr-calendar", className)}>
      <div className="maivand-plr-calendar-header">
        {step(-1, labels.previousMonth)}
        <span aria-live="polite" className="maivand-plr-calendar-title" id={titleId}>
          {formats.title.format(toUtc(first))}
        </span>
        {step(1, labels.nextMonth)}
      </div>
      <table aria-labelledby={titleId} onKeyDown={handleKeyDown} ref={gridRef} role="grid">
        <thead>
          <tr>
            {weeks[0]?.map((day) => (
              <th abbr={formats.weekdayLong.format(toUtc(day))} key={day} scope="col">
                {formats.weekday.format(toUtc(day))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const mark = marks?.[day];
                const name = formats.full.format(toUtc(day));
                return (
                  <td aria-selected={day === value} key={day} role="gridcell">
                    <button
                      aria-current={day === today ? "date" : undefined}
                      aria-label={mark?.label ? `${name}, ${mark.label}` : name}
                      className="maivand-plr-calendar-day"
                      data-date={day}
                      data-other={day.startsWith(focused.slice(0, 7)) ? undefined : ""}
                      data-selected={day === value ? "" : undefined}
                      disabled={outside(day)}
                      onClick={() => onValueChange(day)}
                      onFocus={() => {
                        if (day !== focused && day.startsWith(focused.slice(0, 7))) {
                          setFocused(day);
                        }
                      }}
                      tabIndex={day === focused ? 0 : -1}
                      type="button"
                    >
                      {formats.day.format(toUtc(day))}
                      {mark ? (
                        <i
                          aria-hidden="true"
                          style={{
                            background: `var(--maivand-plr-color-accent-${mark.accent}-vivid)`,
                          }}
                        />
                      ) : null}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});

export interface CalendarPopoverProps extends Omit<CalendarProps, "children"> {
  /** The control that opens the calendar, usually a button showing the date. */
  children: React.ReactElement;
  /** Extra content under the grid, such as a "Today" button. */
  footer?: React.ReactNode;
  /** Names the popover. */
  label: string;
}

/** A calendar that opens from a button and closes once a day is chosen. */
export function CalendarPopover({
  children,
  footer,
  label,
  onValueChange,
  ...calendar
}: CalendarPopoverProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <PopoverPrimitive.Root onOpenChange={setOpen} open={open}>
      <PopoverPrimitive.Trigger asChild>{children}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          aria-label={label}
          className="maivand-plr-ui maivand-plr-calendar-popover"
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            // Start on the chosen day rather than on the month arrows.
            const day = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
              '.maivand-plr-calendar-day[tabindex="0"]',
            );
            if (!day) return;
            event.preventDefault();
            day.focus();
          }}
          sideOffset={8}
        >
          <Calendar
            {...calendar}
            onValueChange={(next) => {
              setOpen(false);
              onValueChange(next);
            }}
          />
          {footer ? <div className="maivand-plr-calendar-footer">{footer}</div> : null}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
