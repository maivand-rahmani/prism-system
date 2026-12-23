import { useControllableState } from "@prism-system/contract/react";
import {
  createStyles,
  usePrismTheme,
  type NativeTabsContentProps,
  type NativeTabsListProps,
  type NativeTabsProps,
  type NativeTabsTriggerProps,
} from "@prism-system/native-core";
import { Pressable, ScrollView, View } from "react-native";

import { DISABLED_OPACITY, TOUCH_TARGET, focusRing } from "../internal/layout.js";
import { createRequiredContext } from "../internal/required-context.js";
import { SlottedText } from "../internal/slotted-text.js";
import { typeStyle } from "../internal/typography.js";
import { useFocus } from "../internal/use-focus.js";

export type TabsProps = NativeTabsProps;
export type TabsListProps = NativeTabsListProps;
export type TabsTriggerProps = NativeTabsTriggerProps;
export type TabsContentProps = NativeTabsContentProps;

interface TabsContextValue {
  value: string | undefined;
  select: (value: string) => void;
  vertical: boolean;
}

const [TabsProvider, useTabs] = createRequiredContext<TabsContextValue>(
  "Tabs parts must be used inside Tabs.",
);

const useStyles = createStyles(({ colors, tokens, direction }) => ({
  root: { direction, gap: tokens.spacing.scale[4] },
  list: { gap: tokens.spacing.scale[1], borderColor: colors.border.default },
  underlined: { flexGrow: 1, borderBottomWidth: 1 },
  trigger: {
    minHeight: TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.scale[3],
    paddingVertical: tokens.spacing.scale[1],
    borderColor: "transparent",
  },
  active: { borderColor: colors.action.primary },
}));

function TabsRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  orientation = "horizontal",
  style,
  ...props
}: TabsProps) {
  const [value, select] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });
  return (
    <TabsProvider value={{ value, select, vertical: orientation === "vertical" }}>
      <View {...props} style={[useStyles().root, style]} />
    </TabsProvider>
  );
}

/** A horizontal list scrolls sideways when the tabs, or enlarged text, do not fit. */
function TabsList({ style, ...props }: TabsListProps) {
  const styles = useStyles();
  const { vertical } = useTabs();
  const list = (
    <View
      accessibilityRole="tablist"
      {...props}
      style={[
        styles.list,
        { flexDirection: vertical ? "column" : "row" },
        !vertical && styles.underlined,
        style,
      ]}
    />
  );
  return vertical ? (
    list
  ) : (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      {list}
    </ScrollView>
  );
}

function TabsTrigger({
  value,
  disabled = false,
  accessibilityState,
  children,
  style,
  ...props
}: TabsTriggerProps) {
  const theme = usePrismTheme();
  const styles = useStyles();
  const tabs = useTabs();
  const { focused, focusProps } = useFocus(props);
  const selected = tabs.value === value;
  return (
    <Pressable
      {...props}
      {...focusProps}
      accessibilityRole="tab"
      accessibilityState={{ ...accessibilityState, selected, disabled }}
      disabled={disabled}
      onPress={() => tabs.select(value)}
      style={({ pressed }) => [
        styles.trigger,
        tabs.vertical ? { borderStartWidth: 2 } : { borderBottomWidth: 2 },
        selected && styles.active,
        pressed && !selected && { opacity: 0.6 },
        disabled && { opacity: DISABLED_OPACITY },
        focused && focusRing(theme),
        style,
      ]}
    >
      <SlottedText
        style={typeStyle(theme, {
          size: "sm",
          weight: selected ? "semibold" : "medium",
          color: selected ? theme.colors.action.secondaryText : theme.colors.text.secondary,
        })}
      >
        {children}
      </SlottedText>
    </Pressable>
  );
}

/** Only the selected panel is mounted. */
function TabsContent({ value, ...props }: TabsContentProps) {
  return useTabs().value === value ? <View {...props} /> : null;
}

export const Tabs = Object.assign(TabsRoot, {
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
});
