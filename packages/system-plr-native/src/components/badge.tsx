import {
  ContentColorProvider,
  usePrismTheme,
  type NativeBadgeProps,
  type NativeTheme,
} from "@prism-system/native-core";
import { View } from "react-native";

import { statusLook, tint } from "../internal/color.js";
import { SlottedText } from "../internal/slotted-text.js";
import { typeStyle } from "../internal/typography.js";

export type BadgeProps = NativeBadgeProps;

type Variant = NonNullable<BadgeProps["variant"]>;

function lookOf(
  variant: Variant,
  theme: NativeTheme,
): { ink: string; fill?: string; border?: string } {
  const { accent, border, surface, text } = theme.colors;
  switch (variant) {
    case "default":
      return { fill: surface.sunken, ink: text.secondary };
    case "secondary":
      return { fill: accent?.slateSoft ?? surface.sunken, ink: text.secondary };
    case "outline":
      return { ink: text.secondary, border: tint(border.strong, 0.42, border.default) };
    default:
      return statusLook(theme, variant);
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
            borderRadius: tokens.radius.full,
            borderWidth: 1,
            borderColor: look.border ?? "transparent",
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
              backgroundColor: look.ink,
            }}
          />
        ) : null}
        <SlottedText
          style={[
            typeStyle(theme, { size: "xs", weight: "medium", color: look.ink }),
            { flexShrink: 1 },
          ]}
        >
          {children}
        </SlottedText>
      </View>
    </ContentColorProvider>
  );
}
