/** Keyboard key values as reported by `KeyboardEvent.key`. */
export const Keys = {
  Enter: "Enter",
  Space: " ",
  Escape: "Escape",
  Tab: "Tab",
  ArrowUp: "ArrowUp",
  ArrowDown: "ArrowDown",
  ArrowLeft: "ArrowLeft",
  ArrowRight: "ArrowRight",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
} as const;

export type Key = (typeof Keys)[keyof typeof Keys];

/**
 * The key as if the page ran left to right: inside right-to-left content the
 * horizontal arrows change places, so "toward the end" is always `ArrowRight`.
 */
export function logicalKey({ key, target }: { key: string; target: EventTarget }): string {
  if (key !== Keys.ArrowLeft && key !== Keys.ArrowRight) return key;
  const rightToLeft = target instanceof Element && getComputedStyle(target).direction === "rtl";
  if (!rightToLeft) return key;
  return key === Keys.ArrowLeft ? Keys.ArrowRight : Keys.ArrowLeft;
}
