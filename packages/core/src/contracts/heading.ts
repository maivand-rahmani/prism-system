import type { HeadingLevel } from "@prism-system/contract";
import type { ComponentPropsWithoutRef } from "react";

export type { HeadingLevel };

export interface HeadingOwnProps {
  /** Semantic heading level. Implementations render the matching `h1`-`h6`. */
  level: HeadingLevel;
}

/**
 * Heading renders a native heading element selected by `level`.
 *
 * Native props use the `h1` baseline; implementations forward them to whichever
 * heading element the level selects. `Heading` exposes no size or appearance
 * props: those belong to the design system.
 */
export type HeadingProps = HeadingOwnProps & ComponentPropsWithoutRef<"h1">;
