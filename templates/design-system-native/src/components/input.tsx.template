import {
  useFieldControl,
  usePrismTheme,
  type NativeInputProps,
  type NativeTextareaProps,
  type NativeTheme,
} from "@prism-system/native-core";
import type { ReactNode } from "react";
import {
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { CONTROL_HEIGHT, DISABLED_OPACITY } from "../internal/layout.js";
import { typeStyle } from "../internal/typography.js";
import { useFocus } from "../internal/use-focus.js";

export type InputProps = NativeInputProps;
export type TextareaProps = NativeTextareaProps;

type ControlSize = "sm" | "md" | "lg";

const TEXT_SIZE = { sm: "sm", md: "md", lg: "lg" } as const;
const PADDING = { sm: 2, md: 3, lg: 4 } as const;

function shellStyle(
  { colors, tokens, direction }: NativeTheme,
  {
    size,
    focused,
    invalid,
    disabled,
  }: Record<"focused" | "invalid" | "disabled", boolean> & {
    size: ControlSize;
  },
): ViewStyle {
  const border = invalid
    ? colors.status.danger
    : focused
      ? colors.border.focus
      : colors.border.strong;
  return {
    direction,
    flexDirection: "row",
    minHeight: CONTROL_HEIGHT[size],
    borderRadius: tokens.radius.sm,
    borderWidth: 1,
    borderColor: border,
    backgroundColor: colors.surface.raised,
    // The ring is drawn outside, so focusing never moves the content.
    ...(focused && { boxShadow: `0 0 0 1px ${border}` }),
    ...(disabled && { opacity: DISABLED_OPACITY, backgroundColor: colors.surface.sunken }),
  };
}

interface TextControlProps extends Omit<InputProps, "size" | "ref"> {
  ref?: InputProps["ref"];
  size: ControlSize;
  multiline?: boolean;
  inputStyle?: StyleProp<TextStyle>;
  scrollEnabled?: boolean;
  end?: ReactNode;
  textInputProps?: TextInputProps;
}

/** The text control behind Input, Textarea, and NumberField. */
export function TextControl({
  size,
  invalid,
  disabled,
  required,
  startAdornment,
  endAdornment,
  end,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  multiline = false,
  inputStyle,
  style,
  ...props
}: TextControlProps) {
  const theme = usePrismTheme();
  const { colors, tokens, scheme } = theme;
  const field = useFieldControl({
    disabled,
    required,
    invalid,
    accessibilityLabel,
    accessibilityHint,
  });
  const { focused, focusProps } = useFocus(props);
  const { lineHeight, ...text } = typeStyle(theme, { size: TEXT_SIZE[size] });
  // Unlike a text, a field takes the side literally on both platforms.
  const type: TextStyle = { ...text, textAlign: theme.direction === "rtl" ? "right" : "left" };
  const padding = tokens.spacing.scale[PADDING[size]];
  const adornment: ViewStyle = { justifyContent: "center" };

  return (
    <View
      style={[
        shellStyle(theme, { size, focused, invalid: field.invalid, disabled: field.disabled }),
        style,
      ]}
    >
      {startAdornment ? (
        <View style={[adornment, { paddingStart: padding }]}>{startAdornment}</View>
      ) : null}
      <TextInput
        placeholderTextColor={colors.text.muted}
        selectionColor={colors.action.primary}
        keyboardAppearance={scheme}
        {...props}
        {...focusProps}
        multiline={multiline}
        editable={!field.disabled}
        accessibilityLabel={field.accessibilityLabel}
        accessibilityHint={field.accessibilityHint}
        accessibilityState={{ ...accessibilityState, disabled: field.disabled }}
        style={[
          type,
          // A single line is centered by the platform; a line height would shift it on iOS.
          multiline && { lineHeight },
          {
            flex: 1,
            minWidth: 0,
            paddingHorizontal: padding,
            paddingVertical: tokens.spacing.scale[2],
          },
          inputStyle,
        ]}
      />
      {endAdornment ? (
        <View style={[adornment, { paddingEnd: padding }]}>{endAdornment}</View>
      ) : null}
      {end}
    </View>
  );
}

export function Input({ size = "md", ...props }: InputProps) {
  return <TextControl size={size} {...props} />;
}

/** Visible lines of a Textarea when `numberOfLines` is not given. */
const DEFAULT_LINES = 3;

/**
 * With `autoResize` the field grows with its text and the page scrolls; without
 * it the height stays at `numberOfLines` and the text scrolls inside.
 */
export function Textarea({
  size = "md",
  autoResize = false,
  numberOfLines = DEFAULT_LINES,
  ...props
}: TextareaProps) {
  const theme = usePrismTheme();
  const { lineHeight = 0 } = typeStyle(theme, { size: TEXT_SIZE[size] });
  const height = numberOfLines * lineHeight + theme.tokens.spacing.scale[2] * 2;
  return (
    <TextControl
      size={size}
      {...props}
      multiline
      scrollEnabled={!autoResize}
      inputStyle={[{ textAlignVertical: "top" }, autoResize ? { minHeight: height } : { height }]}
    />
  );
}
