"use client";

import * as React from "react";
import {
  cn,
  DialogPrimitive,
  Slot,
  Slottable,
  useIsomorphicLayoutEffect,
} from "@prism-system/ui-core";
import { accentVars, prefersReducedMotion, type Accent } from "./shared.js";

export interface SheetProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

/** A panel that slides up on phones and in from the end edge on wider screens. */
function SheetRoot(props: SheetProps) {
  return <DialogPrimitive.Root {...props} />;
}

export interface SheetContentProps extends Omit<
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>,
  "title"
> {
  title: React.ReactNode;
  description?: React.ReactNode;
  closeLabel: string;
  /** `auto` follows the screen; `bottom` always slides up. */
  side?: "auto" | "bottom";
  footer?: React.ReactNode;
}

const DISMISS_DISTANCE = 110;

const SheetContent = React.forwardRef<HTMLDivElement, SheetContentProps>(function SheetContent(
  { title, description, closeLabel, side = "auto", footer, className, children, ...props },
  ref,
) {
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const drag = React.useRef<number | null>(null);

  const panelOf = (element: HTMLElement) =>
    element.closest<HTMLElement>(".maivand-plr-sheet") ?? element;

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="maivand-plr-ui maivand-plr-sheet-overlay" />
      <DialogPrimitive.Content
        ref={ref}
        {...(description ? {} : { "aria-describedby": undefined })}
        {...props}
        className={cn("maivand-plr-ui", "maivand-plr-sheet", className)}
        data-side={side}
      >
        <div
          aria-hidden="true"
          className="maivand-plr-sheet-handle"
          onPointerDown={(event) => {
            drag.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (drag.current === null) return;
            const distance = Math.max(event.clientY - drag.current, 0);
            panelOf(event.currentTarget).style.translate = `0 ${distance}px`;
          }}
          onPointerUp={(event) => {
            if (drag.current === null) return;
            const distance = event.clientY - drag.current;
            drag.current = null;
            if (distance > DISMISS_DISTANCE) closeRef.current?.click();
            else panelOf(event.currentTarget).style.translate = "";
          }}
          onPointerCancel={(event) => {
            drag.current = null;
            panelOf(event.currentTarget).style.translate = "";
          }}
        />
        <div className="maivand-plr-sheet-header">
          <div>
            <DialogPrimitive.Title className="maivand-plr-sheet-title">
              {title}
            </DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="maivand-plr-sheet-description">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="maivand-plr-sheet-close"
            ref={closeRef}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </DialogPrimitive.Close>
        </div>
        <div className="maivand-plr-sheet-body">{children}</div>
        {footer ? <div className="maivand-plr-sheet-footer">{footer}</div> : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});

const SheetTrigger = DialogPrimitive.Trigger;
const SheetClose = DialogPrimitive.Close;

export const Sheet = Object.assign(SheetRoot, {
  Trigger: SheetTrigger,
  Content: SheetContent,
  Close: SheetClose,
});
export { SheetTrigger, SheetContent, SheetClose };

export interface ListRowProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Icon tile, checkbox, or avatar at the start. */
  leading?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Value or controls at the end. */
  trailing?: React.ReactNode;
  as?: "div" | "li";
  /** Crosses the title out, for finished work. */
  done?: boolean;
}

/** One line of a day: what it is, a detail, and its time or actions. */
export const ListRow = React.forwardRef<HTMLElement, ListRowProps>(function ListRow(
  { leading, title, description, trailing, as = "div", done, className, children, ...props },
  ref,
) {
  const Root = as as React.ElementType;
  return (
    <Root
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-list-row", className)}
      data-done={done ? "" : undefined}
    >
      {leading ? <span className="maivand-plr-list-row-leading">{leading}</span> : null}
      <span className="maivand-plr-list-row-copy">
        <span className="maivand-plr-list-row-title">{title}</span>
        {description ? (
          <span className="maivand-plr-list-row-description">{description}</span>
        ) : null}
        {children}
      </span>
      {trailing ? <span className="maivand-plr-list-row-trailing">{trailing}</span> : null}
    </Root>
  );
});

export interface PaperProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `spread` is an open book with a fold in the middle on wide screens. */
  variant?: "page" | "spread" | "note";
  asChild?: boolean;
}

/** A white page with real edges: a sheet, an open book, or a small note. */
export const Paper = React.forwardRef<HTMLDivElement, PaperProps>(function Paper(
  { variant = "page", asChild = false, className, ...props },
  ref,
) {
  const Root = asChild ? Slot : "div";
  return (
    <Root
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-paper", className)}
      data-variant={variant}
    />
  );
});

export interface PaperBleedProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `top` also removes the page's padding above, for the first thing on a page. */
  edge?: "sides" | "top";
}

/** Runs its content, such as a sky, to the edges of the page it sits on. */
export const PaperBleed = React.forwardRef<HTMLDivElement, PaperBleedProps>(function PaperBleed(
  { edge = "sides", className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-paper-bleed", className)}
      data-edge={edge}
    />
  );
});

export interface SaveBarProps extends React.HTMLAttributes<HTMLDivElement> {
  open: boolean;
  /** What is waiting, such as "Unsaved changes". Announced politely. */
  message: React.ReactNode;
}

/** A floating bar that appears while changes wait to be saved. */
export const SaveBar = React.forwardRef<HTMLDivElement, SaveBarProps>(function SaveBar(
  { open, message, className, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-save-bar", className)}
      data-open={open ? "" : undefined}
    >
      <span className="maivand-plr-save-bar-message" role="status">
        {open ? message : null}
      </span>
      {open ? <span className="maivand-plr-save-bar-actions">{children}</span> : null}
    </div>
  );
});

export interface TiltProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Largest lean in degrees. */
  strength?: number;
  asChild?: boolean;
}

/** Leans toward the pointer in 3D. Touch and reduced motion keep it still. */
export const Tilt = React.forwardRef<HTMLDivElement, TiltProps>(function Tilt(
  { strength = 7, asChild = false, className, onPointerMove, onPointerLeave, children, ...props },
  ref,
) {
  const Root = asChild ? Slot : "div";
  return (
    <Root
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-tilt", className)}
      onPointerMove={(event: React.PointerEvent<HTMLDivElement>) => {
        onPointerMove?.(event);
        if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
        const element = event.currentTarget;
        const box = element.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        element.style.setProperty("--tilt-x", `${(-y * strength * 2).toFixed(2)}deg`);
        element.style.setProperty("--tilt-y", `${(x * strength * 2).toFixed(2)}deg`);
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(event);
        event.currentTarget.style.removeProperty("--tilt-x");
        event.currentTarget.style.removeProperty("--tilt-y");
      }}
    >
      {asChild ? <Slottable>{children}</Slottable> : children}
    </Root>
  );
});

export interface BookCoverProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  author?: string;
  accent?: Accent;
  /** Share read, from 0 to 1. Places the bookmark ribbon. */
  progress?: number;
  /** Any CSS length. */
  width?: string;
}

/** A standing 3D book with a spine, page block, and a ribbon at the reader's place. */
export const BookCover = React.forwardRef<HTMLDivElement, BookCoverProps>(function BookCover(
  { title, author, accent = "forest", progress, width = "8rem", className, style, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-book", className)}
      style={{ ...accentVars(accent), "--book-width": width, ...style } as React.CSSProperties}
    >
      <div className="maivand-plr-book-body">
        <span aria-hidden="true" className="maivand-plr-book-back" />
        <span aria-hidden="true" className="maivand-plr-book-pages" />
        {progress !== undefined && progress > 0 ? (
          <span
            aria-hidden="true"
            className="maivand-plr-book-ribbon"
            style={{ "--read": Math.min(progress, 1) } as React.CSSProperties}
          />
        ) : null}
        <span className="maivand-plr-book-front">
          <span className="maivand-plr-book-title">{title}</span>
          {author ? <span className="maivand-plr-book-author">{author}</span> : null}
        </span>
      </div>
    </div>
  );
});

export interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `rise` for page content, `unfold` for a panel that opens toward the reader. */
  effect?: "rise" | "unfold" | "fade";
  /** Brings the direct children in one after another. */
  stagger?: boolean;
}

/** Eases content in when it first appears. Content is in the page from the start. */
export const Reveal = React.forwardRef<HTMLDivElement, RevealProps>(function Reveal(
  { effect = "rise", stagger = false, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-reveal", className)}
      data-effect={effect}
      data-stagger={stagger ? "" : undefined}
    />
  );
});

export interface AnimatedNumberProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number;
  /** Formats every step, so units and digits stay right for the locale. */
  format?: (value: number) => string;
}

/** Counts from the previous number to the new one. Assistive tech reads only the result. */
export const AnimatedNumber = React.forwardRef<HTMLSpanElement, AnimatedNumberProps>(
  function AnimatedNumber({ value, format = String, className, ...props }, ref) {
    const outputRef = React.useRef<HTMLSpanElement>(null);
    const shown = React.useRef(value);
    const formatRef = React.useRef(format);
    formatRef.current = format;

    useIsomorphicLayoutEffect(() => {
      const output = outputRef.current;
      const from = shown.current;
      if (!output || from === value) return;
      if (prefersReducedMotion()) {
        shown.current = value;
        return;
      }
      const start = performance.now();
      const whole = Number.isInteger(from) && Number.isInteger(value);
      let frame = 0;
      const step = (now: number) => {
        const t = Math.min((now - start) / 600, 1);
        const next = from + (value - from) * (1 - (1 - t) ** 3);
        shown.current = t === 1 ? value : whole ? Math.round(next) : next;
        output.textContent = formatRef.current(shown.current);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      step(start);
      return () => {
        cancelAnimationFrame(frame);
        output.textContent = formatRef.current(value);
        shown.current = value;
      };
    }, [value]);

    return (
      <span
        ref={ref}
        {...props}
        className={cn("maivand-plr-ui", "maivand-plr-animated-number", className)}
      >
        <span className="maivand-plr-visually-hidden">{format(value)}</span>
        <span aria-hidden="true" ref={outputRef}>
          {format(value)}
        </span>
      </span>
    );
  },
);

export interface CelebrationProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Change this to throw another handful. Nothing is thrown while it is falsy. */
  burst: string | number | null | false;
}

const PIECES = Array.from({ length: 36 }, (_, index) => {
  const angle = ((index * 137.5) % 360) * (Math.PI / 180);
  const reach = 90 + ((index * 53) % 130);
  return {
    "--x": `${Math.round(Math.cos(angle) * reach * 1.5)}px`,
    "--y": `${Math.round(Math.sin(angle) * reach - 70)}px`,
    "--spin": `${(index % 2 ? 1 : -1) * (360 + ((index * 71) % 540))}deg`,
    "--ink": `var(--maivand-plr-color-accent-${
      (["honey", "clay", "forest", "sky", "plum"] as const)[index % 5]
    }-vivid)`,
    animationDelay: `${(index % 6) * 22}ms`,
  } as React.CSSProperties;
});

/** A short burst of paper slips from the middle of its positioned parent. Purely decorative. */
export const Celebration = React.forwardRef<HTMLDivElement, CelebrationProps>(function Celebration(
  { burst, className, ...props },
  ref,
) {
  if (burst === null || burst === false || burst === 0 || burst === "") return null;
  return (
    <div
      ref={ref}
      {...props}
      aria-hidden="true"
      className={cn("maivand-plr-ui", "maivand-plr-celebration", className)}
      key={burst}
    >
      {PIECES.map((style, index) => (
        <i key={index} style={style} />
      ))}
    </div>
  );
});
