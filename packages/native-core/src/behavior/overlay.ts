import type { DurationName } from "@prism-system/contract/tokens";
import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, type PanResponderInstance } from "react-native";

import { motionDuration, toEasingFunction } from "../theme/motion.js";
import { usePrismTheme } from "../theme/provider.js";
import { DRAG_SLOP } from "./slider.js";

/**
 * Keep an overlay mounted while it leaves the screen.
 *
 * `progress` runs from 0 to 1 on open and back on close. With reduced motion
 * the token duration is zero, so the overlay appears and disappears at once.
 */
export function useOverlayTransition(
  open: boolean,
  { duration = "normal", onExited }: { duration?: DurationName; onExited?: () => void } = {},
) {
  const theme = usePrismTheme();
  const [mounted, setMounted] = useState(open);
  const progress = useRef(new Animated.Value(0)).current;
  const milliseconds = motionDuration(theme, duration);
  const easing = theme.tokens.motion.easing[open ? "entrance" : "exit"];
  const exited = useRef(onExited);
  exited.current = onExited;

  // Mount during render, so the first opened frame already has its content.
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (!mounted) return;
    const animation = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: milliseconds,
      easing: toEasingFunction(easing),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (!finished || open) return;
      setMounted(false);
      exited.current?.();
    });
    return () => animation.stop();
  }, [open, mounted, milliseconds, easing, progress]);

  return { mounted, progress };
}

/** Speed, in dp per millisecond, that dismisses without crossing the distance. */
const FLING_VELOCITY = 0.8;
/** Share of the element's size that has to be dragged to dismiss it. */
const DISMISS_SHARE = 0.35;

export interface UseDragToDismissOptions {
  /** `down` moves a sheet; `sideways` moves a toast in either direction. */
  axis: "down" | "sideways";
  /** Current size of the element along the axis. */
  size: () => number;
  onDismiss: () => void;
  enabled?: boolean;
}

/**
 * Drag an element away. `offset` follows the finger and springs back when the
 * drag is too short. The gesture is an addition: the same element must also be
 * closed by a visible control, because a screen reader cannot drag.
 */
export function useDragToDismiss(options: UseDragToDismissOptions): {
  offset: Animated.Value;
  panHandlers: PanResponderInstance["panHandlers"];
} {
  const { reducedMotion } = usePrismTheme();
  const offset = useRef(new Animated.Value(0)).current;
  const latest = useRef({ ...options, reducedMotion });
  latest.current = { ...options, reducedMotion };

  const pan = useMemo(() => {
    const isDrag = (dx: number, dy: number) => {
      const { axis, enabled = true } = latest.current;
      if (!enabled) return false;
      return axis === "down"
        ? dy > DRAG_SLOP && dy > Math.abs(dx)
        : Math.abs(dx) > DRAG_SLOP && Math.abs(dx) > Math.abs(dy);
    };
    const reset = () => {
      if (latest.current.reducedMotion) offset.setValue(0);
      else Animated.spring(offset, { toValue: 0, bounciness: 0, useNativeDriver: true }).start();
    };
    return PanResponder.create({
      // The platform modal takes every touch that nothing inside it claims, and
      // its content is not asked again when the finger moves.
      onStartShouldSetPanResponder: () => latest.current.enabled ?? true,
      onMoveShouldSetPanResponder: (_event, { dx, dy }) => isDrag(dx, dy),
      onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => isDrag(dx, dy),
      onPanResponderMove: (_event, { dx, dy }) => {
        offset.setValue(latest.current.axis === "down" ? Math.max(0, dy) : dx);
      },
      onPanResponderRelease: (_event, { dx, dy, vx, vy }) => {
        const { axis, size, onDismiss } = latest.current;
        const [distance, velocity] =
          axis === "down" ? [dy, vy] : [Math.abs(dx), Math.sign(dx) * vx];
        const dismissed =
          velocity > FLING_VELOCITY || distance > Math.max(1, size()) * DISMISS_SHARE;
        if (dismissed) onDismiss();
        else reset();
      },
      onPanResponderTerminate: reset,
      onPanResponderTerminationRequest: () => false,
    });
  }, [offset]);

  return { offset, panHandlers: pan.panHandlers };
}
