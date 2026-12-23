import {
  androidLineHeight,
  androidScaledSize,
  resolveTextStyle,
  type NativeTheme,
  type TextStyleOptions,
} from "@prism-system/native-core";
import { PixelRatio, Platform, type TextStyle } from "react-native";

export interface TypeOptions extends TextStyleOptions {
  color?: string;
}

/** Shortest line, in font sizes, that holds the tail of a "y" in Literata. */
const ANDROID_MIN_LINE = 1.36;
/** Android 14, the first with its own curve for enlarged text. */
const CURVED_SCALE_API = 34;

/**
 * Android cuts everything a letter draws outside its line, which a tight heading
 * always does. The line grows there, and margins give the extra space back.
 */
function wholeLetters({ fontSize = 0, lineHeight = 0 }: TextStyle): TextStyle | undefined {
  if (Platform.OS !== "android" || fontSize === 0) return undefined;
  const scale = Number(Platform.Version) >= CURVED_SCALE_API ? PixelRatio.getFontScale() : 1;
  const ratio = lineHeight / fontSize;
  const needed = Math.max(ratio, ANDROID_MIN_LINE);
  // The small allowance keeps an exact token value from rounding up.
  const line = Math.ceil(androidLineHeight(fontSize, needed, scale) - 0.01);
  if (needed === ratio) return { lineHeight: line };
  const extra = androidScaledSize(line, scale) - ratio * androidScaledSize(fontSize, scale);
  return { lineHeight: line, marginTop: -extra / 2, marginBottom: -extra / 2 };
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
