"use client";

import * as React from "react";
import { cn } from "@prism-system/ui-core";
import { prefersReducedMotion } from "./shared.js";
import {
  estimateSkyHours,
  getMoonPhase,
  getSkyPosition,
  minutesInTimeZone,
  moonPath,
  type SkyPosition,
} from "./sky.js";

export interface UseSkyOptions {
  /** IANA zone whose clock drives the sky. Defaults to the device clock. */
  timeZone?: string;
  /** Freezes the sky at this many minutes after midnight, for previews and tests. */
  minutes?: number;
  /** Minutes after midnight. Defaults to a seasonal estimate. */
  sunrise?: number;
  sunset?: number;
}

export interface SkyState extends SkyPosition {
  /** False during server rendering and the first client render, when the clock is unknown. */
  ready: boolean;
  moonPhase: number;
}

const DAYTIME_FALLBACK: SkyState = {
  phase: "day",
  body: "sun",
  progress: 0.4,
  altitude: 0.95,
  moonPhase: 0.5,
  ready: false,
};

/** Follows the clock and reports where the sun or moon stands. Updates once a minute. */
export function useSky({ timeZone, minutes, sunrise, sunset }: UseSkyOptions = {}): SkyState {
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setNow(new Date());
    if (minutes !== undefined) return;
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    // Phones pause timers in the background, so catch up when the page returns.
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [minutes]);

  return React.useMemo(() => {
    if (!now) return DAYTIME_FALLBACK;
    const hours = estimateSkyHours(now);
    return {
      ...getSkyPosition(minutes ?? minutesInTimeZone(now, timeZone), {
        sunrise: sunrise ?? hours.sunrise,
        sunset: sunset ?? hours.sunset,
      }),
      moonPhase: getMoonPhase(now),
      ready: true,
    };
  }, [now, minutes, timeZone, sunrise, sunset]);
}

export interface SkySceneProps extends React.HTMLAttributes<HTMLDivElement>, UseSkyOptions {
  /** `hero` fills a page header, `card` a panel, `band` a thin strip. */
  size?: "hero" | "card" | "band";
  /** Moves the layers against each other as the pointer moves. */
  parallax?: boolean;
  /** Someone who stands on the hills, usually a `Mascot`. It is decoration, like the scene. */
  foreground?: React.ReactNode;
}

const STARS = Array.from({ length: 48 }, (_, index) => ({
  x: (index * 61.8) % 100,
  y: (index * 37.7) % 68,
  r: index % 7 === 0 ? 1.7 : index % 3 === 0 ? 1.2 : 0.8,
  delay: (index % 9) * 0.5,
}));

/**
 * A layered landscape whose sun and moon stand where the clock says they are.
 * The picture is decorative; anything a person must read goes in `children`,
 * which sit above it in an ink that suits the current sky.
 */
export const SkyScene = React.forwardRef<HTMLDivElement, SkySceneProps>(function SkyScene(
  {
    timeZone,
    minutes,
    sunrise,
    sunset,
    size = "card",
    parallax = true,
    foreground,
    className,
    style,
    children,
    onPointerMove,
    onPointerLeave,
    ...props
  },
  ref,
) {
  const sky = useSky({ timeZone, minutes, sunrise, sunset });
  const frame = React.useRef(0);
  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const shift = (element: HTMLElement, x: number, y: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      element.style.setProperty("--sky-dx", x.toFixed(3));
      element.style.setProperty("--sky-dy", y.toFixed(3));
    });
  };

  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-sky", className)}
      data-body={sky.body}
      data-phase={sky.phase}
      data-ready={sky.ready ? "" : undefined}
      data-size={size}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!parallax || event.pointerType !== "mouse" || prefersReducedMotion()) return;
        const box = event.currentTarget.getBoundingClientRect();
        shift(
          event.currentTarget,
          ((event.clientX - box.left) / box.width) * 2 - 1,
          ((event.clientY - box.top) / box.height) * 2 - 1,
        );
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (parallax) shift(event.currentTarget, 0, 0);
      }}
      style={
        {
          "--sky-x": `${(sky.progress * 100).toFixed(2)}%`,
          "--sky-alt": sky.altitude.toFixed(4),
          ...style,
        } as React.CSSProperties
      }
    >
      <div aria-hidden="true" className="maivand-plr-sky-scene">
        <svg className="maivand-plr-sky-stars" height="100%" width="100%">
          {STARS.map((star, index) => (
            <circle
              cx={`${star.x}%`}
              cy={`${star.y}%`}
              key={index}
              r={star.r}
              style={{ animationDelay: `${star.delay}s` }}
            />
          ))}
        </svg>
        <div className="maivand-plr-sky-path">
          <svg className="maivand-plr-sky-arc" preserveAspectRatio="none" viewBox="0 0 100 100">
            <path d="M0 100C42.4 -33.3 57.6 -33.3 100 100" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="maivand-plr-sky-body">
            <svg className="maivand-plr-sky-sun" viewBox="-60 -60 120 120">
              <circle className="maivand-plr-sky-halo" r="58" />
              <circle className="maivand-plr-sky-halo" r="42" />
              <circle className="maivand-plr-sky-disc" r="27" />
            </svg>
            <svg className="maivand-plr-sky-moon" viewBox="-60 -60 120 120">
              <circle className="maivand-plr-sky-halo" r="50" />
              <circle className="maivand-plr-sky-moon-dark" r="25" />
              <path
                className="maivand-plr-sky-disc"
                d={moonPath(sky.moonPhase, 25)}
                transform="rotate(-18)"
              />
            </svg>
          </span>
        </div>
        <svg className="maivand-plr-sky-cloud" data-cloud="1" viewBox="0 0 160 50">
          <path d="M22 46a16 16 0 0 1 3-31 26 26 0 0 1 48-4 20 20 0 0 1 32 8 14 14 0 0 1 33 27Z" />
        </svg>
        <svg className="maivand-plr-sky-cloud" data-cloud="2" viewBox="0 0 160 50">
          <path d="M14 46a12 12 0 0 1 8-23 22 22 0 0 1 40-8 26 26 0 0 1 46 8 13 13 0 0 1 36 23Z" />
        </svg>
        <svg
          className="maivand-plr-sky-hills"
          data-depth="far"
          preserveAspectRatio="none"
          viewBox="0 0 1000 200"
        >
          <path d="M-40 122C80 52 190 62 300 104S470 32 600 62s190 52 260 16 130-22 180 8v130H-40Z" />
        </svg>
        <svg
          className="maivand-plr-sky-hills"
          data-depth="middle"
          preserveAspectRatio="none"
          viewBox="0 0 1000 200"
        >
          <path d="M-40 96c120-60 260-24 380 20s220 32 340-16 240-56 360 2v120H-40Z" />
        </svg>
        <svg
          className="maivand-plr-sky-hills"
          data-depth="near"
          preserveAspectRatio="none"
          viewBox="0 0 1000 200"
        >
          <path d="M-40 128c160-52 330-20 500 14s360-6 580-48v120H-40Z" />
        </svg>
        <svg className="maivand-plr-sky-trees" data-side="start" viewBox="0 0 120 110">
          <path d="M30 104c-15-8-20-34 0-76 20 42 15 68 0 76Zm36 2C56 100 52 82 66 54c14 28 10 46 0 52Zm30 1c-7-4-10-17 0-37 10 20 7 33 0 37Z" />
          <path d="M28.5 60h3v50h-3ZM64.7 76h2.6v34h-2.6ZM95 88h2v22h-2Z" />
        </svg>
        <svg className="maivand-plr-sky-trees" data-side="end" viewBox="0 0 120 110">
          <path d="M30 104c-15-8-20-34 0-76 20 42 15 68 0 76Zm36 2C56 100 52 82 66 54c14 28 10 46 0 52Z" />
          <path d="M28.5 60h3v50h-3ZM64.7 76h2.6v34h-2.6Z" />
        </svg>
        {foreground ? <div className="maivand-plr-sky-foreground">{foreground}</div> : null}
      </div>
      {children ? <div className="maivand-plr-sky-content">{children}</div> : null}
    </div>
  );
});
