import type { NativeFontFamily } from "@prism-system/contract/tokens";
import {
  resolveFont,
  resolveTextStyle,
  type NativeTheme,
  type TextStyleOptions,
} from "@prism-system/native-core";
import type { TextStyle } from "react-native";

/**
 * Headings use an editorial serif on the web. Until the token source has a
 * `display` family, the web stylesheet names it directly, and so does this.
 */
const DISPLAY_FALLBACK: NativeFontFamily = { names: ["Literata"], generic: "serif" };

export interface TypeOptions extends TextStyleOptions {
  color?: string;
}

/** A complete `Text` style: font, size, ink, and reading direction. */
export function typeStyle(theme: NativeTheme, options: TypeOptions = {}): TextStyle {
  const { tokens, direction, colors } = theme;
  const { color = colors.text.primary, ...text } = options;
  const usesFallback = text.family === "display" && !tokens.typography.family.display;
  return {
    ...resolveTextStyle(tokens, text, theme),
    ...(usesFallback &&
      resolveFont(DISPLAY_FALLBACK, tokens.typography.weight[text.weight ?? "normal"], theme)),
    color,
    writingDirection: direction,
    textAlign: direction === "rtl" ? "right" : "left",
    // Tracking separates the joined letters of Arabic script.
    ...(direction === "rtl" && { letterSpacing: 0 }),
  };
}
