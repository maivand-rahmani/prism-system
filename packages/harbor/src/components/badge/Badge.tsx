"use client";

import * as React from "react";
import {
  Badge as BadgePrimitive,
  cn,
  type BadgeProps as CoreBadgeProps,
} from "@prism-system/ui-core";

const ui = "maivand-harbor-ui";

export type BadgeProps = CoreBadgeProps;

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { className, variant = "default", size = "md", dot = false, asChild = false, children, ...props },
  ref,
) {
  return (
    <BadgePrimitive
      ref={ref}
      asChild={asChild}
      variant={variant}
      size={size}
      className={cn(
        ui,
        "maivand-harbor-badge",
        `maivand-harbor-badge-${variant}`,
        `maivand-harbor-badge-${size}`,
        className,
      )}
      {...props}
    >
      {dot && !asChild && <span className="maivand-harbor-badge-dot" aria-hidden="true" />}
      {children}
    </BadgePrimitive>
  );
});
Badge.displayName = "Badge";
