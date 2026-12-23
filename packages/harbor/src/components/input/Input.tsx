"use client";

import * as React from "react";
import {
  Input as InputPrimitive,
  cn,
  type InputProps as CoreInputProps,
} from "@prism-system/ui-core";

const ui = "maivand-harbor-ui";

interface FieldMessageProps {
  id: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
}

function FieldMessage({ id, hint, error }: FieldMessageProps) {
  if (error)
    return (
      <span className="maivand-harbor-error" id={`${id}-error`} role="alert">
        {error}
      </span>
    );
  if (hint)
    return (
      <span className="maivand-harbor-hint" id={`${id}-hint`}>
        {hint}
      </span>
    );
  return null;
}

export interface InputProps extends CoreInputProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    id: providedId,
    label,
    hint,
    error,
    invalid = false,
    size = "md",
    startAdornment,
    endAdornment,
    ...props
  },
  ref,
) {
  const generatedId = React.useId();
  const id = providedId || `maivand-harbor-input-${generatedId.replace(/:/g, "")}`;
  const hasError = Boolean(
    error || invalid || props["aria-invalid"] === true || props["aria-invalid"] === "true",
  );
  const describedBy =
    [error ? `${id}-error` : hint ? `${id}-hint` : null, props["aria-describedby"]]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={cn(ui, "maivand-harbor-field")}>
      {label && (
        <label className="maivand-harbor-label" htmlFor={id}>
          {label}
        </label>
      )}
      <div
        className={cn(
          "maivand-harbor-control",
          `maivand-harbor-control-${size}`,
          hasError && "maivand-harbor-control-error",
        )}
      >
        {startAdornment && (
          <span className="maivand-harbor-adornment" aria-hidden="true">
            {startAdornment}
          </span>
        )}
        <InputPrimitive
          ref={ref}
          id={id}
          size={size}
          invalid={hasError}
          className={cn("maivand-harbor-input", className)}
          {...props}
          aria-describedby={describedBy}
        />
        {endAdornment && <span className="maivand-harbor-adornment">{endAdornment}</span>}
      </div>
      <FieldMessage id={id} hint={hint} error={error} />
    </div>
  );
});
Input.displayName = "Input";
