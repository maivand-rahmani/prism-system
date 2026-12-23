/** The parts of the day the sky is painted for. */
export type SkyPhase = "night" | "dawn" | "day" | "golden" | "dusk";

export interface SkyPosition {
  phase: SkyPhase;
  /** Which light is up. */
  body: "sun" | "moon";
  /** How far it has crossed the sky, from 0 at rise to 1 at set. */
  progress: number;
  /** Height above the horizon, from 0 to 1. Slightly negative while rising or setting. */
  altitude: number;
}

export interface SkyHours {
  /** Minutes after local midnight. */
  sunrise: number;
  /** Minutes after local midnight. */
  sunset: number;
}

const DAY_MINUTES = 24 * 60;
const SYNODIC_MONTH = 29.530588853;
/** A known new moon: 2000-01-06 18:14 UTC. */
const NEW_MOON_EPOCH = Date.UTC(2000, 0, 6, 18, 14);

/**
 * A seasonal estimate for mid-northern latitudes: about 9 hours of light in
 * late December and 15 in late June. Pass real hours when the product knows
 * where the person is.
 */
export function estimateSkyHours(date: Date): SkyHours {
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = (date.getTime() - yearStart) / 86_400_000;
  const daylight = 12 * 60 - 180 * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365.25);
  const noon = 12 * 60 + 20;
  return { sunrise: Math.round(noon - daylight / 2), sunset: Math.round(noon + daylight / 2) };
}

/** Minutes after midnight on the wall clock of `timeZone`, or of the device. */
export function minutesInTimeZone(date: Date, timeZone?: string): number {
  if (!timeZone) return date.getHours() * 60 + date.getMinutes();
  try {
    const parts = new Intl.DateTimeFormat("en-US-u-nu-latn", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone,
    }).formatToParts(date);
    const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
    return read("hour") * 60 + read("minute");
  } catch {
    // An unknown zone falls back to the device clock rather than breaking the page.
    return date.getHours() * 60 + date.getMinutes();
  }
}

export function getSkyPosition(minutes: number, { sunrise, sunset }: SkyHours): SkyPosition {
  const now = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const phase: SkyPhase =
    now < sunrise - 45 || now >= sunset + 55
      ? "night"
      : now < sunrise + 50
        ? "dawn"
        : now < sunset - 70
          ? "day"
          : now < sunset + 8
            ? "golden"
            : "dusk";
  // The sun is drawn while it is up, plus the few minutes it touches the horizon.
  const isSun = now >= sunrise - 12 && now < sunset + 8;
  const nightLength = DAY_MINUTES - (sunset - sunrise);
  const progress = isSun
    ? (now - sunrise) / (sunset - sunrise)
    : ((now - sunset + DAY_MINUTES) % DAY_MINUTES) / nightLength;
  return {
    phase,
    body: isSun ? "sun" : "moon",
    progress,
    altitude: Math.sin(Math.PI * progress),
  };
}

/** Age of the moon as a fraction of its cycle: 0 is new, 0.5 is full. */
export function getMoonPhase(date: Date): number {
  const days = (date.getTime() - NEW_MOON_EPOCH) / 86_400_000;
  return (((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH) / SYNODIC_MONTH;
}

/** SVG path of the lit part of a moon with radius `r`, centered on the origin. */
export function moonPath(phase: number, r: number): string {
  // A sliver always stays visible: an invisible new moon would read as a missing one.
  const lit = Math.min(Math.max(phase, 0.08), 0.92);
  const waxing = lit < 0.5;
  const curve = Math.cos(2 * Math.PI * lit);
  const outer = waxing ? 1 : 0;
  const inner = curve > 0 === waxing ? 0 : 1;
  return `M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${(Math.abs(curve) * r).toFixed(2)} ${r} 0 0 ${inner} 0 ${-r}Z`;
}
