import * as React from "react";
import { cn, type SpinnerProps as CoreSpinnerProps } from "@prism-system/ui-core";

export type SpinnerSize = "sm" | "md" | "lg";

export interface SpinnerProps extends CoreSpinnerProps {
  /** Size of the pending-work arc. Defaults to "md". */
  size?: SpinnerSize;
}

/**
 * Named status indicator for real, currently pending work. `role` and the
 * accessible name are implementation-owned, so callers cannot remove the
 * announcement; the visible arc stays purely decorative.
 */
export const Spinner = React.forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { className, label, size = "md", ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn("maivand-a-ui", "maivand-a-spinner", `maivand-a-spinner-${size}`, className)}
      {...props}
      role="status"
      aria-label={label}
    >
      <span aria-hidden="true" className="maivand-a-spinner-arc" />
    </span>
  );
});
Spinner.displayName = "Spinner";
