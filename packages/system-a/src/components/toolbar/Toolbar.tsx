"use client";

import * as React from "react";
import {
  ToolbarPrimitive,
  ToolbarRoot as ToolbarBase,
  ToolbarToggleGroupRoot as ToolbarToggleGroupBase,
  cn,
  type ToolbarButtonProps as CoreToolbarButtonProps,
  type ToolbarLinkProps as CoreToolbarLinkProps,
  type ToolbarProps as CoreToolbarProps,
  type ToolbarSeparatorProps as CoreToolbarSeparatorProps,
  type ToolbarToggleGroupProps as CoreToolbarToggleGroupProps,
  type ToolbarToggleItemProps as CoreToolbarToggleItemProps,
} from "@prism-system/ui-core";

export type ToolbarProps = CoreToolbarProps;
export type ToolbarButtonProps = CoreToolbarButtonProps;
export type ToolbarLinkProps = CoreToolbarLinkProps;
export type ToolbarSeparatorProps = CoreToolbarSeparatorProps;
export type ToolbarToggleGroupProps = CoreToolbarToggleGroupProps;
export type ToolbarToggleItemProps = CoreToolbarToggleItemProps;

const ToolbarRoot = React.forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar(
  { className, ...props },
  ref,
) {
  return (
    <ToolbarBase
      ref={ref}
      className={cn("maivand-a-ui", "maivand-a-toolbar", className)}
      {...props}
    />
  );
});
ToolbarRoot.displayName = "Toolbar";

export const ToolbarButton = React.forwardRef<HTMLButtonElement, ToolbarButtonProps>(
  function ToolbarButton({ className, ...props }, ref) {
    return (
      <ToolbarPrimitive.Button
        ref={ref}
        className={cn("maivand-a-toolbar-button", className)}
        {...props}
      />
    );
  },
);
ToolbarButton.displayName = "ToolbarButton";

export const ToolbarLink = React.forwardRef<HTMLAnchorElement, ToolbarLinkProps>(
  function ToolbarLink({ className, ...props }, ref) {
    return (
      <ToolbarPrimitive.Link
        ref={ref}
        className={cn("maivand-a-toolbar-button", "maivand-a-toolbar-link", className)}
        {...props}
      />
    );
  },
);
ToolbarLink.displayName = "ToolbarLink";

export const ToolbarSeparator = React.forwardRef<HTMLDivElement, ToolbarSeparatorProps>(
  function ToolbarSeparator({ className, ...props }, ref) {
    return (
      <ToolbarPrimitive.Separator
        ref={ref}
        className={cn("maivand-a-toolbar-separator", className)}
        {...props}
      />
    );
  },
);
ToolbarSeparator.displayName = "ToolbarSeparator";

export const ToolbarToggleGroup = React.forwardRef<HTMLDivElement, ToolbarToggleGroupProps>(
  function ToolbarToggleGroup({ className, ...props }, ref) {
    const groupClassName = cn(
      "maivand-a-ui",
      "maivand-a-toggle-group",
      "maivand-a-toolbar-toggle-group",
      className,
    );
    if (props.type === "single") {
      return <ToolbarToggleGroupBase ref={ref} className={groupClassName} {...props} />;
    }
    return <ToolbarToggleGroupBase ref={ref} className={groupClassName} {...props} />;
  },
);
ToolbarToggleGroup.displayName = "ToolbarToggleGroup";

export const ToolbarToggleItem = React.forwardRef<HTMLButtonElement, ToolbarToggleItemProps>(
  function ToolbarToggleItem({ className, ...props }, ref) {
    return (
      <ToolbarPrimitive.ToggleItem
        ref={ref}
        className={cn("maivand-a-toggle-group-item", "maivand-a-toolbar-toggle-item", className)}
        {...props}
      />
    );
  },
);
ToolbarToggleItem.displayName = "ToolbarToggleItem";

export const Toolbar = Object.assign(ToolbarRoot, {
  Button: ToolbarButton,
  Link: ToolbarLink,
  Separator: ToolbarSeparator,
  ToggleGroup: ToolbarToggleGroup,
  ToggleItem: ToolbarToggleItem,
});
