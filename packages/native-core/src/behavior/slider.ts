import { useControllableState } from "@prism-system/contract/react";
import type { Direction } from "@prism-system/contract";
import { useMemo, useRef, useState } from "react";
import {
  PanResponder,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PanResponderInstance,
  type PressableProps,
  type ViewProps,
} from "react-native";

import { snapNumber } from "./number.js";

/** Movement that separates dragging a control from scrolling the page behind it. */
export const DRAG_SLOP = 4;

export interface UseSliderOptions {
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number) => void) | undefined;
  onValueCommit?: ((value: number) => void) | undefined;
  min: number;
  max: number;
  step: number;
  disabled: boolean;
  direction: Direction;
}

export interface UseSliderReturn {
  value: number;
  /** Position of the value along the track, `0..1`. */
  ratio: number;
  dragging: boolean;
  panHandlers: PanResponderInstance["panHandlers"];
  trackProps: Pick<PressableProps, "disabled" | "onLayout" | "onPress">;
  accessibilityProps: Pick<
    ViewProps,
    | "accessible"
    | "accessibilityRole"
    | "accessibilityState"
    | "accessibilityActions"
    | "onAccessibilityAction"
  >;
}

/**
 * Unstyled slider behavior: tap to position, horizontal drag, and the
 * increment and decrement actions of a screen reader.
 *
 * The drag starts only after a horizontal movement, so a list that contains
 * sliders still scrolls. Spread `panHandlers` on the root and put a pressable
 * with `trackProps` inside it.
 */
export function useSlider(options: UseSliderOptions): UseSliderReturn {
  const { min, max, step, disabled } = options;
  const [rawValue = min, setValue] = useControllableState<number>({
    prop: options.value,
    defaultProp: options.defaultValue ?? min,
    onChange: options.onValueChange,
  });
  const value = snapNumber(rawValue, { min, max, step });
  const [dragging, setDragging] = useState(false);
  const width = useRef(0);
  const start = useRef(value);
  // Movement spent on telling a drag from a scroll; the gesture restarts at zero.
  const lead = useRef(0);
  const reported = useRef(value);

  const update = (next: number) => {
    reported.current = snapNumber(next, { min, max, step });
    setValue(reported.current);
  };
  const commit = () => options.onValueCommit?.(reported.current);

  // The responder is created once; everything it reads must be the latest.
  const latest = useRef({ ...options, value, update, commit });
  latest.current = { ...options, value, update, commit };

  const pan = useMemo(() => {
    const isDrag = (dx: number, dy: number) => {
      lead.current = dx;
      return !latest.current.disabled && Math.abs(dx) > DRAG_SLOP && Math.abs(dx) > Math.abs(dy);
    };
    const finish = () => {
      setDragging(false);
      latest.current.commit();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_event, { dx, dy }) => isDrag(dx, dy),
      onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => isDrag(dx, dy),
      onPanResponderGrant: () => {
        start.current = latest.current.value;
        setDragging(true);
      },
      onPanResponderMove: (_event, { dx }) => {
        if (width.current <= 0) return;
        const { direction, min: low, max: high } = latest.current;
        const moved = lead.current + dx;
        const distance = direction === "rtl" ? -moved : moved;
        latest.current.update(start.current + (distance / width.current) * (high - low));
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
    });
  }, []);

  return {
    value,
    ratio: max > min ? (value - min) / (max - min) : 0,
    dragging,
    panHandlers: pan.panHandlers,
    trackProps: {
      disabled,
      onLayout: (event: LayoutChangeEvent) => {
        width.current = event.nativeEvent.layout.width;
      },
      onPress: (event: GestureResponderEvent) => {
        if (width.current <= 0) return;
        const position = event.nativeEvent.locationX / width.current;
        const ratio = options.direction === "rtl" ? 1 - position : position;
        update(min + ratio * (max - min));
        commit();
      },
    },
    accessibilityProps: {
      accessible: true,
      accessibilityRole: "adjustable",
      accessibilityState: { disabled },
      accessibilityActions: disabled ? [] : [{ name: "increment" }, { name: "decrement" }],
      onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
        if (disabled) return;
        const sign = nativeEvent.actionName === "increment" ? 1 : -1;
        update(value + sign * step);
        commit();
      },
    },
  };
}
