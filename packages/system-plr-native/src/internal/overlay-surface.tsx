import { useDragToDismiss, useOverlayTransition, usePrismTheme } from "@prism-system/native-core";
import { useEffect, useRef, type ReactNode } from "react";
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  View,
  useWindowDimensions,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { withAlpha } from "./color.js";

const MAX_WIDTH = 540;
const GRABBER = { width: 36, height: 4 };

export interface OverlaySurfaceProps {
  open: boolean;
  onClose: () => void;
  /** Called after the closing animation, for example to restore focus. */
  onExited?: () => void;
  presentation: "center" | "sheet";
  /** Closes on an outside press and on a drag. Hardware back always closes. */
  dismissable: boolean;
  /** Fixed area above the content. On a sheet it is also the drag handle. */
  header?: ReactNode;
  children: ReactNode;
}

const ORIENTATIONS = [
  "portrait",
  "portrait-upside-down",
  "landscape",
  "landscape-left",
  "landscape-right",
] as const;

/**
 * The modal layer shared by Dialog and Select.
 *
 * It uses the platform modal, so the screen behind is unreachable for touch and
 * for a screen reader. It stays inside the safe area and above the keyboard.
 */
export function OverlaySurface({
  open,
  onClose,
  onExited,
  presentation,
  dismissable,
  header,
  children,
}: OverlaySurfaceProps) {
  const { colors, tokens, direction } = usePrismTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isSheet = presentation === "sheet";
  const { mounted, progress } = useOverlayTransition(open, {
    duration: isSheet ? "slow" : "normal",
    onExited,
  });
  const height = useRef(0);
  const drag = useDragToDismiss({
    axis: "down",
    size: () => height.current,
    onDismiss: onClose,
    enabled: isSheet && dismissable,
  });
  const { offset } = drag;

  useEffect(() => {
    if (!open) return;
    offset.setValue(0);
    // A keyboard left open by the screen behind would cover the new surface.
    Keyboard.dismiss();
  }, [open, offset]);

  if (!mounted) return null;

  const gap = tokens.spacing.scale[4];
  const surface: ViewStyle = {
    width: "100%",
    maxWidth: MAX_WIDTH,
    flexShrink: 1,
    overflow: "hidden",
    backgroundColor: colors.surface.raised,
    boxShadow: tokens.shadow.lg,
    ...(isSheet
      ? {
          maxHeight: (window.height - insets.top) * 0.92,
          borderTopStartRadius: tokens.radius.lg,
          borderTopEndRadius: tokens.radius.lg,
          paddingBottom: insets.bottom,
        }
      : {
          borderRadius: tokens.radius.lg,
          borderWidth: 1,
          borderColor: colors.border.default,
        }),
  };
  const enter = isSheet
    ? { transform: [{ translateY: Animated.add(offset, rise(progress, window.height)) }] }
    : { opacity: progress, transform: [{ translateY: rise(progress, 18) }] };

  return (
    <Modal
      testID="overlay"
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={ORIENTATIONS}
      onRequestClose={onClose}
    >
      <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={{ flex: 1, direction }}>
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            start: 0,
            end: 0,
            opacity: progress,
            backgroundColor: withAlpha("#000000", 0.45),
          }}
        >
          {/* Assistive technology closes with the visible control or the back gesture. */}
          <Pressable
            testID="overlay-backdrop"
            accessible={false}
            aria-hidden
            style={{ flex: 1 }}
            onPress={dismissable ? onClose : undefined}
          />
        </Animated.View>
        <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={{ flex: 1 }}>
          <View
            pointerEvents="box-none"
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: isSheet ? "flex-end" : "center",
              paddingTop: insets.top + (isSheet ? 0 : gap),
              paddingBottom: isSheet ? 0 : insets.bottom + gap,
              paddingLeft: insets.left + (isSheet ? 0 : gap),
              paddingRight: insets.right + (isSheet ? 0 : gap),
            }}
          >
            <Animated.View
              onLayout={(event) => {
                height.current = event.nativeEvent.layout.height;
              }}
              style={[surface, enter]}
            >
              {isSheet ? (
                <View testID="overlay-handle" {...drag.panHandlers}>
                  <View
                    aria-hidden
                    style={{
                      alignSelf: "center",
                      marginTop: tokens.spacing.scale[2],
                      // Without a header the empty strip itself is what a finger grabs.
                      marginBottom: header ? 0 : tokens.spacing.scale[6],
                      ...GRABBER,
                      borderRadius: tokens.radius.full,
                      backgroundColor: colors.border.strong,
                      opacity: dismissable ? 1 : 0,
                    }}
                  />
                  {header}
                </View>
              ) : (
                header
              )}
              {children}
            </Animated.View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/** Distance below the resting place, from `distance` when hidden to zero. */
function rise(progress: Animated.Value, distance: number) {
  return progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
}
