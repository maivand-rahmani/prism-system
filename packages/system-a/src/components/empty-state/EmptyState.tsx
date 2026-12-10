import * as React from "react";
import {
  cn,
  type EmptyStateActionProps as CoreEmptyStateActionProps,
  type EmptyStateDescriptionProps as CoreEmptyStateDescriptionProps,
  type EmptyStateProps as CoreEmptyStateProps,
  type EmptyStateTitleProps as CoreEmptyStateTitleProps,
} from "@prism-system/ui-core";

export type EmptyStateProps = CoreEmptyStateProps;
export type EmptyStateTitleProps = CoreEmptyStateTitleProps;
export type EmptyStateDescriptionProps = CoreEmptyStateDescriptionProps;
export type EmptyStateActionProps = CoreEmptyStateActionProps;

/** Normal page content, not an alert: no role and no live-region behavior. */
const EmptyStateRoot = React.forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  { className, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cn("maivand-a-ui", "maivand-a-empty-state", className)} {...props} />
  );
});
EmptyStateRoot.displayName = "EmptyState";

export const EmptyStateTitle = React.forwardRef<HTMLHeadingElement, EmptyStateTitleProps>(
  function EmptyStateTitle({ className, ...props }, ref) {
    return <h3 ref={ref} className={cn("maivand-a-empty-state-title", className)} {...props} />;
  },
);
EmptyStateTitle.displayName = "EmptyStateTitle";

export const EmptyStateDescription = React.forwardRef<
  HTMLParagraphElement,
  EmptyStateDescriptionProps
>(function EmptyStateDescription({ className, ...props }, ref) {
  return <p ref={ref} className={cn("maivand-a-empty-state-description", className)} {...props} />;
});
EmptyStateDescription.displayName = "EmptyStateDescription";

export const EmptyStateAction = React.forwardRef<HTMLDivElement, EmptyStateActionProps>(
  function EmptyStateAction({ className, ...props }, ref) {
    return <div ref={ref} className={cn("maivand-a-empty-state-action", className)} {...props} />;
  },
);
EmptyStateAction.displayName = "EmptyStateAction";

export const EmptyState = Object.assign(EmptyStateRoot, {
  Title: EmptyStateTitle,
  Description: EmptyStateDescription,
  Action: EmptyStateAction,
});
