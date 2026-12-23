import {
  ContentColorProvider,
  usePrismTheme,
  type NativeBadgeProps,
  type NativeTheme,
} from "@prism-system/native-core";
import { View } from "react-native";

import { tint } from "../internal/color.js";
import { SlottedText } from "../internal/slotted-text.js";
import { typeStyle } from "../internal/typography.js";

export type BadgeProps = NativeBadgeProps;

type Variant = NonNullable<BadgeProps["variant"]>;

/** Text keeps the main ink on a tinted status fill, where the status color alone is too light. */
function lookOf(variant: Variant, { colors }: NativeTheme) {
  const { border, status, surface, text } = colors;
  switch (variant) {
    case "secondary":
      return { fill: surface.raised, border: border.strong, ink: text.secondary, mark: text.muted };
    case "outline":
      return { fill: undefined, border: border.strong, ink: text.primary, mark: text.primary };
    case "default":
      return {
        fill: surface.sunken,
        border: border.default,
        ink: text.secondary,
        mark: text.secondary,
      };
    default: {
      const color = status[variant];
      return {
        fill: tint(color, 0.14, surface.raised),
        border: tint(color, 0.5, surface.raised),
        ink: text.primary,
        mark: color,
      };
    }
  }
}

export function Badge({
  variant = "default",
  size = "md",
  dot = false,
  children,
  style,
  ...props
}: BadgeProps) {
  const theme = usePrismTheme();
  const { tokens, direction } = theme;
  const look = lookOf(variant, theme);
  return (
    <ContentColorProvider value={look.ink}>
      <View
        {...props}
        style={[
          {
            direction,
            flexDirection: "row",
            alignItems: "center",
            alignSelf: "flex-start",
            gap: 6,
            maxWidth: "100%",
            minHeight: size === "sm" ? 24 : 28,
            paddingHorizontal: tokens.spacing.scale[size === "sm" ? 2 : 3],
            paddingVertical: 2,
            borderRadius: tokens.radius.sm,
            borderWidth: 1,
            borderColor: look.border,
            backgroundColor: look.fill,
          },
          style,
        ]}
      >
        {dot ? (
          <View
            aria-hidden
            style={{
              width: 7,
              height: 7,
              borderRadius: tokens.radius.full,
              backgroundColor: look.mark,
            }}
          />
        ) : null}
        <SlottedText
          style={[
            typeStyle(theme, { size: "xs", weight: "semibold", color: look.ink }),
            { flexShrink: 1 },
          ]}
        >
          {children}
        </SlottedText>
      </View>
    </ContentColorProvider>
  );
}
