"use client";

import * as React from "react";
import {
  Checkbox as CheckboxPrimitive,
  cn,
  type CheckboxProps as CoreCheckboxProps,
} from "@prism-system/ui-core";

const ui = "maivand-harbor-ui";

export interface CheckboxProps extends CoreCheckboxProps {
  label?: React.ReactNode;
  description?: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  { className, label, description, children, checked, invalid = false, size = "md", ...props },
  ref,
) {
  const generatedId = React.useId().replace(/:/g, "");
  const labelId = label ? `maivand-harbor-checkbox-label-${generatedId}` : undefined;
  const descriptionId = description
    ? `maivand-harbor-checkbox-description-${generatedId}`
    : undefined;
  return (
    <span className={cn(ui, "maivand-harbor-checkbox")}>
      <CheckboxPrimitive
        ref={ref}
        checked={checked}
        invalid={invalid}
        size={size}
        className={cn("maivand-harbor-checkbox-control", className)}
        {...props}
        aria-labelledby={props["aria-labelledby"] || labelId}
        aria-describedby={props["aria-describedby"] || descriptionId}
      >
        <span className="maivand-harbor-checkbox-box" aria-hidden="true">
          <span className="maivand-harbor-checkbox-mark">
            {checked === "indeterminate" ? "–" : "✓"}
          </span>
        </span>
      </CheckboxPrimitive>
      {(label || description || children) && (
        <span className="maivand-harbor-checkbox-copy">
          {label && (
            <span className="maivand-harbor-checkbox-label" id={labelId}>
              {label}
            </span>
          )}
          {description && (
            <span className="maivand-harbor-checkbox-description" id={descriptionId}>
              {description}
            </span>
          )}
          {children}
        </span>
      )}
    </span>
  );
});
Checkbox.displayName = "Checkbox";
