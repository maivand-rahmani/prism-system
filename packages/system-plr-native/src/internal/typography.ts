import type { NativeFontFamily } from "@prism-system/contract/tokens";
import {
  resolveFont,
  resolveTextStyle,
  type NativeTheme,
  type TextStyleOptions,
} from "@prism-system/native-core";
import { Platform, type TextStyle } from "react-native";

/**
 * Headings use an editorial serif on the web. Until the token source has a
 * `display` family, the web stylesheet names it directly, and so does this.
 */
const DISPLAY_FALLBACK: NativeFontFamily = { names: ["Literata"], generic: "serif" };

export interface TypeOptions extends TextStyleOptions {
  color?: string;
}

/** Height of a line that holds every letter of the shipped typefaces. */
const FULL_LINE = 1.5;

/**
 * Android cuts whatever leaves the line box, such as the tail of a "y" in a tight
 * heading. The padding gives it room, and the margin gives the space back.
 */
function roomForDescenders({ fontSize = 0, lineHeight = 0 }: TextStyle): TextStyle | undefined {
  if (Platform.OS !== "android" || lineHeight >= fontSize * 1.4) return undefined;
  const room = Math.ceil((fontSize * FULL_LINE - lineHeight) / 2);
  return { paddingBottom: room, marginBottom: -room };
}

/** A complete `Text` style: font, size, ink, and reading direction. */
export function typeStyle(theme: NativeTheme, options: TypeOptions = {}): TextStyle {
  const { tokens, direction, colors } = theme;
  const { color = colors.text.primary, ...text } = options;
  const usesFallback = text.family === "display" && !tokens.typography.family.display;
  const type = resolveTextStyle(tokens, text, theme);
  return {
    ...type,
    ...roomForDescenders(type),
    ...(usesFallback &&
      resolveFont(DISPLAY_FALLBACK, tokens.typography.weight[text.weight ?? "normal"], theme)),
    color,
    writingDirection: direction,
    // Both platforms already mirror `left` and `right` of a text in a mirrored layout.
    textAlign: "start",
    // Tracking separates the joined letters of Arabic script.
    ...(direction === "rtl" && { letterSpacing: 0 }),
  };
}
