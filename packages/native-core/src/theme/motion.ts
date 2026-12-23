import type { DurationName, NativeEasing, NativeTokens } from "@prism-system/contract/tokens";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Easing, type EasingFunction } from "react-native";

/** Track the device's reduced-motion setting. `false` until the platform answers. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduced(enabled);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}

/** Token duration in milliseconds, replaced by the `reduced` token when motion is reduced. */
export function motionDuration(
  { tokens, reducedMotion }: { tokens: NativeTokens; reducedMotion: boolean },
  name: DurationName,
): number {
  return tokens.motion.duration[reducedMotion ? "reduced" : name];
}

/** Turn a token curve into an easing function for `Animated`. */
export function toEasingFunction([x1, y1, x2, y2]: NativeEasing): EasingFunction {
  return Easing.bezier(x1, y1, x2, y2);
}
