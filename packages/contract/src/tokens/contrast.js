/**
 * Contrast expectations for the semantic color pairs every system uses.
 *
 * The thresholds are WCAG 2.2 AA: 4.5 for text and 3 for the focus indicator
 * and other non-text marks. Studio warns with this list, and Quality can assert
 * it, so both judge a palette by the same pairs.
 */
import { contrastRatio, parseColor } from "./color.js";

/** @import { ResolvedTokens, ThemeColors } from "./types.js" */

/**
 * @typedef {object} ContrastResult
 * @property {"light" | "dark"} theme
 * @property {string} foreground Dot path inside `themes.<theme>.color`.
 * @property {string} background Dot path inside `themes.<theme>.color`.
 * @property {number} required
 * @property {number | null} ratio `null` when a color is outside the portable subset.
 * @property {boolean} passes
 */

const TEXT = 4.5;
const NON_TEXT = 3;
const CONTENT_SURFACES = ["surface.canvas", "surface.raised", "surface.sunken"];

/** @type {readonly (readonly [foreground: string, background: string, required: number])[]} */
export const CONTRAST_PAIRS = Object.freeze([
  ...CONTENT_SURFACES.flatMap((surface) =>
    ["text.primary", "text.secondary", "text.muted"].map(
      (text) => /** @type {const} */ ([text, surface, TEXT]),
    ),
  ),
  /** @type {const} */ (["text.inverse", "surface.inverse", TEXT]),
  /** @type {const} */ (["action.primaryText", "action.primary", TEXT]),
  /** @type {const} */ (["action.primaryText", "action.primaryHover", TEXT]),
  /** @type {const} */ (["action.secondaryText", "action.secondary", TEXT]),
  /** @type {const} */ (["action.secondaryText", "action.secondaryHover", TEXT]),
  ...["info", "success", "warning", "danger"].map(
    (status) => /** @type {const} */ ([`status.${status}`, "surface.raised", TEXT]),
  ),
  ...CONTENT_SURFACES.map((surface) => /** @type {const} */ (["border.focus", surface, NON_TEXT])),
]);

/**
 * @param {ThemeColors} colors
 * @param {string} path
 */
function readColor(colors, path) {
  const [group = "", name = ""] = path.split(".");
  const groups = /** @type {Record<string, Record<string, string> | undefined>} */ (
    /** @type {unknown} */ (colors)
  );
  const literal = groups[group]?.[name];
  return literal === undefined ? null : parseColor(literal);
}

/**
 * Evaluate every pair in both themes.
 *
 * @param {ResolvedTokens} tokens
 * @returns {ContrastResult[]}
 */
export function checkTokenContrast(tokens) {
  return /** @type {const} */ (["light", "dark"]).flatMap((theme) => {
    const colors = tokens.themes[theme].color;
    return CONTRAST_PAIRS.map(([foreground, background, required]) => {
      const front = readColor(colors, foreground);
      const back = readColor(colors, background);
      const ratio = front && back ? contrastRatio(front, back) : null;
      return {
        theme,
        foreground,
        background,
        required,
        ratio: ratio === null ? null : Math.floor(ratio * 100) / 100,
        passes: ratio !== null && ratio >= required,
      };
    });
  });
}
