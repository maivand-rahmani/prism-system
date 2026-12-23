import {
  ContentColorProvider,
  usePrismTheme,
  type NativeButtonProps,
  type NativeTheme,
} from "@prism-system/native-core";
import { ActivityIndicator, Pressable, type ViewStyle } from "react-native";

import {
  CONTROL_HEIGHT,
  DISABLED_OPACITY,
  SMALL_HIT_SLOP,
  TOUCH_TARGET,
  focusRing,
} from "../internal/layout.js";
import { tint, withAlpha } from "../internal/color.js";
import { SlottedText } from "../internal/slotted-text.js";
import { typeStyle } from "../internal/typography.js";
import { useFocus } from "../internal/use-focus.js";

export type ButtonProps = NativeButtonProps;

type Variant = NonNullable<ButtonProps["variant"]>;

interface Look {
  ink: string;
  fill?: string;
  pressedFill?: string;
  border?: string;
  shadow?: boolean;
}

function lookOf(variant: Variant, { colors }: NativeTheme): Look {
  const { action, border, status, surface, text } = colors;
  const looks: Record<Variant, Look> = {
    primary: {
      ink: action.primaryText,
      fill: action.primary,
      pressedFill: action.primaryHover,
      shadow: true,
    },
    secondary: {
      ink: action.secondaryText,
      fill: action.secondary,
      pressedFill: action.secondaryHover,
    },
    outline: {
      ink: text.primary,
      fill: surface.raised,
      pressedFill: surface.sunken,
      border: tint(border.strong, 0.46, border.default),
      shadow: true,
    },
    ghost: { ink: text.secondary, pressedFill: withAlpha(text.primary, 0.07) },
    destructive: { ink: surface.raised, fill: status.danger, shadow: true },
    link: { ink: action.secondaryText },
  };
  return looks[variant];
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled = false,
  leftIcon,
  rightIcon,
  children,
  accessibilityState,
  hitSlop,
  style,
  ...props
}: ButtonProps) {
  const theme = usePrismTheme();
  const { tokens, direction } = theme;
  const { focused, focusProps } = useFocus(props);
  const look = lookOf(variant, theme);
  const blocked = disabled || loading;
  const isIcon = size === "icon";
  const layout: ViewStyle = {
    direction,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: fullWidth ? "stretch" : "flex-start",
    gap: tokens.spacing.scale[2],
    minHeight: isIcon ? TOUCH_TARGET : CONTROL_HEIGHT[size],
    minWidth: isIcon ? TOUCH_TARGET : undefined,
    paddingHorizontal:
      isIcon || variant === "link" ? 0 : tokens.spacing.scale[size === "sm" ? 3 : 4],
    paddingVertical: tokens.spacing.scale[1],
    borderRadius: tokens.radius.sm,
    borderWidth: 1,
    borderColor: look.border ?? "transparent",
    backgroundColor: look.fill,
    boxShadow: look.shadow ? tokens.shadow.sm : undefined,
    opacity: disabled ? DISABLED_OPACITY : 1,
  };
  const textSize = size === "sm" ? "sm" : size === "lg" ? "lg" : "md";

  return (
    <ContentColorProvider value={look.ink}>
      <Pressable
        {...props}
        {...focusProps}
        accessibilityRole="button"
        accessibilityState={{ ...accessibilityState, disabled: blocked, busy: loading }}
        disabled={blocked}
        hitSlop={hitSlop ?? (size === "sm" ? SMALL_HIT_SLOP : undefined)}
        style={({ pressed }) => [
          layout,
          pressed && {
            backgroundColor: look.pressedFill ?? look.fill,
            opacity: look.pressedFill ? 1 : 0.75,
            boxShadow: undefined,
            transform: theme.reducedMotion ? undefined : [{ translateY: 1 }],
          },
          focused && focusRing(theme),
          style,
        ]}
      >
        {loading ? <ActivityIndicator aria-hidden size="small" color={look.ink} /> : leftIcon}
        {isIcon && loading ? null : (
          <SlottedText
            style={[
              typeStyle(theme, {
                size: textSize,
                weight: "semibold",
                leading: "normal",
                color: look.ink,
              }),
              { flexShrink: 1, textAlign: "center" },
              variant === "link" && { textDecorationLine: "underline" },
            ]}
          >
            {children}
          </SlottedText>
        )}
        {loading ? null : rightIcon}
      </Pressable>
    </ContentColorProvider>
  );
}
