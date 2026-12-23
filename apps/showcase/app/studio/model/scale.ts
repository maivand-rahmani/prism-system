/**
 * Whole-scale edits: density, roundness, pace, and a modular type scale.
 *
 * The token format has no "density" token and Studio does not add one. A scale
 * edit rewrites the tokens of one group from the version the draft started
 * from, so moving a slider back to 100% restores the original values exactly.
 */
import {
  TOKEN_SPECS,
  isLink,
  literalAt,
  valueAt,
  type TokenChange,
  type TokenDocument,
} from "./document";

export type ScaledGroup = { id: string; label: string; prefixes: string[]; skip?: string[] };

export const DENSITY: ScaledGroup = {
  id: "density",
  label: "Density",
  prefixes: ["spacing.scale.", "spacing.semantic."],
};
export const ROUNDNESS: ScaledGroup = {
  id: "roundness",
  label: "Roundness",
  prefixes: ["radius."],
  skip: ["radius.none", "radius.full"],
};
export const PACE: ScaledGroup = {
  id: "pace",
  label: "Duration",
  prefixes: ["motion.duration."],
  skip: ["motion.duration.reduced"],
};

const UNITS_IN_PX: Record<string, number> = { px: 1, rem: 16 };

export function splitUnit(literal: unknown): { amount: number; unit: string } | null {
  const match = /^(-?(?:\d+(?:\.\d+)?|\.\d+))([a-z%]*)$/.exec(String(literal));
  return match ? { amount: Number(match[1]), unit: match[2] ?? "" } : null;
}

/** Pixels at the 16px root, or `null` for a unit without a fixed size. */
export function toPixels(literal: unknown): number | null {
  const parts = splitUnit(literal);
  const scale = parts ? UNITS_IN_PX[parts.unit] : undefined;
  return parts && scale !== undefined ? parts.amount * scale : null;
}

const PRECISION: Record<string, number> = { rem: 4, em: 4, px: 1, ms: 0, s: 3 };

export function withUnit(amount: number, unit: string): string {
  return `${Number(amount.toFixed(PRECISION[unit] ?? 2))}${unit}`;
}

function members(document: TokenDocument, group: ScaledGroup): string[] {
  return [...TOKEN_SPECS.keys()].filter(
    (path) =>
      group.prefixes.some((prefix) => path.startsWith(prefix)) &&
      !group.skip?.includes(path) &&
      valueAt(document, path) !== undefined,
  );
}

/** Scale a group from `base`. Links are left alone, because their target moves. */
export function scaleGroup(
  document: TokenDocument,
  base: TokenDocument,
  group: ScaledGroup,
  factor: number,
): TokenChange[] {
  return members(document, group).flatMap((path) => {
    if (isLink(valueAt(document, path))) return [];
    const original = literalAt(base, path);
    const parts = splitUnit(original);
    if (!parts || original === undefined) return [];
    const value = factor === 1 ? original : withUnit(parts.amount * factor, parts.unit);
    return [{ path, value }];
  });
}

/** The factor a group currently has against `base`, or `null` after uneven edits. */
export function groupFactor(
  document: TokenDocument,
  base: TokenDocument,
  group: ScaledGroup,
): number | null {
  const largest = members(base, group)
    .map((path) => ({
      now: splitUnit(literalAt(document, path)),
      then: splitUnit(literalAt(base, path)),
    }))
    .filter((pair) => pair.then && pair.then.amount !== 0)
    .sort((left, right) => (right.then?.amount ?? 0) - (left.then?.amount ?? 0));
  const reference = largest[0];
  if (!reference?.now || !reference.then) return null;
  const factor = Number((reference.now.amount / reference.then.amount).toFixed(2));
  const even = scaleGroup(document, base, group, factor).every(
    ({ path, value }) => value === literalAt(document, path),
  );
  return even ? factor : null;
}

const TYPE_STEPS = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"];

/** A modular type scale around `md`, rounded to a sixteenth of a pixel grid. */
export function typeScale(basePx: number, ratio: number): TokenChange[] {
  return TYPE_STEPS.map((step, index) => {
    const px = Math.round(basePx * ratio ** (index - 2) * 4) / 4;
    return { path: `typography.size.${step}`, value: withUnit(px / 16, "rem") };
  });
}
