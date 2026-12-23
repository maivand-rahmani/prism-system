import {
  resolveTextStyle,
  type NativeTheme,
  type TextStyleOptions,
} from "@prism-system/native-core";
import { Platform, type TextStyle } from "react-native";

export interface TypeOptions extends TextStyleOptions {
  color?: string;
}

/** Shortest line, in font sizes, that holds the tail of a "y" in Literata. */
const ANDROID_MIN_LINE = 1.36;

/**
 * Android cuts everything a letter draws outside its line, which a tight heading
 * always does. The line grows there, and margins give the extra space back.
 */
function wholeLetters({ fontSize = 0, lineHeight = 0 }: TextStyle): TextStyle | undefined {
  const needed = Math.ceil(fontSize * ANDROID_MIN_LINE);
  if (Platform.OS !== "android" || lineHeight >= needed) return undefined;
  const extra = (needed - lineHeight) / 2;
  return { lineHeight: needed, marginTop: -extra, marginBottom: -extra };
}

/** A complete `Text` style: font, size, ink, and reading direction. */
export function typeStyle(theme: NativeTheme, options: TypeOptions = {}): TextStyle {
  const { tokens, direction, colors } = theme;
  const { color = colors.text.primary, ...text } = options;
  const type = resolveTextStyle(tokens, text, theme);
  return {
    ...type,
    ...wholeLetters(type),
    color,
    writingDirection: direction,
    // Both platforms already mirror `left` and `right` of a text in a mirrored layout.
    textAlign: "start",
    // Tracking separates the joined letters of Arabic script.
    ...(direction === "rtl" && { letterSpacing: 0 }),
  };
}
