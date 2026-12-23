"use client";

import * as React from "react";
import { cn, Slot, Slottable } from "@prism-system/ui-core";

export type AppBarProps = React.HTMLAttributes<HTMLElement>;

/** A sticky top bar. It lifts off the page once the page scrolls under it. */
export const AppBar = React.forwardRef<HTMLElement, AppBarProps>(function AppBar(
  { className, ...props },
  ref,
) {
  const [lifted, setLifted] = React.useState(false);
  React.useEffect(() => {
    const update = () => setLifted(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-app-bar", className)}
      data-lifted={lifted ? "" : undefined}
    />
  );
});

export interface NavListProps extends React.HTMLAttributes<HTMLElement> {
  /** Names the navigation landmark. */
  "aria-label": string;
}

/** A horizontal row of `NavItem`s that scrolls sideways instead of wrapping. */
export const NavList = React.forwardRef<HTMLElement, NavListProps>(function NavList(
  { className, ...props },
  ref,
) {
  return (
    <nav ref={ref} {...props} className={cn("maivand-plr-ui", "maivand-plr-nav-list", className)} />
  );
});

export interface NavItemProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Marks the page the person is on; also sets `aria-current`. */
  active?: boolean;
  icon?: React.ReactNode;
  /** Renders the single child element, such as a router link, as the item. */
  asChild?: boolean;
}

export const NavItem = React.forwardRef<HTMLAnchorElement, NavItemProps>(function NavItem(
  { active = false, icon, asChild = false, className, children, ...props },
  ref,
) {
  const Root = asChild ? Slot : "a";
  return (
    <Root
      ref={ref}
      aria-current={active ? "page" : undefined}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-nav-item", className)}
      data-active={active ? "" : undefined}
    >
      {icon}
      <Slottable>{children}</Slottable>
    </Root>
  );
});

/** The phone's bottom bar. Leaves room for the home indicator. */
export const TabBar = React.forwardRef<HTMLElement, NavListProps>(function TabBar(
  { className, ...props },
  ref,
) {
  return (
    <nav ref={ref} {...props} className={cn("maivand-plr-ui", "maivand-plr-tab-bar", className)} />
  );
});

export interface TabBarItemProps extends React.HTMLAttributes<HTMLElement> {
  active?: boolean;
  icon?: React.ReactNode;
  /** `button` for an item that opens a sheet instead of a page. */
  as?: "a" | "button";
  asChild?: boolean;
  href?: string;
}

export const TabBarItem = React.forwardRef<HTMLElement, TabBarItemProps>(function TabBarItem(
  { active = false, icon, as = "a", asChild = false, className, children, ...props },
  ref,
) {
  const Root = (asChild ? Slot : as) as React.ElementType;
  return (
    <Root
      ref={ref}
      aria-current={active && as === "a" ? "page" : undefined}
      {...(as === "button" && !asChild ? { type: "button" } : {})}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-tab-bar-item", className)}
      data-active={active ? "" : undefined}
    >
      <span className="maivand-plr-tab-bar-icon">{icon}</span>
      <Slottable>{children}</Slottable>
    </Root>
  );
});

export interface TabBarActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  asChild?: boolean;
}

/** The raised round button in the middle of the bar, for the one thing people add most. */
export const TabBarAction = React.forwardRef<HTMLButtonElement, TabBarActionProps>(
  function TabBarAction({ className, asChild = false, ...props }, ref) {
    const Root = asChild ? Slot : "button";
    return (
      <Root
        ref={ref}
        {...(asChild ? {} : { type: "button" as const })}
        {...props}
        className={cn("maivand-plr-ui", "maivand-plr-tab-bar-action", className)}
      />
    );
  },
);

export interface StepsProps extends React.HTMLAttributes<HTMLOListElement> {
  steps: readonly { key: string; label: React.ReactNode }[];
  /** Index of the current step. */
  current: number;
  /** Lets people go back to finished steps. */
  onStepSelect?: (index: number) => void;
  "aria-label": string;
}

/** Shows where a person is in a short, ordered flow. */
export const Steps = React.forwardRef<HTMLOListElement, StepsProps>(function Steps(
  { steps, current, onStepSelect, className, ...props },
  ref,
) {
  return (
    <ol ref={ref} {...props} className={cn("maivand-plr-ui", "maivand-plr-steps", className)}>
      {steps.map((step, index) => {
        const state = index < current ? "done" : index === current ? "current" : "next";
        const content = (
          <>
            <span aria-hidden="true" className="maivand-plr-steps-dot">
              {state === "done" ? (
                <svg viewBox="0 0 16 16">
                  <path d="m3.5 8.5 3 3 6-6.5" />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <span className="maivand-plr-steps-label">{step.label}</span>
          </>
        );
        return (
          <li
            aria-current={state === "current" ? "step" : undefined}
            className="maivand-plr-steps-item"
            data-state={state}
            key={step.key}
          >
            {onStepSelect && state === "done" ? (
              <button
                className="maivand-plr-steps-button"
                onClick={() => onStepSelect(index)}
                type="button"
              >
                {content}
              </button>
            ) : (
              <span className="maivand-plr-steps-button">{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
});

export interface DayStripDay {
  /** Usually the ISO date. */
  key: string;
  /** Short weekday, such as "Tue". */
  weekday: React.ReactNode;
  /** Day of the month. */
  day: React.ReactNode;
  /** Full accessible name, such as "Tuesday, 22 December, reviewed". */
  label: string;
  /** Share of the day's plan that is done, from 0 to 1. Draws the ring. */
  progress?: number;
  today?: boolean;
  disabled?: boolean;
}

export interface DayStripProps extends Omit<React.HTMLAttributes<HTMLElement>, "onSelect"> {
  days: readonly DayStripDay[];
  selectedKey: string;
  onDaySelect?: (key: string) => void;
  /** Renders a day as a router link instead of a button. */
  renderDay?: (day: DayStripDay, props: DayStripItemProps) => React.ReactElement;
  "aria-label": string;
}

export interface DayStripItemProps {
  key: string;
  className: string;
  "aria-label": string;
  "aria-current": "date" | undefined;
  "data-selected": "" | undefined;
  "data-today": "" | undefined;
  children: React.ReactNode;
}

const RING = 2 * Math.PI * 20;

/** A row of days, each with a ring for how much of it is done. */
export const DayStrip = React.forwardRef<HTMLElement, DayStripProps>(function DayStrip(
  { days, selectedKey, onDaySelect, renderDay, className, ...props },
  ref,
) {
  return (
    <nav ref={ref} {...props} className={cn("maivand-plr-ui", "maivand-plr-day-strip", className)}>
      {days.map((day) => {
        const selected = day.key === selectedKey;
        const { key, ...itemProps }: DayStripItemProps = {
          key: day.key,
          className: "maivand-plr-day-strip-day",
          "aria-label": day.label,
          "aria-current": selected ? "date" : undefined,
          "data-selected": selected ? "" : undefined,
          "data-today": day.today ? "" : undefined,
          children: (
            <>
              <span className="maivand-plr-day-strip-weekday">{day.weekday}</span>
              <span className="maivand-plr-day-strip-number">
                {day.progress ? (
                  <svg aria-hidden="true" viewBox="0 0 44 44">
                    <circle
                      cx="22"
                      cy="22"
                      r="20"
                      strokeDasharray={`${Math.min(day.progress, 1) * RING} ${RING}`}
                    />
                  </svg>
                ) : null}
                {day.day}
              </span>
            </>
          ),
        };
        if (renderDay) {
          return <React.Fragment key={key}>{renderDay(day, { key, ...itemProps })}</React.Fragment>;
        }
        return (
          <button
            {...itemProps}
            disabled={day.disabled}
            key={key}
            onClick={() => onDaySelect?.(day.key)}
            type="button"
          />
        );
      })}
    </nav>
  );
});
