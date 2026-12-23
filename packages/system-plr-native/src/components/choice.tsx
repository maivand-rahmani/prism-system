import { useControllableState } from "@prism-system/contract/react";
import {
  motionDuration,
  toEasingFunction,
  useFieldControl,
  usePrismTheme,
  type NativeCheckboxProps,
  type NativeRadioGroupItemProps,
  type NativeRadioGroupProps,
  type NativeSwitchProps,
  type NativeTheme,
} from "@prism-system/native-core";
import { useEffect, useRef, type ReactNode } from "react";
import {
  Animated,
  Pressable,
  View,
  type AccessibilityState,
  type PressableProps,
  type ViewStyle,
} from "react-native";

import { Glyph } from "../internal/glyph.js";
import { DISABLED_OPACITY, TOUCH_TARGET, focusRing } from "../internal/layout.js";
import { createRequiredContext } from "../internal/required-context.js";
import { SlottedText } from "../internal/slotted-text.js";
import { typeStyle } from "../internal/typography.js";
import { useFocus } from "../internal/use-focus.js";

export type CheckboxProps = NativeCheckboxProps;
export type RadioGroupProps = NativeRadioGroupProps;
export type RadioGroupItemProps = NativeRadioGroupItemProps;
export type SwitchProps = NativeSwitchProps;

const MARK_SIZE = { sm: 18, md: 22, lg: 26 } as const;
const TEXT_SIZE = { sm: "sm", md: "md", lg: "lg" } as const;

interface ChoiceRowProps extends Omit<PressableProps, "children" | "style"> {
  role: "checkbox" | "radio" | "switch";
  checked: NonNullable<AccessibilityState["checked"]>;
  disabled: boolean;
  size: keyof typeof MARK_SIZE;
  /** The control itself; it sits before the label, or after it for a switch. */
  mark: (pressed: boolean) => ReactNode;
  markAtEnd?: boolean;
  label?: ReactNode;
  style?: CheckboxProps["style"];
}

/** One press target for a mark and its label, at least 44 dp high. */
function ChoiceRow({
  role,
  checked,
  disabled,
  size,
  mark,
  markAtEnd = false,
  label,
  accessibilityState,
  style,
  ...props
}: ChoiceRowProps) {
  const theme = usePrismTheme();
  const { focused, focusProps } = useFocus(props);
  const hasLabel = label !== undefined && label !== null;
  const layout: ViewStyle = {
    direction: theme.direction,
    flexDirection: markAtEnd ? "row-reverse" : "row",
    alignItems: "center",
    alignSelf: hasLabel ? "stretch" : "flex-start",
    justifyContent: hasLabel ? (markAtEnd ? "space-between" : "flex-start") : "center",
    gap: theme.tokens.spacing.semantic.inline,
    minHeight: TOUCH_TARGET,
    minWidth: TOUCH_TARGET,
    paddingVertical: theme.tokens.spacing.scale[1],
    borderRadius: theme.tokens.radius.sm,
    opacity: disabled ? DISABLED_OPACITY : 1,
  };
  return (
    <Pressable
      {...props}
      {...focusProps}
      accessibilityRole={role}
      accessibilityState={{ ...accessibilityState, checked, disabled }}
      disabled={disabled}
      style={[layout, focused && focusRing(theme), style]}
    >
      {({ pressed }) => (
        <>
          {mark(pressed)}
          {hasLabel ? (
            <View style={{ flexShrink: 1 }}>
              <SlottedText style={typeStyle(theme, { size: TEXT_SIZE[size] })}>{label}</SlottedText>
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

function markStyle(
  { colors }: NativeTheme,
  { filled, invalid, pressed }: Record<"filled" | "invalid" | "pressed", boolean>,
): ViewStyle {
  return {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: filled ? 0 : 1.5,
    borderColor: invalid ? colors.status.danger : colors.border.strong,
    backgroundColor: filled
      ? invalid
        ? colors.status.danger
        : (colors.accent?.forest ?? colors.action.primary)
      : pressed
        ? colors.surface.sunken
        : colors.surface.raised,
  };
}

export function Checkbox({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  size = "md",
  disabled,
  required,
  invalid,
  accessibilityLabel,
  accessibilityHint,
  children,
  ...props
}: CheckboxProps) {
  const theme = usePrismTheme();
  const [checked = false, setChecked] = useControllableState({
    prop: checkedProp,
    defaultProp: defaultChecked,
    onChange: onCheckedChange,
  });
  const field = useFieldControl({
    disabled,
    required,
    invalid,
    accessibilityLabel,
    accessibilityHint,
  });
  const mark = MARK_SIZE[size];
  return (
    <ChoiceRow
      {...props}
      role="checkbox"
      checked={checked === "indeterminate" ? "mixed" : checked}
      disabled={field.disabled}
      // A visible label already names the control.
      accessibilityLabel={children ? accessibilityLabel : field.accessibilityLabel}
      accessibilityHint={field.accessibilityHint}
      size={size}
      label={children}
      onPress={() => setChecked(checked !== true)}
      mark={(pressed) => (
        <View
          style={[
            { width: mark, height: mark, borderRadius: mark * 0.28 },
            markStyle(theme, { filled: checked !== false, invalid: field.invalid, pressed }),
          ]}
        >
          {checked === false ? null : (
            <Glyph
              name={checked === "indeterminate" ? "minus" : "check"}
              color={theme.colors.action.primaryText}
              size={mark * 0.75}
            />
          )}
        </View>
      )}
    />
  );
}

interface RadioContextValue {
  value: string | undefined;
  select: (value: string) => void;
  disabled: boolean;
  invalid: boolean;
}

const [RadioProvider, useRadioGroup] = createRequiredContext<RadioContextValue>(
  "RadioGroup.Item must be used inside RadioGroup.",
);

function RadioGroupRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  required,
  disabled,
  orientation = "vertical",
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}: RadioGroupProps) {
  const { tokens, direction } = usePrismTheme();
  const [value, select] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });
  const field = useFieldControl({ disabled, required, accessibilityLabel, accessibilityHint });
  return (
    <RadioProvider value={{ value, select, disabled: field.disabled, invalid: field.invalid }}>
      <View
        accessibilityRole="radiogroup"
        {...props}
        accessibilityLabel={field.accessibilityLabel}
        accessibilityHint={field.accessibilityHint}
        style={[
          orientation === "horizontal"
            ? { flexDirection: "row", flexWrap: "wrap", columnGap: tokens.spacing.scale[6] }
            : { gap: tokens.spacing.scale[1] },
          { direction },
          style,
        ]}
      />
    </RadioProvider>
  );
}

function RadioGroupItem({
  value,
  disabled = false,
  textValue: _textValue,
  children,
  ...props
}: RadioGroupItemProps) {
  const theme = usePrismTheme();
  const group = useRadioGroup();
  const checked = group.value === value;
  const mark = MARK_SIZE.md;
  return (
    <ChoiceRow
      {...props}
      role="radio"
      checked={checked}
      disabled={disabled || group.disabled}
      size="md"
      label={children}
      onPress={() => group.select(value)}
      mark={(pressed) => (
        <View
          style={[
            { width: mark, height: mark, borderRadius: theme.tokens.radius.full },
            markStyle(theme, { filled: checked, invalid: group.invalid, pressed }),
          ]}
        >
          {checked ? (
            <View
              style={{
                width: mark * 0.4,
                height: mark * 0.4,
                borderRadius: theme.tokens.radius.full,
                backgroundColor: theme.colors.action.primaryText,
              }}
            />
          ) : null}
        </View>
      )}
    />
  );
}

export const RadioGroup = Object.assign(RadioGroupRoot, { Item: RadioGroupItem });

const TRACK = {
  sm: { width: 40, height: 24 },
  md: { width: 48, height: 28 },
  lg: { width: 56, height: 32 },
} as const;
const THUMB_INSET = 3;

export function Switch({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  size = "md",
  disabled,
  required,
  invalid,
  accessibilityLabel,
  accessibilityHint,
  children,
  ...props
}: SwitchProps) {
  const theme = usePrismTheme();
  const { colors, tokens, direction } = theme;
  const [checked = false, setChecked] = useControllableState<boolean>({
    prop: checkedProp,
    defaultProp: defaultChecked,
    onChange: onCheckedChange,
  });
  const field = useFieldControl({
    disabled,
    required,
    invalid,
    accessibilityLabel,
    accessibilityHint,
  });
  const position = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const duration = motionDuration(theme, "normal");
  const easing = tokens.motion.easing.standard;
  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: checked ? 1 : 0,
      duration,
      easing: toEasingFunction(easing),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [checked, position, duration, easing]);

  const track = TRACK[size];
  const thumb = track.height - THUMB_INSET * 2;
  const travel = track.width - track.height;
  return (
    <ChoiceRow
      {...props}
      role="switch"
      checked={checked}
      disabled={field.disabled}
      accessibilityLabel={children ? accessibilityLabel : field.accessibilityLabel}
      accessibilityHint={field.accessibilityHint}
      size={size}
      label={children}
      markAtEnd
      onPress={() => setChecked(!checked)}
      mark={() => (
        <View
          style={{
            ...track,
            flexShrink: 0,
            padding: THUMB_INSET,
            borderRadius: tokens.radius.full,
            backgroundColor: checked
              ? (colors.accent?.forest ?? colors.action.primary)
              : colors.border.strong,
            ...(field.invalid && { boxShadow: `0 0 0 2px ${colors.status.danger}` }),
          }}
        >
          <Animated.View
            style={{
              width: thumb,
              height: thumb,
              borderRadius: tokens.radius.full,
              backgroundColor: checked ? colors.action.primaryText : colors.surface.raised,
              boxShadow: tokens.shadow.sm,
              transform: [
                {
                  translateX: position.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, direction === "rtl" ? -travel : travel],
                  }),
                },
              ],
            }}
          />
        </View>
      )}
    />
  );
}
