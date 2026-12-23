"use client";

import * as React from "react";
import * as ToolbarPrimitive from "@radix-ui/react-toolbar";

import { useComposedRefs } from "../hooks/useComposedRefs.js";
import { directedChild, useResolvedDirection } from "./direction.js";

/**
 * Raw Radix namespace, exposed for advanced composition in design systems.
 *
 * Radix owns the toolbar keyboard model, roving focus, orientation, and the
 * `toolbar` ARIA semantics. Core adds no colors, tokens, spacing, radius,
 * borders, shadows, surfaces, motion, or variants; the design system supplies
 * all visual language.
 */
export { ToolbarPrimitive };

/** Radix's root, following the page's direction unless `dir` is given. */
export const ToolbarRoot = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.Root>
>(function ToolbarRoot({ dir, asChild, children, ...props }, ref) {
  const { direction, attribute, setAnchor } = useResolvedDirection(dir);
  return (
    <ToolbarPrimitive.Root {...props} ref={useComposedRefs(ref, setAnchor)} dir={direction} asChild>
      {directedChild(children, asChild, attribute)}
    </ToolbarPrimitive.Root>
  );
});
ToolbarRoot.displayName = "ToolbarRoot";

type ToolbarToggleGroupProps = React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.ToggleGroup>;

/** Radix's group. The toolbar owns arrow keys, so the group only stops writing `dir`. */
export const ToolbarToggleGroupRoot = React.forwardRef<HTMLDivElement, ToolbarToggleGroupProps>(
  function ToolbarToggleGroupRoot({ dir, asChild, children, ...props }, ref) {
    return (
      <ToolbarPrimitive.ToggleGroup {...(props as ToolbarToggleGroupProps)} ref={ref} asChild>
        {directedChild(children, asChild, dir)}
      </ToolbarPrimitive.ToggleGroup>
    );
  },
);
ToolbarToggleGroupRoot.displayName = "ToolbarToggleGroupRoot";
