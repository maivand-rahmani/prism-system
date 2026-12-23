import * as React from "react";
import { cn, type TextProps as CoreTextProps } from "@prism-system/ui-core";

export type TextVariant = "body" | "handwriting";
export type TextTone = "default" | "secondary" | "muted" | "success" | "warning" | "danger";
export type TextSize = "xs" | "sm" | "md" | "lg" | "xl";
export type TextWeight = "regular" | "medium" | "semibold" | "bold";
export interface TextProps extends CoreTextProps {
  /**
   * Typographic treatment.
   *
   * `body` (default) is the interface reading style. `handwriting` uses the
   * bundled handwritten families for diary entries and reflective notes; they
   * cover Cyrillic, Latin, Arabic script, and digits.
   */
  variant?: TextVariant;
  /** Ink color. Status tones never replace a written message. */
  tone?: TextTone;
  size?: TextSize;
  weight?: TextWeight;
  /** Fixed-width figures, for times, counters, and columns of numbers. */
  numeric?: boolean;
}

export const Text = React.forwardRef<HTMLElement, TextProps>(function Text(
  { as: Tag = "p", className, variant = "body", tone, size, weight, numeric, ...props },
  ref,
) {
  return (
    <Tag
      ref={ref as never}
      data-tone={tone}
      data-size={size}
      data-weight={weight}
      data-numeric={numeric ? "" : undefined}
      className={cn(
        "maivand-plr-ui",
        "maivand-plr-text",
        variant === "handwriting" && "maivand-plr-text-handwriting",
        className,
      )}
      {...props}
    />
  );
});
Text.displayName = "Text";
