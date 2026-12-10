"use client";

import * as React from "react";
import {
  cn,
  type BreadcrumbsCurrentProps,
  type BreadcrumbsItemProps,
  type BreadcrumbsLinkProps,
  type BreadcrumbsListProps,
  type BreadcrumbsProps,
} from "@prism-system/ui-core";

export type {
  BreadcrumbsProps,
  BreadcrumbsListProps,
  BreadcrumbsItemProps,
  BreadcrumbsLinkProps,
  BreadcrumbsCurrentProps,
};

const BreadcrumbsRoot = React.forwardRef<HTMLElement, BreadcrumbsProps>(function Breadcrumbs(
  { className, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledBy, ...props },
  ref,
) {
  return (
    <nav
      ref={ref}
      aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? "Breadcrumb")}
      aria-labelledby={ariaLabelledBy}
      className={cn("maivand-a-ui", "maivand-a-breadcrumbs", className)}
      {...props}
    />
  );
});
BreadcrumbsRoot.displayName = "Breadcrumbs";

export const BreadcrumbsList = React.forwardRef<HTMLOListElement, BreadcrumbsListProps>(
  function BreadcrumbsList({ className, ...props }, ref) {
    return <ol ref={ref} className={cn("maivand-a-breadcrumbs-list", className)} {...props} />;
  },
);
BreadcrumbsList.displayName = "BreadcrumbsList";

export const BreadcrumbsItem = React.forwardRef<HTMLLIElement, BreadcrumbsItemProps>(
  function BreadcrumbsItem({ className, ...props }, ref) {
    return <li ref={ref} className={cn("maivand-a-breadcrumbs-item", className)} {...props} />;
  },
);
BreadcrumbsItem.displayName = "BreadcrumbsItem";

export const BreadcrumbsLink = React.forwardRef<HTMLAnchorElement, BreadcrumbsLinkProps>(
  function BreadcrumbsLink({ className, ...props }, ref) {
    return <a ref={ref} className={cn("maivand-a-breadcrumbs-link", className)} {...props} />;
  },
);
BreadcrumbsLink.displayName = "BreadcrumbsLink";

export const BreadcrumbsCurrent = React.forwardRef<HTMLSpanElement, BreadcrumbsCurrentProps>(
  function BreadcrumbsCurrent({ className, "aria-current": _ariaCurrent, ...props }, ref) {
    return (
      <span
        ref={ref}
        aria-current="page"
        className={cn("maivand-a-breadcrumbs-current", className)}
        {...props}
      />
    );
  },
);
BreadcrumbsCurrent.displayName = "BreadcrumbsCurrent";

export const Breadcrumbs = Object.assign(BreadcrumbsRoot, {
  List: BreadcrumbsList,
  Item: BreadcrumbsItem,
  Link: BreadcrumbsLink,
  Current: BreadcrumbsCurrent,
});
