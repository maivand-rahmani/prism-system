"use client";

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

/** A normal-content placeholder for an empty list, search, or first-use surface. */
const EmptyStateRoot = React.forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  { className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn("maivand-plr-ui", "maivand-plr-empty-state", className)}
      {...props}
    >
      {props.dangerouslySetInnerHTML ? null : (
        <>
          <svg
            aria-hidden="true"
            className="maivand-plr-empty-state-illustration"
            focusable="false"
            viewBox="0 0 160 120"
          >
            <ellipse className="maivand-plr-empty-state-ground" cx="80" cy="104" rx="62" ry="9" />
            <circle className="maivand-plr-empty-state-sun" cx="118" cy="30" r="13" />
            <path
              className="maivand-plr-empty-state-cover"
              d="M20 36q0-6 6-6h108q6 0 6 6v58q0 6-6 6H86q-3 0-6 3-3-3-6-3H26q-6 0-6-6Z"
            />
            <path
              className="maivand-plr-empty-state-page"
              d="M28 28c18-5 38-4 52 6v62c-14-9-34-10-52-6Z"
            />
            <path
              className="maivand-plr-empty-state-page"
              d="M132 28c-18-5-38-4-52 6v62c14-9 34-10 52-6Z"
            />
            <path
              className="maivand-plr-empty-state-line"
              d="M38 44c10-2 21-1 31 3M38 56c10-2 21-1 31 3M38 68c7-1.5 13-1.5 19 0"
            />
            <path
              className="maivand-plr-empty-state-ribbon"
              d="M106 24.5c5-.6 9-.5 13 .2v34l-6.5-6-6.5 5Z"
            />
          </svg>
          {props.children}
        </>
      )}
    </div>
  );
});
EmptyStateRoot.displayName = "EmptyState";

export const EmptyStateTitle = React.forwardRef<HTMLHeadingElement, EmptyStateTitleProps>(
  function EmptyStateTitle({ className, ...props }, ref) {
    return <h3 ref={ref} className={cn("maivand-plr-empty-state-title", className)} {...props} />;
  },
);
EmptyStateTitle.displayName = "EmptyState.Title";

export const EmptyStateDescription = React.forwardRef<
  HTMLParagraphElement,
  EmptyStateDescriptionProps
>(function EmptyStateDescription({ className, ...props }, ref) {
  return (
    <p ref={ref} className={cn("maivand-plr-empty-state-description", className)} {...props} />
  );
});
EmptyStateDescription.displayName = "EmptyState.Description";

export const EmptyStateAction = React.forwardRef<HTMLDivElement, EmptyStateActionProps>(
  function EmptyStateAction({ className, ...props }, ref) {
    return <div ref={ref} className={cn("maivand-plr-empty-state-action", className)} {...props} />;
  },
);
EmptyStateAction.displayName = "EmptyState.Action";

export const EmptyState = Object.assign(EmptyStateRoot, {
  Title: EmptyStateTitle,
  Description: EmptyStateDescription,
  Action: EmptyStateAction,
});
