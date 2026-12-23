import * as React from "react";
import { cn } from "@prism-system/ui-core";
import { MARK, WORDMARK, WORDMARK_DOTS } from "./mascot-art.js";
import { accentVars, type Accent } from "./shared.js";

export interface BrandMarkProps extends Omit<React.SVGProps<SVGSVGElement>, "ref"> {
  /** Accessible name. Leave it out when the product name is written next to the mark. */
  title?: string;
  /** Rendered size in pixels. */
  size?: number;
}

/**
 * The mark: Rahmani, an R with a pencil for a leg, in the drawing made for small
 * sizes. From about 72 pixels up, use `Mascot` instead.
 */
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
      dangerouslySetInnerHTML={{ __html: MARK }}
      height={size}
      role={title ? "img" : undefined}
      viewBox="20 4 232 232"
      width={size}
      {...props}
    />
  );
});

export interface BrandLogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md" | "lg";
  /** Hides the wordmark visually on narrow screens; the name stays available to assistive tech. */
  compact?: boolean;
}

/** The mark with the drawn product name. `children` is the name read aloud. */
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
      <BrandMark size={size === "lg" ? 52 : size === "sm" ? 34 : 40} />
      <svg aria-hidden="true" className="maivand-plr-brand-word" viewBox="0 -80 977 86">
        <path d={WORDMARK} />
        {WORDMARK_DOTS.map(([x, y], index) => (
          <rect
            data-dot={index + 1}
            height="17"
            key={x}
            rx="4.5"
            transform={`rotate(${index ? 8 : -6} ${x} ${y - 13.5})`}
            width="17"
            x={x - 8.5}
            y={y - 22}
          />
        ))}
      </svg>
      <span className="maivand-plr-visually-hidden">{children}</span>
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
