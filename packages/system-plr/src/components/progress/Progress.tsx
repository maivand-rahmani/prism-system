import * as React from "react";
import { cn, type ProgressProps as CoreProgressProps } from "@prism-system/ui-core";

export type ProgressAccent =
  "forest" | "sky" | "clay" | "honey" | "plum" | "teal" | "rose" | "slate";
export type ProgressProps = CoreProgressProps & {
  /** Color family of the bar. Defaults to forest. */
  accent?: ProgressAccent;
};

/** A labeled measure of work done. Omit `value` while the amount is unknown. */
export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  { value, max = 100, accent, className, style, ...props },
  ref,
) {
  const isDeterminate = typeof value === "number" && Number.isFinite(value);
  const upperBound = Number.isFinite(max) && max > 0 ? max : 100;
  const clamped = isDeterminate ? Math.min(Math.max(value, 0), upperBound) : null;
  const percent = clamped === null ? null : (clamped / upperBound) * 100;
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={upperBound}
      aria-valuenow={clamped ?? undefined}
      data-state={isDeterminate ? "determinate" : "indeterminate"}
      className={cn(
        "maivand-plr-ui",
        "maivand-plr-progress",
        !isDeterminate && "maivand-plr-progress-indeterminate",
        className,
      )}
      style={
        accent
          ? ({
              "--maivand-plr-progress-color": `var(--maivand-plr-color-accent-${accent}-vivid)`,
              ...style,
            } as React.CSSProperties)
          : style
      }
      {...props}
    >
      <span
        className="maivand-plr-progress-indicator"
        style={percent === null ? undefined : { width: `${percent}%` }}
      />
    </div>
  );
});
Progress.displayName = "Progress";
