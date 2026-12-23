import {
  FieldProvider,
  createStyles,
  textContent,
  useField,
  useFieldText,
  usePrismTheme,
  type NativeFormFieldControlProps,
  type NativeFormFieldDescriptionProps,
  type NativeFormFieldErrorProps,
  type NativeFormFieldLabelProps,
  type NativeFormFieldProps,
} from "@prism-system/native-core";
import { useEffect } from "react";
import { AccessibilityInfo, Platform, Text, View } from "react-native";

import { typeStyle } from "../internal/typography.js";

export type FormFieldProps = NativeFormFieldProps;
export type FormFieldLabelProps = NativeFormFieldLabelProps;
export type FormFieldControlProps = NativeFormFieldControlProps;
export type FormFieldDescriptionProps = NativeFormFieldDescriptionProps;
export type FormFieldErrorProps = NativeFormFieldErrorProps;

const useStyles = createStyles(({ tokens, direction }) => ({
  root: { direction, gap: tokens.spacing.scale[1] + 2 },
}));

function FormFieldRoot({
  disabled = false,
  required = false,
  invalid = false,
  style,
  ...props
}: FormFieldProps) {
  return (
    <FieldProvider disabled={disabled} required={required} invalid={invalid}>
      <View {...props} style={[useStyles().root, style]} />
    </FieldProvider>
  );
}

/**
 * The control repeats this text as its accessible name. React Native has no
 * `required` state, so the mark is part of the visible text.
 */
function FormFieldLabel({ children, style, ...props }: FormFieldLabelProps) {
  const theme = usePrismTheme();
  const field = useField();
  useFieldText("label", textContent(children));
  return (
    <Text {...props} style={[typeStyle(theme, { size: "sm", weight: "semibold" }), style]}>
      {children}
      {field?.required ? <Text style={{ color: theme.colors.status.danger }}> *</Text> : null}
    </Text>
  );
}

function FormFieldControl({ children }: FormFieldControlProps) {
  return children;
}

function FormFieldDescription({ children, style, ...props }: FormFieldDescriptionProps) {
  const theme = usePrismTheme();
  useFieldText("description", textContent(children));
  return (
    <Text
      {...props}
      style={[typeStyle(theme, { size: "xs", color: theme.colors.text.muted }), style]}
    >
      {children}
    </Text>
  );
}

/** Shown and announced only while the field is invalid. */
function FormFieldError(props: FormFieldErrorProps) {
  return useField()?.invalid ? <VisibleError {...props} /> : null;
}

function VisibleError({ children, style, ...props }: FormFieldErrorProps) {
  const theme = usePrismTheme();
  const message = textContent(children);
  useFieldText("error", message);
  useEffect(() => {
    // Android announces the live region itself; iOS has no live regions.
    if (Platform.OS === "ios" && message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return (
    <Text
      accessibilityLiveRegion="polite"
      {...props}
      style={[
        typeStyle(theme, { size: "xs", weight: "medium", color: theme.colors.status.danger }),
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export const FormField = Object.assign(FormFieldRoot, {
  Label: FormFieldLabel,
  Control: FormFieldControl,
  Description: FormFieldDescription,
  Error: FormFieldError,
});
