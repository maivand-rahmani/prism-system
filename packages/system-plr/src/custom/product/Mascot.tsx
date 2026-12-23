"use client";

import * as React from "react";
import { cn } from "@prism-system/ui-core";
import { MOODS, moodMarkup, type MascotMood } from "./mascot-art.js";
import { prefersReducedMotion } from "./shared.js";

export type { MascotMood } from "./mascot-art.js";

export interface MascotProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** What the character is doing. */
  mood?: MascotMood;
  /** Width and height, in pixels or as any CSS length. */
  size?: number | string;
  /** Times to play before resting. Greetings and cheers rest by themselves; the rest go on. */
  loops?: number;
  /** Starts the movement again when it changes, for example with each step of a tour. */
  playKey?: React.Key;
  /** The eyes follow the pointer. */
  follow?: boolean;
  /** A press makes the character jump for joy once. It is a small surprise, never a control. */
  playful?: boolean;
  /** Milliseconds before the character walks in, so a quick load never flashes it. */
  delay?: number;
  /** Accessible name. Leave it out when nearby words already say what is going on. */
  label?: string;
}

/**
 * The Plan Like Rahmani character. Keep one moving character on a screen, and
 * let it cheer, never scold. It stands still under reduced motion.
 */
export const Mascot = React.forwardRef<HTMLSpanElement, MascotProps>(function Mascot(
  {
    mood = "idle",
    size = 160,
    loops,
    playKey,
    follow = false,
    playful = false,
    delay,
    label,
    className,
    style,
    onClick,
    ...props
  },
  ref,
) {
  const id = `plr${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const host = React.useRef<HTMLSpanElement | null>(null);
  React.useImperativeHandle(ref, () => host.current as HTMLSpanElement);

  const [cheering, setCheering] = React.useState(false);
  const shown = cheering ? "happy" : mood;
  const plays = cheering ? 1 : (loops ?? MOODS[mood].loops ?? Infinity);
  const [resting, setResting] = React.useState(false);

  React.useEffect(() => {
    setResting(false);
    if (!Number.isFinite(plays)) return;
    const timer = window.setTimeout(
      () => (cheering ? setCheering(false) : setResting(true)),
      plays * MOODS[shown].d * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [cheering, plays, shown, playKey]);

  React.useEffect(() => {
    if (!follow || prefersReducedMotion()) return;
    let frame = 0;
    const look = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const element = host.current;
        if (!element) return;
        const box = element.getBoundingClientRect();
        const x = event.clientX - (box.left + box.width * 0.5);
        const y = event.clientY - (box.top + box.height * 0.45);
        const reach = Math.max(Math.hypot(x, y), 1);
        const pull = Math.min(reach / 160, 1);
        element.style.setProperty("--gaze-x", `${((x / reach) * 11 * pull - 5).toFixed(1)}px`);
        element.style.setProperty("--gaze-y", `${((y / reach) * 11 * pull - 4).toFixed(1)}px`);
      });
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", look);
    };
  }, [follow]);

  const markup = React.useMemo(() => ({ __html: moodMarkup(shown, id) }), [shown, id]);

  return (
    <span
      ref={host}
      {...props}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("maivand-plr-ui", "maivand-plr-mascot", className)}
      data-delayed={delay ? "" : undefined}
      data-playful={playful ? "" : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (playful && !prefersReducedMotion()) setCheering(true);
      }}
      role={label ? "img" : undefined}
      style={
        {
          inlineSize: size,
          blockSize: size,
          ...(delay ? { "--mascot-delay": `${delay}ms` } : null),
          ...style,
        } as React.CSSProperties
      }
    >
      <svg
        aria-hidden="true"
        className={`rm-${shown}`}
        dangerouslySetInnerHTML={markup}
        data-rest={resting ? "" : undefined}
        viewBox="0 0 360 360"
      />
    </span>
  );
});
