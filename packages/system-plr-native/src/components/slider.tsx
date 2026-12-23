import {
  useFieldControl,
  usePrismTheme,
  useSlider,
  type NativeSliderProps,
} from "@prism-system/native-core";
import { Pressable, View } from "react-native";

import { withAlpha } from "../internal/color.js";
import { DISABLED_OPACITY, TOUCH_TARGET } from "../internal/layout.js";

export type SliderProps = NativeSliderProps;

const THUMB = 26;
const TRACK = 6;

export function Slider({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  invalid,
  formatValue = String,
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}: SliderProps) {
  const { colors, tokens, direction } = usePrismTheme();
  const field = useFieldControl({ disabled, invalid, accessibilityLabel, accessibilityHint });
  const { value, ratio, dragging, panHandlers, trackProps, accessibilityProps } = useSlider({
    value: valueProp,
    defaultValue,
    onValueChange,
    onValueCommit,
    min,
    max,
    step,
    disabled: field.disabled,
    direction,
  });
  const ink = field.invalid ? colors.status.danger : colors.action.primary;
  const position = `${ratio * 100}%` as const;
  // The platforms accept only integers here; other ranges are read from the text.
  const integers = [min, max, value].every(Number.isInteger);

  return (
    <View
      {...props}
      {...panHandlers}
      {...accessibilityProps}
      accessibilityLabel={field.accessibilityLabel}
      accessibilityHint={field.accessibilityHint}
      accessibilityValue={{
        ...(integers && { min, max, now: value }),
        text: formatValue(value),
      }}
      style={[
        // The thumb is centered on the value, so half of it needs room at each end.
        { direction, paddingHorizontal: THUMB / 2 },
        field.disabled && { opacity: DISABLED_OPACITY },
        style,
      ]}
    >
      <Pressable
        testID="slider-track"
        accessible={false}
        hitSlop={{ left: THUMB / 2, right: THUMB / 2 }}
        {...trackProps}
        style={{ minHeight: TOUCH_TARGET, justifyContent: "center" }}
      >
        <View
          pointerEvents="none"
          style={{
            height: TRACK,
            borderRadius: tokens.radius.full,
            backgroundColor: withAlpha(colors.border.strong, 0.45),
          }}
        >
          <View
            style={{
              width: position,
              height: TRACK,
              borderRadius: tokens.radius.full,
              backgroundColor: ink,
            }}
          />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            start: position,
            marginStart: -THUMB / 2,
            width: THUMB,
            height: THUMB,
            borderRadius: tokens.radius.full,
            borderWidth: 2,
            borderColor: ink,
            backgroundColor: colors.surface.raised,
            boxShadow: tokens.shadow.sm,
            transform: [{ scale: dragging ? 1.12 : 1 }],
          }}
        />
      </Pressable>
    </View>
  );
}
