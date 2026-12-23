"use client";

import * as React from "react";
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";

import { useComposedRefs } from "../hooks/useComposedRefs.js";
import { directedChild, useResolvedDirection } from "./direction.js";

/**
 * Raw Radix namespace, exposed for advanced composition in design systems.
 *
 * Radix owns the single/multiple selection state, roving keyboard focus, and
 * the `radiogroup`/`group` ARIA semantics. Core adds no colors, tokens,
 * spacing, radius, borders, shadows, surfaces, motion, or variants; the design
 * system supplies all visual language.
 */
export { ToggleGroupPrimitive };

type ToggleGroupRootProps = React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root>;

/** Radix's root, following the page's direction unless `dir` is given. */
export const ToggleGroupRoot = React.forwardRef<HTMLDivElement, ToggleGroupRootProps>(
  function ToggleGroupRoot({ dir, asChild, children, ...props }, ref) {
    const { direction, attribute, setAnchor } = useResolvedDirection(dir);
    return (
      <ToggleGroupPrimitive.Root
        {...(props as ToggleGroupRootProps)}
        ref={useComposedRefs(ref, setAnchor)}
        dir={direction}
        asChild
      >
        {directedChild(children, asChild, attribute)}
      </ToggleGroupPrimitive.Root>
    );
  },
);
ToggleGroupRoot.displayName = "ToggleGroupRoot";
