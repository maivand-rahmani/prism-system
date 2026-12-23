/**
 * Shared, styling-agnostic types used by the component contracts.
 *
 * These types describe semantics only. They deliberately contain no concrete
 * token values, colors, spacing, or other visual decisions. The ones that mean
 * the same on every platform come from `@prism-system/contract`.
 */
export type { Direction, Orientation, Size } from "@prism-system/contract";

/** Logical side used by overlay-style components such as Select. */
export type Side = "top" | "right" | "bottom" | "left";

/** Alignment used by overlay-style components such as Select. */
export type Align = "start" | "center" | "end";

/**
 * Props shared by components that may delegate rendering to their child.
 * Implementations are expected to merge their own props with the child's.
 */
export interface AsChildProp {
  asChild?: boolean;
}
