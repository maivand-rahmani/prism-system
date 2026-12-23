"use client";

import * as React from "react";
import {
  ToggleGroupPrimitive,
  ToggleGroupRoot as ToggleGroupBase,
  cn,
  type ToggleGroupItemProps as CoreToggleGroupItemProps,
  type ToggleGroupProps as CoreToggleGroupProps,
} from "@prism-system/ui-core";

export type ToggleGroupProps = CoreToggleGroupProps;
export type ToggleGroupItemProps = CoreToggleGroupItemProps;

export const ToggleGroupItem = React.forwardRef<HTMLButtonElement, ToggleGroupItemProps>(
  function ToggleGroupItem({ className, ...props }, ref) {
    return (
      <ToggleGroupPrimitive.Item
        ref={ref}
        className={cn("maivand-a-toggle-group-item", className)}
        {...props}
      />
    );
  },
);
ToggleGroupItem.displayName = "ToggleGroupItem";

const ToggleGroupRoot = React.forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup(
  { className, ...props },
  ref,
) {
  const groupClassName = cn("maivand-a-ui", "maivand-a-toggle-group", className);
  if (props.type === "single") {
    return <ToggleGroupBase ref={ref} className={groupClassName} {...props} />;
  }
  return <ToggleGroupBase ref={ref} className={groupClassName} {...props} />;
});
ToggleGroupRoot.displayName = "ToggleGroup";

export const ToggleGroup = Object.assign(ToggleGroupRoot, {
  Item: ToggleGroupItem,
});
