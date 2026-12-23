import { resolveTextStyle, usePrismTheme, type NativeTheme } from "@prism-system/native-core";
import { Pressable, Text, View, type ViewProps, type ViewStyle } from "react-native";
import { DEFAULT_STATUS_LABELS, STATUS_MARKS, describeDay } from "./week-streak.shared";
import type {
  WeekStreakDay,
  WeekStreakSharedProps,
  WeekStreakSize,
  WeekStreakStatus,
} from "./week-streak.types";

export interface WeekStreakProps
  extends WeekStreakSharedProps, Omit<ViewProps, "children" | "accessibilityLabel"> {}

const MIN_TOUCH_TARGET = 44;

function markColors({ colors }: NativeTheme, status: WeekStreakStatus) {
  switch (status) {
    case "done":
      return {
        border: colors.action.primary,
        fill: colors.action.primary,
        text: colors.action.primaryText,
      };
    case "missed":
      return { border: colors.status.danger, fill: undefined, text: colors.status.danger };
    default:
      return { border: colors.border.strong, fill: undefined, text: colors.text.primary };
  }
}

function DayContent({ day, size }: { day: WeekStreakDay; size: WeekStreakSize }) {
  const theme = usePrismTheme();
  const { colors, tokens } = theme;
  const mark = markColors(theme, day.status);
  const markSize = tokens.spacing.scale[size === "sm" ? 6 : 8];
  const textSize = size === "sm" ? "xs" : "sm";
  return (
    <>
      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          // A minimum, not a fixed size, so enlarged text is never clipped.
          minWidth: markSize,
          minHeight: markSize,
          borderWidth: 1,
          borderStyle: day.status === "rest" ? "dashed" : "solid",
          borderColor: mark.border,
          borderRadius: tokens.radius.full,
          backgroundColor: mark.fill,
        }}
      >
        <Text
          style={[
            resolveTextStyle(
              tokens,
              { size: textSize, weight: "semibold", leading: "tight" },
              theme,
            ),
            { color: mark.text },
          ]}
        >
          {STATUS_MARKS[day.status]}
        </Text>
      </View>
      <Text
        style={[
          resolveTextStyle(
            tokens,
            { size: textSize, weight: day.current ? "bold" : "normal", leading: "tight" },
            theme,
          ),
          {
            color: colors.text.primary,
            textDecorationLine: day.current ? "underline" : "none",
          },
        ]}
      >
        {day.label}
      </Text>
    </>
  );
}

export function WeekStreak({
  label,
  days,
  variant = "plain",
  size = "md",
  onDaySelect,
  statusLabels = DEFAULT_STATUS_LABELS,
  style,
  ...props
}: WeekStreakProps) {
  const { colors, tokens, direction } = usePrismTheme();
  const card: ViewStyle = {
    padding: tokens.spacing.scale[4],
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: tokens.radius.lg,
    backgroundColor: colors.surface.raised,
  };
  const target: ViewStyle = {
    flex: 1,
    alignItems: "center",
    gap: tokens.spacing.scale[1],
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: tokens.spacing.scale[1],
    borderRadius: tokens.radius.md,
  };
  return (
    <View
      {...props}
      role="list"
      accessibilityLabel={label}
      style={[
        { direction, flexDirection: "row", gap: tokens.spacing.scale[1] },
        variant === "card" && card,
        style,
      ]}
    >
      {days.map((day) =>
        onDaySelect ? (
          <Pressable
            key={day.id}
            accessibilityRole="button"
            accessibilityLabel={describeDay(day, statusLabels)}
            accessibilityState={{ selected: day.current === true }}
            onPress={() => onDaySelect(day)}
            style={({ pressed }) => [target, pressed && { backgroundColor: colors.surface.sunken }]}
          >
            <DayContent day={day} size={size} />
          </Pressable>
        ) : (
          <View
            key={day.id}
            accessible
            role="listitem"
            accessibilityLabel={describeDay(day, statusLabels)}
            style={target}
          >
            <DayContent day={day} size={size} />
          </View>
        ),
      )}
    </View>
  );
}
