/** Numeric rules shared by NumberField, Slider, and project-owned controls. */

export interface NumberRange {
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
}

const MAX_DECIMALS = 10;

function decimalsOf(value: number): number {
  const [mantissa = "", exponent] = `${value}`.split("e");
  const fraction = mantissa.split(".")[1]?.length ?? 0;
  return Math.min(MAX_DECIMALS, Math.max(0, fraction - Number(exponent ?? 0)));
}

export function clampNumber(value: number, { min = -Infinity, max = Infinity }: NumberRange) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * The closest allowed value: on the step grid that starts at `min` (or zero)
 * and inside the bounds. Rounding removes binary noise such as `0.30000000000000004`.
 */
export function snapNumber(value: number, range: NumberRange): number {
  const { min, step } = range;
  if (step === undefined || step <= 0) return clampNumber(value, range);
  const base = min ?? 0;
  const snapped = base + Math.round((value - base) / step) * step;
  const decimals = Math.max(decimalsOf(base), decimalsOf(step));
  const rounded = Number(snapped.toFixed(decimals));
  const clamped = clampNumber(rounded, range);
  // A maximum off the grid is not reachable; the last grid value below it is.
  return clamped < rounded && clamped > base
    ? Number((base + Math.floor((clamped - base) / step) * step).toFixed(decimals))
    : clamped;
}

/** Arabic-Indic and Persian digits, whose keyboards type them by default. */
const ZEROS = [0x660, 0x6f0];

/**
 * Parse what a person typed on a numeric keyboard, or `null` when it is not a
 * finished number. Accepts Persian and Arabic digits and a decimal comma.
 */
export function parseNumberText(text: string): number | null {
  const latin = text
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code - (code >= ZEROS[1]! ? ZEROS[1]! : ZEROS[0]!));
    })
    .replace(/[\u066b,]/g, ".")
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/[\s\u200e\u200f]/g, "");
  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(latin)) return null;
  return Number(latin);
}
