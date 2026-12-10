"use client";

import * as React from "react";
import { LoaderCircle } from "lucide-react";
import { cn, type IconComponent, type IconProps } from "@prism-system/ui-core";

import { IconGlyph } from "./icon-base.js";

/** Prism feedback icon: show pending work. Rotates by default; reduced motion
 *  stops the rotation instead of hiding the indicator. */
export const LoadingIcon: IconComponent = React.forwardRef<SVGSVGElement, IconProps>(
  function LoadingIcon({ className, ...props }, ref) {
    return (
      <IconGlyph
        ref={ref}
        icon={LoaderCircle}
        className={cn("maivand-a-icon-spin", className)}
        {...props}
      />
    );
  },
);
