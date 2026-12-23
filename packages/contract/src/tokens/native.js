/**
 * Conversion of a resolved token tree into React Native values.
 *
 * CSS literals are never copied through. Each value is parsed and re-expressed
 * in the form React Native accepts, and anything without a faithful native form
 * is reported instead of being approximated silently:
 *
 * - `rem` becomes density-independent pixels at the 16px root the web uses; the
 *   operating system's text size is applied later by React Native itself;
 * - relative line heights and `em` tracking stay relative and are resolved
 *   against the concrete font size at render time;
 * - font stacks become an ordered list of families the app must register plus a
 *   generic fallback;
 * - shadows become `boxShadow` layers, keeping every layer, spread, and inset;
 * - easing curves become bezier control points.
 */
import { formatPortableColor, parseColor } from "./color.js";

/** @import { ResolvedTokens, NativeTokens, TokenIssue, NativeFontFamily, NativeGenericFont, NativeShadowLayer, NativeEasing } from "./types.js" */

/** Density-independent pixels per `rem`. */
export const ROOT_FONT_SIZE = 16;

/** Thrown for a value without a faithful native form; tree conversion collects it as a {@link TokenIssue}. */
class ConversionError extends Error {}

/** @param {number} value */
const round = (value) => Number(value.toFixed(4));

/**
 * @param {string} literal
 * @returns {{ value: number, unit: string }}
 */
function parseLength(literal) {
  const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rem|em|ch|vw|vh|%)?$/.exec(literal.trim());
  if (!match) throw new ConversionError(`is not a length (received ${JSON.stringify(literal)})`);
  const value = Number(match[1]);
  if (match[2] === undefined && value !== 0) {
    throw new ConversionError(`has no unit (received ${JSON.stringify(literal)})`);
  }
  return { value, unit: match[2] ?? "px" };
}

/**
 * @param {string} literal
 * @returns {number}
 */
function toDp(literal) {
  const { value, unit } = parseLength(literal);
  if (unit === "px") return round(value);
  if (unit === "rem") return round(value * ROOT_FONT_SIZE);
  throw new ConversionError(
    `uses "${unit}", which has no fixed native size; use px or rem for a token shared with native`,
  );
}

/**
 * @param {string} literal
 * @returns {number | `${number}%`}
 */
function toDpOrPercent(literal) {
  const { value, unit } = parseLength(literal);
  return unit === "%" ? `${value}%` : toDp(literal);
}

/**
 * @param {string} literal
 * @returns {string}
 */
function toColor(literal) {
  const color = parseColor(literal);
  if (!color) {
    throw new ConversionError(
      `uses a color form React Native cannot read (received ${JSON.stringify(literal)}); ` +
        `use hex, rgb(), hsl(), hwb(), oklab(), or oklch()`,
    );
  }
  return formatPortableColor(color);
}

/**
 * Split at a separator that is not inside parentheses or quotes.
 *
 * @param {string} text
 * @param {"," | " "} separator
 * @returns {string[]}
 */
function splitTopLevel(text, separator) {
  /** @type {string[]} */
  const parts = [];
  let depth = 0;
  let quote = "";
  let current = "";
  for (const char of text) {
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    } else if (depth === 0 && (separator === "," ? char === "," : /\s/.test(char))) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter((part) => part.length > 0);
}

/**
 * CSS generic and platform-alias family names, mapped to a native fallback.
 *
 * @type {ReadonlyMap<string, NativeGenericFont>}
 */
const GENERIC_FAMILIES = new Map([
  ["serif", "serif"],
  ["ui-serif", "serif"],
  ["monospace", "monospace"],
  ["ui-monospace", "monospace"],
  ["cursive", "cursive"],
  ["sans-serif", "system"],
  ["system-ui", "system"],
  ["ui-sans-serif", "system"],
  ["ui-rounded", "system"],
  ["-apple-system", "system"],
  ["blinkmacsystemfont", "system"],
]);

/**
 * @param {string} stack
 * @returns {NativeFontFamily}
 */
function toFontFamily(stack) {
  const families = splitTopLevel(stack, ",").map((name) => name.replace(/^(["'])(.*)\1$/, "$2"));
  const firstGeneric = families.findIndex((name) => GENERIC_FAMILIES.has(name.toLowerCase()));
  if (firstGeneric === -1) {
    throw new ConversionError(
      `ends without a generic family (received ${JSON.stringify(stack)}); native needs a fallback class`,
    );
  }
  const names = families.slice(0, firstGeneric);
  const generic = GENERIC_FAMILIES.get(
    /** @type {string} */ (families[firstGeneric]).toLowerCase(),
  );
  return { names, generic: /** @type {NativeGenericFont} */ (generic) };
}

/**
 * Read a shadow literal as layers; lengths are in px at the 16px root.
 *
 * @param {string} literal
 * @returns {NativeShadowLayer[]}
 * @throws {Error} When a layer has no two offsets and an explicit color.
 */
export function parseShadow(literal) {
  if (literal.trim().toLowerCase() === "none") return [];
  return splitTopLevel(literal, ",").map((layer) => {
    /** @type {number[]} */
    const lengths = [];
    /** @type {string | undefined} */
    let color;
    let inset = false;
    for (const part of splitTopLevel(layer, " ")) {
      if (part.toLowerCase() === "inset") inset = true;
      else if (/^[+-]?[\d.]/.test(part)) lengths.push(toDp(part));
      else if (color === undefined) color = toColor(part);
      else throw new ConversionError(`has an unreadable shadow layer ${JSON.stringify(layer)}`);
    }
    const [offsetX, offsetY, blurRadius = 0, spreadDistance = 0, extra] = lengths;
    if (offsetX === undefined || offsetY === undefined || extra !== undefined || !color) {
      throw new ConversionError(
        `has a shadow layer without two offsets and an explicit color ${JSON.stringify(layer)}`,
      );
    }
    const converted = { offsetX, offsetY, blurRadius, spreadDistance, color };
    return inset ? { ...converted, inset } : converted;
  });
}

/** @type {ReadonlyMap<string, NativeEasing>} */
const EASING_KEYWORDS = new Map([
  ["linear", [0, 0, 1, 1]],
  ["ease", [0.25, 0.1, 0.25, 1]],
  ["ease-in", [0.42, 0, 1, 1]],
  ["ease-out", [0, 0, 0.58, 1]],
  ["ease-in-out", [0.42, 0, 0.58, 1]],
]);

/**
 * Read an easing keyword or `cubic-bezier()` as control points.
 *
 * @param {string} literal
 * @returns {NativeEasing}
 * @throws {Error} When the easing is not a bezier curve.
 */
export function parseEasing(literal) {
  const text = literal.trim().toLowerCase();
  const keyword = EASING_KEYWORDS.get(text);
  if (keyword) return keyword;
  const points = /^cubic-bezier\(([^()]*)\)$/.exec(text)?.[1]?.split(",").map(Number);
  if (!points || points.length !== 4 || points.some((point) => !Number.isFinite(point))) {
    throw new ConversionError(
      `must be a cubic-bezier() curve or a CSS easing keyword (received ${JSON.stringify(literal)})`,
    );
  }
  const [x1, y1, x2, y2] = /** @type {[number, number, number, number]} */ (points);
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) {
    throw new ConversionError(`has a bezier time control point outside 0..1`);
  }
  return [x1, y1, x2, y2];
}

/** @param {string} literal */
function toMilliseconds(literal) {
  const match = /^((?:\d+(?:\.\d+)?|\.\d+))(ms|s)$/.exec(literal.trim());
  if (!match) throw new ConversionError(`is not a duration (received ${JSON.stringify(literal)})`);
  return round(Number(match[1]) * (match[2] === "s" ? 1000 : 1));
}

/** @param {number} weight */
const toNativeWeight = (weight) => Math.min(900, Math.max(100, Math.round(weight / 100) * 100));

/** @param {string | number} value */
function toLineHeight(value) {
  if (typeof value === "number") return { unit: "ratio", value };
  const { value: amount, unit } = parseLength(value);
  if (unit === "em") return { unit: "ratio", value: amount };
  if (unit === "%") return { unit: "ratio", value: round(amount / 100) };
  return { unit: "dp", value: toDp(value) };
}

/** @param {string} literal */
function toLetterSpacing(literal) {
  const { value, unit } = parseLength(literal);
  return unit === "em" ? { unit: "em", value } : { unit: "dp", value: toDp(literal) };
}

/**
 * Convert every leaf of a group, collecting problems by path.
 *
 * @param {unknown} value
 * @param {string} path
 * @param {(literal: any) => unknown} convert
 * @param {TokenIssue[]} issues
 * @returns {unknown}
 */
function convertTree(value, path, convert, issues) {
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        convertTree(child, `${path}.${key}`, convert, issues),
      ]),
    );
  }
  try {
    return convert(value);
  } catch (error) {
    if (!(error instanceof ConversionError)) throw error;
    issues.push({ path, message: `"${path}" ${error.message}.` });
    return null;
  }
}

/**
 * Convert a resolved token tree and report every value that has no faithful
 * native form. `tokens` is `null` whenever `issues` is not empty.
 *
 * @param {ResolvedTokens} resolved
 * @returns {{ tokens: NativeTokens | null, issues: TokenIssue[] }}
 */
export function convertTokensToNative(resolved) {
  /** @type {TokenIssue[]} */
  const issues = [];
  /**
   * @param {string} path
   * @param {(literal: any) => unknown} convert
   */
  const group = (path, convert) => {
    const value = path
      .split(".")
      .reduce((/** @type {any} */ node, key) => node[key], /** @type {any} */ (resolved));
    return convertTree(value, path, convert, issues);
  };
  const tokens = {
    themes: group("themes", toColor),
    typography: {
      family: group("typography.family", toFontFamily),
      size: group("typography.size", toDp),
      weight: group("typography.weight", toNativeWeight),
      lineHeight: group("typography.lineHeight", toLineHeight),
      letterSpacing: group("typography.letterSpacing", toLetterSpacing),
    },
    spacing: group("spacing", toDp),
    containers: group("containers", toDpOrPercent),
    breakpoints: group("breakpoints", toDp),
    layers: resolved.layers,
    radius: group("radius", toDp),
    shadow: group("shadow", parseShadow),
    motion: {
      duration: group("motion.duration", toMilliseconds),
      easing: group("motion.easing", parseEasing),
    },
  };
  return issues.length > 0
    ? { tokens: null, issues }
    : { tokens: /** @type {NativeTokens} */ (/** @type {unknown} */ (tokens)), issues };
}

/**
 * Convert a resolved token tree, or throw with every problem.
 *
 * @param {ResolvedTokens} resolved
 * @returns {NativeTokens}
 */
export function toNativeTokens(resolved) {
  const { tokens, issues } = convertTokensToNative(resolved);
  if (!tokens) {
    throw new Error(
      `Tokens cannot be converted to native: ${issues.map((issue) => issue.message).join(" ")}`,
    );
  }
  return tokens;
}
