import {
  createStyles,
  motionDuration,
  usePrismTheme,
  type NativeAlertDescriptionProps,
  type NativeAlertProps,
  type NativeAlertTitleProps,
  type NativeProgressProps,
  type NativeSkeletonProps,
  type NativeSpinnerProps,
} from "@prism-system/native-core";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Easing, Text, View } from "react-native";

import { tint, withAlpha } from "../internal/color.js";
import { typeStyle } from "../internal/typography.js";

export type AlertVariant = "info" | "success" | "warning" | "danger";
export interface AlertProps extends NativeAlertProps {
  /** Visual meaning. Defaults to `info`. */
  variant?: AlertVariant;
}
export type AlertTitleProps = NativeAlertTitleProps;
export type AlertDescriptionProps = NativeAlertDescriptionProps;
export type ProgressProps = NativeProgressProps;
export type SkeletonProps = NativeSkeletonProps;
export interface SpinnerProps extends NativeSpinnerProps {
  /** Defaults to `md`. */
  size?: "sm" | "md" | "lg";
}

const ALERT_MARK: Record<AlertVariant, string> = {
  info: "i",
  success: "✓",
  warning: "!",
  danger: "×",
};

function AlertRoot({ variant = "info", role = "status", children, style, ...props }: AlertProps) {
  const theme = usePrismTheme();
  const { colors, tokens, direction } = theme;
  const color = colors.status[variant];
  return (
    <View
      role={role}
      accessibilityLiveRegion={role === "alert" ? "assertive" : "polite"}
      {...props}
      style={[
        {
          direction,
          flexDirection: "row",
          alignItems: "flex-start",
          gap: tokens.spacing.scale[3],
          padding: tokens.spacing.scale[4],
          borderRadius: tokens.radius.md,
          borderWidth: 1,
          borderColor: tint(color, 0.4, colors.surface.raised),
          backgroundColor: tint(color, 0.1, colors.surface.raised),
        },
        style,
      ]}
    >
      <View
        aria-hidden
        style={{
          minWidth: 22,
          minHeight: 22,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: tokens.radius.full,
          backgroundColor: color,
        }}
      >
        <Text
          style={typeStyle(theme, {
            size: "xs",
            weight: "bold",
            leading: "tight",
            color: colors.surface.raised,
          })}
        >
          {ALERT_MARK[variant]}
        </Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>{children}</View>
    </View>
  );
}

function AlertTitle({ style, ...props }: AlertTitleProps) {
  return <Text {...props} style={[typeStyle(usePrismTheme(), { weight: "semibold" }), style]} />;
}

function AlertDescription({ style, ...props }: AlertDescriptionProps) {
  const theme = usePrismTheme();
  return (
    <Text
      {...props}
      style={[typeStyle(theme, { size: "sm", color: theme.colors.text.secondary }), style]}
    />
  );
}

export const Alert = Object.assign(AlertRoot, {
  Title: AlertTitle,
  Description: AlertDescription,
});

/** Run a 0..1 loop on the UI thread, or hold still when motion is reduced. */
function useLoop(active: boolean, milliseconds: number, { yoyo = false } = {}) {
  const { reducedMotion } = usePrismTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const running = active && !reducedMotion;
  useEffect(() => {
    if (!running) return;
    progress.setValue(0);
    const to = (toValue: number) =>
      Animated.timing(progress, {
        toValue,
        duration: milliseconds,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const loop = Animated.loop(yoyo ? Animated.sequence([to(1), to(0)]) : to(1));
    loop.start();
    return () => loop.stop();
  }, [running, milliseconds, yoyo, progress]);
  return { progress, running };
}

const PROGRESS_HEIGHT = 8;
const INDETERMINATE_SHARE = 0.4;

export function Progress({ value, max = 100, style, ...props }: ProgressProps) {
  const theme = usePrismTheme();
  const { colors, tokens, direction } = theme;
  const width = useRef(new Animated.Value(0)).current;
  const upper = max > 0 ? max : 100;
  const known = value === undefined || value === null ? null : Math.min(Math.max(value, 0), upper);
  const ratio = known === null ? null : known / upper;
  const { progress, running } = useLoop(ratio === null, 1200);
  const duration = motionDuration(theme, "slow");

  useEffect(() => {
    if (ratio === null) return;
    // Width is a layout property, which the native driver cannot animate.
    const animation = Animated.timing(width, {
      toValue: ratio,
      duration,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [ratio, duration, width]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityState={{ busy: ratio === null }}
      accessibilityValue={
        ratio === null ? undefined : { min: 0, max: 100, now: Math.round(ratio * 100) }
      }
      {...props}
      style={[
        {
          direction,
          height: PROGRESS_HEIGHT,
          alignSelf: "stretch",
          overflow: "hidden",
          borderRadius: tokens.radius.full,
          backgroundColor: withAlpha(colors.border.strong, 0.3),
        },
        style,
      ]}
    >
      {ratio === null ? (
        <Animated.View
          style={{
            width: `${INDETERMINATE_SHARE * 100}%`,
            height: "100%",
            borderRadius: tokens.radius.full,
            backgroundColor: colors.action.primary,
            ...(running && {
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: direction === "rtl" ? ["100%", "-250%"] : ["-100%", "250%"],
                  }),
                },
              ],
            }),
          }}
        />
      ) : (
        <Animated.View
          style={{
            width: width.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
            height: "100%",
            borderRadius: tokens.radius.full,
            backgroundColor: colors.action.primary,
          }}
        />
      )}
    </View>
  );
}

export function Skeleton({ style, ...props }: SkeletonProps) {
  const { colors, tokens } = usePrismTheme();
  const { progress } = useLoop(true, 800, { yoyo: true });
  return (
    <View aria-hidden {...props} style={[{ minHeight: 16, alignSelf: "stretch" }, style]}>
      <Animated.View
        style={{
          flex: 1,
          borderRadius: tokens.radius.sm,
          backgroundColor: withAlpha(colors.border.strong, 0.35),
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }),
        }}
      />
    </View>
  );
}

const useSpinnerStyles = createStyles(() => ({
  root: { alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
}));

const SPINNER_BOX = { sm: 20, md: 28, lg: 40 } as const;

/** The platform's own indicator; it follows the system's motion settings. */
export function Spinner({ label, size = "md", style, ...props }: SpinnerProps) {
  const { colors } = usePrismTheme();
  const box = SPINNER_BOX[size];
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      {...props}
      style={[useSpinnerStyles().root, { minWidth: box, minHeight: box }, style]}
    >
      <ActivityIndicator
        aria-hidden
        size={size === "lg" ? "large" : "small"}
        color={colors.action.primary}
      />
    </View>
  );
}
