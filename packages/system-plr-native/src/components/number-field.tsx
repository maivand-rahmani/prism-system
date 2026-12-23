import { useControllableState } from "@prism-system/contract/react";
import {
  clampNumber,
  parseNumberText,
  snapNumber,
  useField,
  usePrismTheme,
  type NativeNumberFieldProps,
} from "@prism-system/native-core";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";

import { Glyph } from "../internal/glyph.js";
import { TOUCH_TARGET } from "../internal/layout.js";
import { TextControl } from "./input.js";

export type NumberFieldProps = NativeNumberFieldProps;

const format = (value: number | null) => (value === null ? "" : String(value));

/** iOS keypads have no minus sign, so negative ranges get the full punctuation board. */
function keyboardFor(allowsNegative: boolean, step: number) {
  if (allowsNegative) return Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric";
  return Number.isInteger(step) ? "number-pad" : "decimal-pad";
}

export function NumberField({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  size = "md",
  disabled,
  incrementLabel = "Increase",
  decrementLabel = "Decrease",
  onFocus,
  onBlur,
  ...props
}: NumberFieldProps) {
  const field = useField();
  const [value = null, setValue] = useControllableState<number | null>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });
  /** What the person is typing; `null` while the field shows the value itself. */
  const [draft, setDraft] = useState<string | null>(null);
  // An unbounded field has no grid origin, so its step grid starts at zero.
  const range = { min: Number.isFinite(min) ? min : undefined, max, step };
  const blocked = Boolean(disabled || field?.disabled);

  const type = (text: string) => {
    setDraft(text);
    const typed = parseNumberText(text);
    if (text.trim() === "") setValue(null);
    else if (typed !== null && clampNumber(typed, range) === typed) setValue(typed);
  };
  const finish = () => {
    if (draft === null) return;
    const typed = parseNumberText(draft);
    if (typed !== null) setValue(snapNumber(typed, range));
    setDraft(null);
  };
  const stepBy = (sign: 1 | -1) => {
    const typed = draft === null ? value : (parseNumberText(draft) ?? value);
    // The first press on an empty field starts from the lowest value, or zero.
    const next = typed === null ? clampNumber(range.min ?? 0, range) : typed + sign * step;
    setDraft(null);
    setValue(snapNumber(next, range));
  };

  return (
    <TextControl
      {...props}
      size={size}
      disabled={disabled}
      value={draft ?? format(value)}
      onChangeText={type}
      onFocus={onFocus}
      onBlur={(event) => {
        finish();
        onBlur?.(event);
      }}
      keyboardType={keyboardFor(min < 0, step)}
      end={
        <>
          <StepButton
            glyph="minus"
            label={decrementLabel}
            disabled={blocked || (value !== null && value <= min)}
            onPress={() => stepBy(-1)}
          />
          <StepButton
            glyph="plus"
            label={incrementLabel}
            disabled={blocked || (value !== null && value >= max)}
            onPress={() => stepBy(1)}
          />
        </>
      }
    />
  );
}

function StepButton({
  glyph,
  label,
  disabled,
  onPress,
}: {
  glyph: "minus" | "plus";
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = usePrismTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TOUCH_TARGET,
        alignItems: "center",
        justifyContent: "center",
        borderStartWidth: 1,
        borderColor: colors.border.default,
        backgroundColor: pressed ? colors.surface.sunken : undefined,
      })}
    >
      <View style={{ opacity: disabled ? 0.35 : 1 }}>
        <Glyph name={glyph} color={colors.text.primary} size={18} />
      </View>
    </Pressable>
  );
}
