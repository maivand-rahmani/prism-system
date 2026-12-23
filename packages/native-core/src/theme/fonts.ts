import type { NativeFontFamily, NativeGenericFont } from "@prism-system/contract/tokens";
import { Platform, type TextStyle } from "react-native";

/**
 * Fonts the application has actually loaded.
 *
 * Keys are the family names used in the tokens. A string is a variable font
 * registered under one name; a map lists static faces by weight, which is how
 * `expo-font` and Android register them:
 *
 * ```ts
 * { Manrope: { 400: "Manrope_400Regular", 600: "Manrope_600SemiBold" } }
 * ```
 */
export type FontRegistry = Readonly<
  Record<string, string | Readonly<Partial<Record<number, string>>>>
>;

export interface FontOptions {
  /** Loaded fonts. A family that is not listed is never requested. */
  fonts?: FontRegistry;
  /**
   * Families to try first, for example `["Vazirmatn"]` for a Persian interface.
   * Names that the token does not list are ignored.
   */
  preferredFamilies?: readonly string[];
}

type FontStyle = Pick<TextStyle, "fontFamily" | "fontWeight">;

const GENERIC_FONTS: Record<NativeGenericFont, string | undefined> = {
  system: undefined,
  serif: Platform.select({ ios: "Georgia", default: "serif" }),
  monospace: Platform.select({ ios: "Menlo", default: "monospace" }),
  cursive: Platform.select({ ios: "Snell Roundhand", default: "cursive" }),
};

function toFontWeight(weight: number): TextStyle["fontWeight"] {
  return `${weight}` as TextStyle["fontWeight"];
}

/** The registered weight closest to the requested one; the heavier wins a tie. */
function nearestFace(faces: Readonly<Partial<Record<number, string>>>, weight: number) {
  const weights = Object.keys(faces)
    .map(Number)
    .sort((a, b) => Math.abs(a - weight) - Math.abs(b - weight) || b - a);
  return weights[0] === undefined ? undefined : faces[weights[0]];
}

/**
 * Resolve a token family to the style React Native needs.
 *
 * Requesting a family that is not loaded is an error on iOS and a silent
 * fallback on Android, so only registered families are used; otherwise the
 * token's generic class selects a platform font. A static face already carries
 * its weight, and adding `fontWeight` would embolden it twice on Android.
 */
export function resolveFont(
  family: NativeFontFamily,
  weight: number,
  { fonts = {}, preferredFamilies = [] }: FontOptions = {},
): FontStyle {
  const preferred = preferredFamilies.filter((name) => family.names.includes(name));
  for (const name of [...preferred, ...family.names]) {
    const entry = fonts[name];
    if (entry === undefined) continue;
    if (typeof entry === "string") return { fontFamily: entry, fontWeight: toFontWeight(weight) };
    const face = nearestFace(entry, weight);
    if (face !== undefined) return { fontFamily: face };
  }
  const generic = GENERIC_FONTS[family.generic];
  const fontWeight = toFontWeight(weight);
  return generic === undefined ? { fontWeight } : { fontFamily: generic, fontWeight };
}
