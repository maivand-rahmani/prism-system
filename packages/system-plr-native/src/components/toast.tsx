import { useDisclosure } from "@prism-system/contract/react";
import {
  ContentColorProvider,
  createStyles,
  textContent,
  useContentColor,
  useDragToDismiss,
  useOverlayTransition,
  usePrismTheme,
  type NativeToastActionProps,
  type NativeToastCloseProps,
  type NativeToastDescriptionProps,
  type NativeToastProps,
  type NativeToastProviderProps,
  type NativeToastTitleProps,
  type NativeToastViewportProps,
} from "@prism-system/native-core";
import { createContext, useContext, useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Platform, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Glyph } from "../internal/glyph.js";
import { createRequiredContext } from "../internal/required-context.js";
import { typeStyle } from "../internal/typography.js";
import { Button } from "./button.js";

export type ToastProps = NativeToastProps;
export type ToastProviderProps = NativeToastProviderProps;
export type ToastViewportProps = NativeToastViewportProps;
export type ToastTitleProps = NativeToastTitleProps;
export type ToastDescriptionProps = NativeToastDescriptionProps;
export type ToastActionProps = NativeToastActionProps;
export type ToastCloseProps = NativeToastCloseProps;

const DEFAULT_DURATION = 5000;

const DurationContext = createContext<number | null>(DEFAULT_DURATION);
const [CloseProvider, useClose] = createRequiredContext<() => void>(
  "Toast parts must be used inside Toast.",
);

const useStyles = createStyles(({ colors, tokens, direction }) => ({
  viewport: {
    direction,
    position: "absolute",
    start: 0,
    end: 0,
    bottom: 0,
    alignItems: "center",
    gap: tokens.spacing.scale[2],
    zIndex: tokens.layers.toast,
  },
  toast: {
    direction,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: tokens.spacing.scale[3],
    rowGap: tokens.spacing.scale[1],
    width: "100%",
    maxWidth: 480,
    paddingVertical: tokens.spacing.scale[3],
    paddingHorizontal: tokens.spacing.scale[4],
    borderRadius: tokens.radius.md,
    backgroundColor: colors.surface.inverse,
    boxShadow: tokens.shadow.lg,
  },
  alert: { backgroundColor: colors.status.danger },
}));

function ToastProvider({ duration = DEFAULT_DURATION, children }: ToastProviderProps) {
  return <DurationContext.Provider value={duration}>{children}</DurationContext.Provider>;
}

/**
 * Place it last in the screen, above the content. It covers only its toasts, so
 * the rest of the screen stays usable, and it stays inside the safe area.
 */
function ToastViewport({ style, ...props }: ToastViewportProps) {
  const { tokens } = usePrismTheme();
  const { bottom, left, right } = useSafeAreaInsets();
  const gap = tokens.spacing.scale[4];
  return (
    <View
      pointerEvents="box-none"
      {...props}
      style={[
        useStyles().viewport,
        {
          paddingBottom: Math.max(gap, bottom),
          paddingLeft: Math.max(gap, left),
          paddingRight: Math.max(gap, right),
        },
        style,
      ]}
    />
  );
}

/** Time the toast stays, extended on Android by the user's accessibility setting. */
async function readingTime(milliseconds: number): Promise<number> {
  return Platform.OS === "android"
    ? AccessibilityInfo.getRecommendedTimeoutMillis(milliseconds)
    : milliseconds;
}

function ToastRoot({
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  duration: durationProp,
  role = "status",
  children,
  style,
  ...props
}: ToastProps) {
  const styles = useStyles();
  const { colors } = usePrismTheme();
  const isAlert = role === "alert";
  const inherited = useContext(DurationContext);
  const duration = durationProp === undefined ? inherited : durationProp;
  const { isOpen, close } = useDisclosure({ open: openProp, defaultOpen, onOpenChange });
  const { mounted, progress } = useOverlayTransition(isOpen);
  const width = useRef(0);
  const { offset, panHandlers } = useDragToDismiss({
    axis: "sideways",
    size: () => width.current,
    onDismiss: close,
  });
  const message = textContent(children);

  useEffect(() => {
    if (!isOpen || duration === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    void readingTime(duration).then((time) => {
      if (active) timer = setTimeout(close, time);
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, duration, close]);

  useEffect(() => {
    if (!isOpen) return;
    offset.setValue(0);
    // Android announces the live region itself; iOS has no live regions.
    if (Platform.OS === "ios" && message) {
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: role === "status" });
    }
  }, [isOpen, message, role, offset]);

  if (!mounted) return null;
  return (
    <CloseProvider value={close}>
      <Animated.View
        role={role}
        accessibilityLiveRegion={isAlert ? "assertive" : "polite"}
        {...props}
        {...panHandlers}
        onLayout={(event) => {
          width.current = event.nativeEvent.layout.width;
          props.onLayout?.(event);
        }}
        style={[
          styles.toast,
          isAlert && styles.alert,
          {
            opacity: progress,
            transform: [
              { translateX: offset },
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
            ],
          },
          style,
        ]}
      >
        <ContentColorProvider value={isAlert ? colors.surface.raised : colors.text.inverse}>
          {children}
        </ContentColorProvider>
      </Animated.View>
    </CloseProvider>
  );
}

/** The toast is dark in the light theme, so its parts take the ink from it. */
function useInk() {
  const { colors } = usePrismTheme();
  return useContentColor() ?? colors.text.inverse;
}

function ToastTitle({ style, ...props }: ToastTitleProps) {
  const theme = usePrismTheme();
  return (
    <Text
      {...props}
      style={[
        typeStyle(theme, { size: "sm", weight: "semibold", color: useInk() }),
        { flexGrow: 1, flexShrink: 1 },
        style,
      ]}
    />
  );
}

function ToastDescription({ style, ...props }: ToastDescriptionProps) {
  const theme = usePrismTheme();
  return (
    <Text
      {...props}
      style={[
        typeStyle(theme, { size: "sm", color: useInk() }),
        { flexGrow: 1, flexShrink: 1 },
        style,
      ]}
    />
  );
}

/** Runs the action and closes the toast. */
function ToastAction({ onPress, ...props }: ToastActionProps) {
  const close = useClose();
  return (
    <Button
      variant="secondary"
      size="sm"
      {...props}
      onPress={(event) => {
        onPress?.(event);
        close();
      }}
    />
  );
}

function ToastClose({ children, onPress, ...props }: ToastCloseProps) {
  const ink = useInk();
  const close = useClose();
  return (
    <Button
      variant="ghost"
      size="icon"
      {...props}
      onPress={(event) => {
        onPress?.(event);
        close();
      }}
    >
      {children ?? <Glyph name="close" color={ink} />}
    </Button>
  );
}

export const Toast = Object.assign(ToastRoot, {
  Provider: ToastProvider,
  Viewport: ToastViewport,
  Root: ToastRoot,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
});
