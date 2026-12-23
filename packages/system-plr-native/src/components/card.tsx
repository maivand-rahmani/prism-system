import {
  createStyles,
  usePrismTheme,
  type NativeCardContentProps,
  type NativeCardDescriptionProps,
  type NativeCardFooterProps,
  type NativeCardHeaderProps,
  type NativeCardProps,
  type NativeCardTitleProps,
} from "@prism-system/native-core";
import { Pressable, Text, View } from "react-native";

import { tint, withAlpha } from "../internal/color.js";
import { focusRing } from "../internal/layout.js";
import { typeStyle } from "../internal/typography.js";
import { useFocus } from "../internal/use-focus.js";

export type CardProps = NativeCardProps;
export type CardHeaderProps = NativeCardHeaderProps;
export type CardTitleProps = NativeCardTitleProps;
export type CardDescriptionProps = NativeCardDescriptionProps;
export type CardContentProps = NativeCardContentProps;
export type CardFooterProps = NativeCardFooterProps;

const useStyles = createStyles(({ colors, tokens, direction }) => ({
  root: {
    direction,
    gap: tokens.spacing.scale[4],
    borderWidth: 1,
    borderRadius: tokens.radius.lg,
    borderColor: withAlpha(colors.border.default, 0.72),
    backgroundColor: colors.surface.raised,
  },
  default: { boxShadow: tokens.shadow.sm },
  interactive: { boxShadow: tokens.shadow.sm },
  muted: { backgroundColor: colors.surface.sunken, borderColor: "transparent" },
  outline: { borderColor: tint(colors.border.strong, 0.34, colors.border.default) },
  elevated: { borderColor: "transparent", boxShadow: tokens.shadow.md },
  pressed: { backgroundColor: colors.surface.sunken, boxShadow: undefined },
  header: { gap: tokens.spacing.scale[1] },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: tokens.spacing.scale[2],
    paddingTop: tokens.spacing.scale[4],
    borderTopWidth: 1,
    borderTopColor: colors.border.default,
  },
}));

const PADDING = { none: 0, sm: 2, md: 4, lg: 6 } as const;

function CardRoot({
  variant = "default",
  padding = "md",
  onPress,
  onFocus,
  onBlur,
  style,
  ...props
}: CardProps) {
  const theme = usePrismTheme();
  const styles = useStyles();
  const { focused, focusProps } = useFocus({ onFocus, onBlur });
  const base = [
    styles.root,
    styles[variant],
    { padding: theme.tokens.spacing.scale[PADDING[padding]] },
  ];
  if (variant !== "interactive") {
    return <View {...props} style={[base, style]} />;
  }
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      {...focusProps}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && styles.pressed, focused && focusRing(theme), style]}
    />
  );
}

function CardHeader({ style, ...props }: CardHeaderProps) {
  return <View {...props} style={[useStyles().header, style]} />;
}

function CardTitle({ style, ...props }: CardTitleProps) {
  const theme = usePrismTheme();
  return (
    <Text
      accessibilityRole="header"
      {...props}
      style={[typeStyle(theme, { family: "display", size: "lg", weight: "semibold" }), style]}
    />
  );
}

function CardDescription({ style, ...props }: CardDescriptionProps) {
  const theme = usePrismTheme();
  return (
    <Text
      {...props}
      style={[typeStyle(theme, { size: "sm", color: theme.colors.text.secondary }), style]}
    />
  );
}

function CardContent(props: CardContentProps) {
  return <View {...props} />;
}

function CardFooter({ style, ...props }: CardFooterProps) {
  return <View {...props} style={[useStyles().footer, style]} />;
}

export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Content: CardContent,
  Footer: CardFooter,
});
