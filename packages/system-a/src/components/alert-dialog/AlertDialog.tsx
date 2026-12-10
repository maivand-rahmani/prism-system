"use client";

import * as React from "react";
import {
  AlertDialogPrimitive,
  cn,
  type AlertDialogActionProps as CoreAlertDialogActionProps,
  type AlertDialogCancelProps as CoreAlertDialogCancelProps,
  type AlertDialogContentProps as CoreAlertDialogContentProps,
  type AlertDialogDescriptionProps as CoreAlertDialogDescriptionProps,
  type AlertDialogFooterProps as CoreAlertDialogFooterProps,
  type AlertDialogHeaderProps as CoreAlertDialogHeaderProps,
  type AlertDialogProps as CoreAlertDialogProps,
  type AlertDialogTitleProps as CoreAlertDialogTitleProps,
  type AlertDialogTriggerProps as CoreAlertDialogTriggerProps,
} from "@prism-system/ui-core";

export type AlertDialogProps = CoreAlertDialogProps;
export type AlertDialogTriggerProps = CoreAlertDialogTriggerProps;
export type AlertDialogContentProps = CoreAlertDialogContentProps;
export type AlertDialogHeaderProps = CoreAlertDialogHeaderProps;
export type AlertDialogTitleProps = CoreAlertDialogTitleProps;
export type AlertDialogDescriptionProps = CoreAlertDialogDescriptionProps;
export type AlertDialogFooterProps = CoreAlertDialogFooterProps;
export type AlertDialogCancelProps = CoreAlertDialogCancelProps;
export type AlertDialogActionProps = CoreAlertDialogActionProps;

const AlertDialogRoot: React.FC<AlertDialogProps> = (props) => (
  <AlertDialogPrimitive.Root {...props} />
);
AlertDialogRoot.displayName = "AlertDialog";

export const AlertDialogTrigger = React.forwardRef<HTMLButtonElement, AlertDialogTriggerProps>(
  function AlertDialogTrigger({ className, ...props }, ref) {
    return (
      <AlertDialogPrimitive.Trigger
        ref={ref}
        className={cn(
          "maivand-a-ui",
          "maivand-a-button",
          "maivand-a-button-secondary",
          "maivand-a-button-md",
          "maivand-a-alert-dialog-trigger",
          className,
        )}
        {...props}
      />
    );
  },
);
AlertDialogTrigger.displayName = "AlertDialogTrigger";

export const AlertDialogContent = React.forwardRef<HTMLDivElement, AlertDialogContentProps>(
  function AlertDialogContent({ className, children, forceMount, ...props }, ref) {
    return (
      <AlertDialogPrimitive.Portal {...(forceMount ? { forceMount: true } : {})}>
        <AlertDialogPrimitive.Overlay className="maivand-a-ui maivand-a-alert-dialog-overlay" />
        <AlertDialogPrimitive.Content
          ref={ref}
          className={cn("maivand-a-ui", "maivand-a-alert-dialog-content", className)}
          {...props}
          {...(forceMount ? { forceMount: true } : {})}
        >
          {children}
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    );
  },
);
AlertDialogContent.displayName = "AlertDialogContent";

export const AlertDialogHeader = React.forwardRef<HTMLDivElement, AlertDialogHeaderProps>(
  function AlertDialogHeader({ className, ...props }, ref) {
    return <div ref={ref} className={cn("maivand-a-alert-dialog-header", className)} {...props} />;
  },
);
AlertDialogHeader.displayName = "AlertDialogHeader";

export const AlertDialogTitle = React.forwardRef<HTMLHeadingElement, AlertDialogTitleProps>(
  function AlertDialogTitle({ className, ...props }, ref) {
    return (
      <AlertDialogPrimitive.Title
        ref={ref}
        className={cn("maivand-a-alert-dialog-title", className)}
        {...props}
      />
    );
  },
);
AlertDialogTitle.displayName = "AlertDialogTitle";

export const AlertDialogDescription = React.forwardRef<
  HTMLParagraphElement,
  AlertDialogDescriptionProps
>(function AlertDialogDescription({ className, ...props }, ref) {
  return (
    <AlertDialogPrimitive.Description
      ref={ref}
      className={cn("maivand-a-alert-dialog-description", className)}
      {...props}
    />
  );
});
AlertDialogDescription.displayName = "AlertDialogDescription";

export const AlertDialogFooter = React.forwardRef<HTMLDivElement, AlertDialogFooterProps>(
  function AlertDialogFooter({ className, ...props }, ref) {
    return <div ref={ref} className={cn("maivand-a-alert-dialog-footer", className)} {...props} />;
  },
);
AlertDialogFooter.displayName = "AlertDialogFooter";

export const AlertDialogCancel = React.forwardRef<HTMLButtonElement, AlertDialogCancelProps>(
  function AlertDialogCancel({ className, ...props }, ref) {
    return (
      <AlertDialogPrimitive.Cancel
        ref={ref}
        className={cn(
          "maivand-a-ui",
          "maivand-a-button",
          "maivand-a-button-secondary",
          "maivand-a-button-md",
          "maivand-a-alert-dialog-cancel",
          className,
        )}
        {...props}
      />
    );
  },
);
AlertDialogCancel.displayName = "AlertDialogCancel";

export const AlertDialogAction = React.forwardRef<HTMLButtonElement, AlertDialogActionProps>(
  function AlertDialogAction({ className, ...props }, ref) {
    return (
      <AlertDialogPrimitive.Action
        ref={ref}
        className={cn(
          "maivand-a-ui",
          "maivand-a-button",
          "maivand-a-button-destructive",
          "maivand-a-button-md",
          "maivand-a-alert-dialog-action",
          className,
        )}
        {...props}
      />
    );
  },
);
AlertDialogAction.displayName = "AlertDialogAction";

export const AlertDialog = Object.assign(AlertDialogRoot, {
  Trigger: AlertDialogTrigger,
  Content: AlertDialogContent,
  Header: AlertDialogHeader,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Footer: AlertDialogFooter,
  Cancel: AlertDialogCancel,
  Action: AlertDialogAction,
});
