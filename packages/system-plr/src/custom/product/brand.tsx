import * as React from "react";
import { cn } from "@prism-system/ui-core";
import { accentVars, type Accent } from "./shared.js";

export interface BrandMarkProps extends Omit<React.SVGProps<SVGSVGElement>, "ref"> {
  /** Accessible name. Leave it out when the product name is written next to the mark. */
  title?: string;
  /** Rendered size in pixels. */
  size?: number;
}

/** The Bookmark: a ribbon with a finished tick. */
export const BrandMark = React.forwardRef<SVGSVGElement, BrandMarkProps>(function BrandMark(
  { title, size = 32, className, ...props },
  ref,
) {
  return (
    <svg
      ref={ref}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={cn("maivand-plr-ui", "maivand-plr-brand-mark", className)}
      height={size}
      role={title ? "img" : undefined}
      viewBox="0 0 48 48"
      width={size}
      {...props}
    >
      <rect className="maivand-plr-brand-mark-field" height="48" rx="13" width="48" />
      <path
        className="maivand-plr-brand-mark-ribbon"
        d="M15.5 8.5h17a2 2 0 0 1 2 2V38a1 1 0 0 1-1.6.8L24 32l-8.9 6.8a1 1 0 0 1-1.6-.8V10.5a2 2 0 0 1 2-2Z"
      />
      <path className="maivand-plr-brand-mark-tick" d="m18.3 19.8 4.3 4.3 7.8-8.3" />
    </svg>
  );
});

export interface BrandLogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md" | "lg";
  /** Hides the wordmark visually on narrow screens; the name stays available to assistive tech. */
  compact?: boolean;
}

/** The mark with the product name set in the display face. */
export const BrandLogo = React.forwardRef<HTMLSpanElement, BrandLogoProps>(function BrandLogo(
  { size = "md", compact = false, className, children = "Plan Like Rahmani", ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-brand-logo", className)}
      data-compact={compact ? "" : undefined}
      data-size={size}
    >
      <BrandMark size={size === "lg" ? 44 : size === "sm" ? 26 : 32} />
      <span className="maivand-plr-brand-word">{children}</span>
    </span>
  );
});

export interface AccentTileProps extends React.HTMLAttributes<HTMLSpanElement> {
  accent?: Accent;
  size?: "sm" | "md" | "lg";
  /** `soft` is a quiet tint, `solid` a filled tile. */
  tone?: "soft" | "solid";
}

/** A small colored tile that carries an activity's icon or initial. */
export const AccentTile = React.forwardRef<HTMLSpanElement, AccentTileProps>(function AccentTile(
  { accent = "forest", size = "md", tone = "soft", className, style, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-accent-tile", className)}
      data-size={size}
      data-tone={tone}
      style={{ ...accentVars(accent), ...style }}
    />
  );
});

export interface RibbonProps extends React.HTMLAttributes<HTMLSpanElement> {
  accent?: Accent;
  /** Lets the ribbon drop into place, for the moment something is finished. */
  drop?: boolean;
}

/** A bookmark ribbon that hangs from the top edge of its positioned parent. */
export const Ribbon = React.forwardRef<HTMLSpanElement, RibbonProps>(function Ribbon(
  { accent = "clay", drop = false, className, style, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-ribbon", className)}
      data-drop={drop ? "" : undefined}
      style={{ ...accentVars(accent), ...style }}
    />
  );
});
