import { useControllableState, useDisclosure } from "@prism-system/contract/react";
import {
  createStyles,
  isPlainText,
  textContent,
  useFieldControl,
  usePrismTheme,
  type FieldControlState,
  type NativeSelectContentProps,
  type NativeSelectGroupProps,
  type NativeSelectItemProps,
  type NativeSelectLabelProps,
  type NativeSelectProps,
  type NativeSelectSeparatorProps,
  type NativeSelectTriggerProps,
  type NativeSelectValueProps,
} from "@prism-system/native-core";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Glyph } from "../internal/glyph.js";
import {
  CONTROL_HEIGHT,
  DISABLED_OPACITY,
  SMALL_HIT_SLOP,
  TOUCH_TARGET,
  focusRing,
} from "../internal/layout.js";
import { OverlaySurface } from "../internal/overlay-surface.js";
import { createRequiredContext } from "../internal/required-context.js";
import { SlottedText } from "../internal/slotted-text.js";
import { typeStyle } from "../internal/typography.js";
import { useFocus } from "../internal/use-focus.js";

export type SelectProps = NativeSelectProps;
export type SelectTriggerProps = NativeSelectTriggerProps;
export type SelectValueProps = NativeSelectValueProps;
export type SelectContentProps = NativeSelectContentProps;
export type SelectGroupProps = NativeSelectGroupProps;
export type SelectLabelProps = NativeSelectLabelProps;
export type SelectItemProps = NativeSelectItemProps;
export type SelectSeparatorProps = NativeSelectSeparatorProps;

interface SelectContextValue {
  value: string | undefined;
  /** Text of the selected option, known even while the sheet is closed. */
  selectedText: string | undefined;
  placeholder: ReactNode;
  field: FieldControlState;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  select: (value: string) => void;
  registerOption: (value: string, text: string | null) => void;
}

const [SelectProvider, useSelect] = createRequiredContext<SelectContextValue>(
  "Select parts must be used inside Select.",
);

const useStyles = createStyles(({ colors, tokens, direction }) => ({
  trigger: {
    direction,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.scale[2],
    paddingHorizontal: tokens.spacing.scale[3],
    paddingVertical: tokens.spacing.scale[2],
    borderRadius: tokens.radius.sm,
    borderWidth: 1,
    backgroundColor: colors.surface.raised,
  },
  title: {
    paddingHorizontal: tokens.spacing.semantic.inset,
    paddingTop: tokens.spacing.scale[4],
    paddingBottom: tokens.spacing.scale[3],
  },
  list: { flexGrow: 0 },
  listContent: {
    paddingHorizontal: tokens.spacing.scale[2],
    paddingBottom: tokens.spacing.scale[3],
  },
  option: {
    direction,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.scale[3],
    minHeight: TOUCH_TARGET + 4,
    paddingHorizontal: tokens.spacing.scale[3],
    paddingVertical: tokens.spacing.scale[2],
    borderRadius: tokens.radius.sm,
  },
  label: {
    paddingHorizontal: tokens.spacing.scale[3],
    paddingTop: tokens.spacing.scale[3],
    paddingBottom: tokens.spacing.scale[1],
  },
  separator: {
    height: 1,
    marginVertical: tokens.spacing.scale[2],
    marginHorizontal: tokens.spacing.scale[3],
    backgroundColor: colors.border.default,
  },
}));

function SelectRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  required,
  invalid,
  placeholder,
  children,
}: SelectProps) {
  const [value, setValue] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });
  const { isOpen, setOpen } = useDisclosure({ open, defaultOpen, onOpenChange });
  const field = useFieldControl({ disabled, required, invalid });
  const [texts, setTexts] = useState<ReadonlyMap<string, string>>(new Map());
  const registerOption = useCallback((option: string, text: string | null) => {
    setTexts((current) => {
      const next = new Map(current);
      if (text === null) next.delete(option);
      else next.set(option, text);
      return next;
    });
  }, []);
  const select = (next: string) => {
    setValue(next);
    setOpen(false);
  };
  return (
    <SelectProvider
      value={{
        value,
        selectedText: value === undefined ? undefined : texts.get(value),
        placeholder,
        field,
        isOpen: isOpen && !field.disabled,
        setOpen,
        select,
        registerOption,
      }}
    >
      {children}
    </SelectProvider>
  );
}

function SelectTrigger({
  size = "md",
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  onPress,
  children,
  style,
  ...props
}: SelectTriggerProps) {
  const theme = usePrismTheme();
  const { colors } = theme;
  const styles = useStyles();
  const { field, isOpen, setOpen, selectedText, placeholder } = useSelect();
  const { focused, focusProps } = useFocus(props);
  const blocked = disabled || field.disabled;
  const value = selectedText ?? textContent(placeholder);
  return (
    <Pressable
      hitSlop={size === "sm" ? SMALL_HIT_SLOP : undefined}
      {...props}
      {...focusProps}
      accessibilityRole="combobox"
      accessibilityLabel={accessibilityLabel ?? field.accessibilityLabel}
      accessibilityHint={accessibilityHint ?? field.accessibilityHint}
      accessibilityValue={value ? { text: value } : undefined}
      accessibilityState={{ ...accessibilityState, disabled: blocked, expanded: isOpen }}
      disabled={blocked}
      onPress={(event) => {
        onPress?.(event);
        setOpen(true);
      }}
      style={({ pressed }) => [
        styles.trigger,
        {
          minHeight: CONTROL_HEIGHT[size],
          borderColor: field.invalid
            ? colors.status.danger
            : isOpen
              ? colors.border.focus
              : colors.border.strong,
          opacity: blocked ? DISABLED_OPACITY : 1,
        },
        pressed && { backgroundColor: colors.surface.sunken },
        focused && focusRing(theme),
        style,
      ]}
    >
      <View style={{ flexShrink: 1 }}>{children ?? <SelectValue />}</View>
      <Glyph name="chevron-down" color={colors.text.secondary} />
    </Pressable>
  );
}

function SelectValue({ placeholder }: SelectValueProps) {
  const theme = usePrismTheme();
  const select = useSelect();
  const { selectedText } = select;
  const color = selectedText === undefined ? theme.colors.text.muted : theme.colors.text.primary;
  return (
    <SlottedText style={typeStyle(theme, { color })}>
      {selectedText ?? placeholder ?? select.placeholder}
    </SlottedText>
  );
}

/**
 * The option sheet. While it is closed its options are still rendered, but only
 * to report their text, so the trigger can show the selected one.
 */
function SelectContent({ title, children, style, ...props }: SelectContentProps) {
  const theme = usePrismTheme();
  const styles = useStyles();
  const { isOpen, setOpen } = useSelect();
  return (
    <>
      <View style={{ display: "none" }}>
        <CollectingProvider value={true}>{children}</CollectingProvider>
      </View>
      <OverlaySurface
        presentation="sheet"
        dismissable
        open={isOpen}
        onClose={() => setOpen(false)}
        header={
          <Text
            accessibilityRole="header"
            style={[
              typeStyle(theme, { family: "display", size: "lg", weight: "semibold" }),
              styles.title,
            ]}
          >
            {title}
          </Text>
        }
      >
        <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
          <CollectingProvider value={false}>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={title}
              {...props}
              style={style}
            >
              {children}
            </View>
          </CollectingProvider>
        </ScrollView>
      </OverlaySurface>
    </>
  );
}

/** `true` in the hidden copy that only reports option texts. */
const [CollectingProvider, useCollecting] = createRequiredContext<boolean>(
  "Select options must be used inside Select.Content.",
);

function SelectItem({ value, textValue, children, ...props }: SelectItemProps) {
  const { registerOption } = useSelect();
  const collecting = useCollecting();
  const text = textValue ?? (textContent(children) || value);
  useEffect(() => {
    if (!collecting) return;
    registerOption(value, text);
    return () => registerOption(value, null);
  }, [collecting, registerOption, value, text]);
  return collecting ? null : (
    <SelectOption value={value} {...props}>
      {children ?? text}
    </SelectOption>
  );
}

function SelectOption({
  value,
  disabled = false,
  accessibilityState,
  children,
  style,
  ...props
}: SelectItemProps) {
  const theme = usePrismTheme();
  const { colors } = theme;
  const styles = useStyles();
  const { value: selected, select } = useSelect();
  const { focused, focusProps } = useFocus(props);
  const checked = selected === value;
  return (
    <Pressable
      {...props}
      {...focusProps}
      accessibilityRole="radio"
      accessibilityState={{ ...accessibilityState, checked, disabled }}
      disabled={disabled}
      onPress={() => select(value)}
      style={({ pressed }) => [
        styles.option,
        checked && { backgroundColor: colors.action.secondary },
        pressed && { backgroundColor: colors.surface.sunken },
        disabled && { opacity: DISABLED_OPACITY },
        focused && focusRing(theme),
        style,
      ]}
    >
      <View style={{ flexShrink: 1 }}>
        {isPlainText(children) ? (
          <Text
            style={typeStyle(theme, {
              weight: checked ? "semibold" : "normal",
              color: checked ? colors.action.secondaryText : colors.text.primary,
            })}
          >
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
      {checked ? <Glyph name="check" color={colors.action.secondaryText} /> : null}
    </Pressable>
  );
}

function SelectGroup(props: SelectGroupProps) {
  return <View {...props} />;
}

function SelectLabel({ style, ...props }: SelectLabelProps) {
  const theme = usePrismTheme();
  return (
    <Text
      accessibilityRole="header"
      {...props}
      style={[
        typeStyle(theme, { size: "xs", weight: "semibold", color: theme.colors.text.muted }),
        useStyles().label,
        style,
      ]}
    />
  );
}

function SelectSeparator({ style, ...props }: SelectSeparatorProps) {
  return <View aria-hidden {...props} style={[useStyles().separator, style]} />;
}

export const Select = Object.assign(SelectRoot, {
  Trigger: SelectTrigger,
  Value: SelectValue,
  Content: SelectContent,
  Group: SelectGroup,
  Label: SelectLabel,
  Item: SelectItem,
  Separator: SelectSeparator,
});
