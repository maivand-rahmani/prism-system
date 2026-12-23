import type { NativeTheme } from "@prism-system/native-core";
import type { ViewStyle } from "react-native";

/** The smallest comfortable touch target on both platforms, in dp. */
export const TOUCH_TARGET = 44;

/** Minimum control heights. They are never fixed, so enlarged text can grow. */
export const CONTROL_HEIGHT = { sm: 36, md: TOUCH_TARGET, lg: 52 } as const;

/** Extra touch area that brings a small control up to the full target. */
export const SMALL_HIT_SLOP = (TOUCH_TARGET - CONTROL_HEIGHT.sm) / 2;

/** Outline of the control that has keyboard focus. Touch never shows it. */
export function focusRing({ colors }: NativeTheme): ViewStyle {
  return {
    outlineColor: colors.border.focus,
    outlineStyle: "solid",
    outlineWidth: 3,
    outlineOffset: 2,
  };
}

/** Opacity of a control that cannot be used, on every component. */
export const DISABLED_OPACITY = 0.5;
