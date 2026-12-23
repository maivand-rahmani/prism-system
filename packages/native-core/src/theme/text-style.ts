import type {
  FontWeightName,
  LetterSpacingName,
  LineHeightName,
  NativeTokens,
  TextSizeName,
} from "@prism-system/contract/tokens";
import type { TextStyle } from "react-native";

import { resolveFont, type FontOptions } from "./fonts.js";

export interface TextStyleOptions {
  size?: TextSizeName;
  weight?: FontWeightName;
  leading?: LineHeightName;
  tracking?: LetterSpacingName;
  family?: keyof NativeTokens["typography"]["family"];
}

type ResolvedTextStyle = Pick<
  TextStyle,
  "fontFamily" | "fontWeight" | "fontSize" | "lineHeight" | "letterSpacing"
>;

/**
 * Combine typography tokens into one `Text` style.
 *
 * Relative line heights and tracking are resolved against this font size.
 * React Native then scales both `fontSize` and `lineHeight` with the user's
 * text-size setting, so callers must not disable font scaling or fix heights.
 */
export function resolveTextStyle(
  { typography }: NativeTokens,
  {
    size = "md",
    weight = "normal",
    leading = "normal",
    tracking = "normal",
    family = "sans",
  }: TextStyleOptions = {},
  fontOptions?: FontOptions,
): ResolvedTextStyle {
  const fontSize = typography.size[size];
  const lineHeight = typography.lineHeight[leading];
  const letterSpacing = typography.letterSpacing[tracking];
  return {
    ...resolveFont(
      typography.family[family] ?? typography.family.sans,
      typography.weight[weight],
      fontOptions,
    ),
    fontSize,
    lineHeight: Math.round(
      lineHeight.unit === "ratio" ? lineHeight.value * fontSize : lineHeight.value,
    ),
    letterSpacing:
      letterSpacing.unit === "em" ? letterSpacing.value * fontSize : letterSpacing.value,
  };
}
