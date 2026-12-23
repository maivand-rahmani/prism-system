import type { FontWeightName } from "@prism-system/contract/tokens";
import {
  useContentColor,
  usePrismTheme,
  type NativeHeadingProps,
  type NativeTextComponentProps,
  type NativeTheme,
} from "@prism-system/native-core";
import { Text as NativeText } from "react-native";

import { typeStyle, type TypeOptions } from "../internal/typography.js";

export type TextVariant = "body" | "handwriting";
export type TextSize = "xs" | "sm" | "md" | "lg";
export type TextTone = "primary" | "secondary" | "muted" | "success" | "danger";

export interface TextProps extends NativeTextComponentProps {
  /** `handwriting` is for diary entries and reflective notes. Defaults to `body`. */
  variant?: TextVariant;
  /** Defaults to `md`. */
  size?: TextSize;
  /** Inside a colored control the text follows that control's ink by default. */
  tone?: TextTone;
  weight?: Extract<FontWeightName, "normal" | "medium" | "semibold" | "bold">;
}

const HANDWRITING_SIZE = { xs: "lg", sm: "xl", md: "2xl", lg: "3xl" } as const;

function toneColor({ colors }: NativeTheme, tone: TextTone): string {
  return tone === "success" || tone === "danger" ? colors.status[tone] : colors.text[tone];
}

export function Text({ variant = "body", size = "md", tone, weight, style, ...props }: TextProps) {
  const theme = usePrismTheme();
  const inherited = useContentColor();
  const handwriting = variant === "handwriting";
  const color = tone
    ? toneColor(theme, tone)
    : (inherited ?? toneColor(theme, handwriting ? "primary" : "secondary"));
  const type: TypeOptions = handwriting
    ? { family: "handwriting", size: HANDWRITING_SIZE[size], weight: weight ?? "medium" }
    : { size, weight: weight ?? "normal", leading: size === "md" ? "relaxed" : "normal" };
  return <NativeText {...props} style={[typeStyle(theme, { ...type, color }), style]} />;
}

export type HeadingProps = NativeHeadingProps;

const HEADING_SIZE = { 1: "3xl", 2: "2xl", 3: "xl", 4: "lg", 5: "md", 6: "sm" } as const;

/**
 * Sizes are one step smaller than on the web, where the first level is made for
 * a wide page. The level itself is not announced: React Native has only a role.
 */
export function Heading({ level, style, ...props }: HeadingProps) {
  const theme = usePrismTheme();
  return (
    <NativeText
      accessibilityRole="header"
      {...props}
      style={[
        typeStyle(theme, {
          family: "display",
          size: HEADING_SIZE[level],
          weight: "semibold",
          leading: level <= 3 ? "tight" : "normal",
          tracking: level <= 2 ? "tight" : "normal",
        }),
        style,
      ]}
    />
  );
}
