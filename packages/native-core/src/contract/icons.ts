import type { ComponentType } from "react";

import type { NativeViewProps } from "./props.js";

/**
 * Props of every native icon. The canonical names come from
 * `@prism-system/contract`; a system decides the drawing and the stroke.
 *
 * There is no color prop. An icon takes the ink of the control around it, and
 * the primary text color elsewhere.
 */
export interface NativeIconProps extends Omit<NativeViewProps, "children"> {
  /** Width and height in dp at the default text size. */
  size?: number;
  /** Makes the icon meaningful and names it. Without it the icon is hidden. */
  label?: string;
  /** Hides the icon even when it has a label. */
  decorative?: boolean;
}

export type NativeIconComponent = ComponentType<NativeIconProps>;
