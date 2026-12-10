"use client";

import * as React from "react";
import {
  PopoverPrimitive,
  cn,
  type PopoverAnchorProps as CorePopoverAnchorProps,
  type PopoverArrowProps as CorePopoverArrowProps,
  type PopoverCloseProps as CorePopoverCloseProps,
  type PopoverContentProps as CorePopoverContentProps,
  type PopoverDescriptionProps as CorePopoverDescriptionProps,
  type PopoverProps as CorePopoverProps,
  type PopoverTitleProps as CorePopoverTitleProps,
  type PopoverTriggerProps as CorePopoverTriggerProps,
} from "@prism-system/ui-core";

export type PopoverProps = CorePopoverProps;
export type PopoverTriggerProps = CorePopoverTriggerProps;
export type PopoverAnchorProps = CorePopoverAnchorProps;
export type PopoverContentProps = CorePopoverContentProps;
export type PopoverCloseProps = CorePopoverCloseProps;
export type PopoverTitleProps = CorePopoverTitleProps;
export type PopoverDescriptionProps = CorePopoverDescriptionProps;
export type PopoverArrowProps = CorePopoverArrowProps;

type PopoverContentPrimitiveProps = React.ComponentPropsWithoutRef<
  typeof PopoverPrimitive.Content
> & {
  /** Radix positions the panel before this callback but omits it from its public type. */
  onPlaced?: () => void;
};

const PopoverRoot: React.FC<PopoverProps> = (props) => <PopoverPrimitive.Root {...props} />;
PopoverRoot.displayName = "Popover";

export const PopoverTrigger = React.forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  function PopoverTrigger({ className, ...props }, ref) {
    return (
      <PopoverPrimitive.Trigger
        ref={ref}
        className={cn(
          "maivand-a-ui",
          "maivand-a-button",
          "maivand-a-button-secondary",
          "maivand-a-button-md",
          "maivand-a-popover-trigger",
          className,
        )}
        {...props}
      />
    );
  },
);
PopoverTrigger.displayName = "PopoverTrigger";

export const PopoverAnchor = React.forwardRef<HTMLDivElement, PopoverAnchorProps>(
  function PopoverAnchor({ className, ...props }, ref) {
    return (
      <PopoverPrimitive.Anchor
        ref={ref}
        className={cn("maivand-a-ui", "maivand-a-popover-anchor", className)}
        {...props}
      />
    );
  },
);
PopoverAnchor.displayName = "PopoverAnchor";

export const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(
  function PopoverContent(
    { className, children, forceMount, onPlaced, sideOffset = 8, collisionPadding = 12, ...props },
    ref,
  ) {
    const contentProps: PopoverContentPrimitiveProps = {
      ...props,
      ...(onPlaced ? { onPlaced } : {}),
      ...(forceMount ? { forceMount: true } : {}),
    };
    return (
      <PopoverPrimitive.Portal {...(forceMount ? { forceMount: true } : {})}>
        <PopoverPrimitive.Content
          ref={ref}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          className={cn("maivand-a-ui", "maivand-a-popover-content", className)}
          {...contentProps}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    );
  },
);
PopoverContent.displayName = "PopoverContent";

export const PopoverClose = React.forwardRef<HTMLButtonElement, PopoverCloseProps>(
  function PopoverClose({ className, ...props }, ref) {
    return (
      <PopoverPrimitive.Close
        ref={ref}
        className={cn(
          "maivand-a-ui",
          "maivand-a-button",
          "maivand-a-button-ghost",
          "maivand-a-button-md",
          "maivand-a-popover-close",
          className,
        )}
        {...props}
      />
    );
  },
);
PopoverClose.displayName = "PopoverClose";

export const PopoverTitle = React.forwardRef<HTMLHeadingElement, PopoverTitleProps>(
  function PopoverTitle({ className, ...props }, ref) {
    return (
      <PopoverPrimitive.Title
        ref={ref}
        className={cn("maivand-a-popover-title", className)}
        {...props}
      />
    );
  },
);
PopoverTitle.displayName = "PopoverTitle";

export const PopoverDescription = React.forwardRef<HTMLParagraphElement, PopoverDescriptionProps>(
  function PopoverDescription({ className, ...props }, ref) {
    return (
      <PopoverPrimitive.Description
        ref={ref}
        className={cn("maivand-a-popover-description", className)}
        {...props}
      />
    );
  },
);
PopoverDescription.displayName = "PopoverDescription";

export const PopoverArrow = React.forwardRef<SVGSVGElement, PopoverArrowProps>(
  function PopoverArrow({ className, ...props }, ref) {
    return (
      <PopoverPrimitive.Arrow
        ref={ref}
        className={cn("maivand-a-ui", "maivand-a-popover-arrow", className)}
        {...props}
        aria-hidden="true"
      />
    );
  },
);
PopoverArrow.displayName = "PopoverArrow";

export const Popover = Object.assign(PopoverRoot, {
  Trigger: PopoverTrigger,
  Anchor: PopoverAnchor,
  Content: PopoverContent,
  Close: PopoverClose,
  Title: PopoverTitle,
  Description: PopoverDescription,
  Arrow: PopoverArrow,
});
