/**
 * Color math the editor needs on top of the shared engine: reading a color as
 * lightness, chroma, and hue, and finding the nearest lightness that is legible.
 */
import {
  CONTRAST_PAIRS,
  contrastRatio,
  parseColor,
  type Rgba,
} from "@prism-system/contract/tokens";

/** Lightness `0..1`, chroma `0..0.4`, hue in degrees, alpha `0..1`. */
export type Oklch = { l: number; c: number; h: number; a: number };

const toLinear = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

export function toOklch(color: Rgba): Oklch {
  const [r, g, b] = [toLinear(color.r), toLinear(color.g), toLinear(color.b)];
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const A = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const B = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  const chroma = Math.hypot(A, B);
  return {
    l,
    c: chroma < 0.0005 ? 0 : chroma,
    h: chroma < 0.0005 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
    a: color.a,
  };
}

/** The engine does the conversion back, so both directions agree with the generator. */
export function fromOklch({ l, c, h, a }: Oklch): Rgba {
  const literal = `oklch(${l.toFixed(5)} ${c.toFixed(5)} ${h.toFixed(3)} / ${a.toFixed(4)})`;
  return parseColor(literal) ?? { r: 0, g: 0, b: 0, a: 1 };
}

const hex = (channel: number) => channel.toString(16).padStart(2, "0");

/** The literal Studio writes: hex when opaque, modern `rgb()` with a percentage otherwise. */
export function formatColor(color: Rgba): string {
  if (color.a >= 1) return `#${hex(color.r)}${hex(color.g)}${hex(color.b)}`;
  return `rgb(${color.r} ${color.g} ${color.b} / ${Number((color.a * 100).toFixed(1))}%)`;
}

/** Contrast expectations in which a color such as `text.muted` takes part. */
export function pairsOf(name: string) {
  return CONTRAST_PAIRS.filter(
    ([foreground, background]) => foreground === name || background === name,
  ).map(([foreground, background, required]) => ({ foreground, background, required }));
}

/** The engine's own rounding, so a suggestion can never land on a failing 4.499. */
const passes = (foreground: Rgba, background: Rgba, required: number) =>
  Math.floor(contrastRatio(foreground, background) * 100) / 100 >= required;

/**
 * The color closest to `color` in lightness that passes every expectation, with
 * its hue kept. `null` when no lightness can satisfy all of them.
 */
export function nearestLegible(
  color: Rgba,
  expectations: { against: Rgba; required: number; role: "foreground" | "background" }[],
): Rgba | null {
  const start = toOklch(color);
  const legible = (candidate: Rgba) =>
    expectations.every(({ against, required, role }) =>
      role === "foreground"
        ? passes(candidate, against, required)
        : passes(against, candidate, required),
    );
  for (let distance = 0; distance <= 1; distance += 0.0025) {
    for (const l of [start.l - distance, start.l + distance]) {
      if (l < 0 || l > 1) continue;
      const candidate = fromOklch({ ...start, l });
      if (legible(candidate)) return candidate;
    }
  }
  return null;
}
