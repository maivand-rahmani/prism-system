"use client";

import * as React from "react";
import {
  Textarea as TextareaPrimitive,
  cn,
  type TextareaProps as CoreTextareaProps,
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

export interface TextareaProps extends CoreTextareaProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, id: providedId, label, hint, error, invalid = false, size = "md", ...props },
  ref,
) {
  const generatedId = React.useId();
  const id = providedId || `maivand-harbor-textarea-${generatedId.replace(/:/g, "")}`;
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
      <TextareaPrimitive
        ref={ref}
        id={id}
        size={size}
        invalid={hasError}
        className={cn("maivand-harbor-textarea", className)}
        {...props}
        aria-describedby={describedBy}
      />
      <FieldMessage id={id} hint={hint} error={error} />
    </div>
  );
});
Textarea.displayName = "Textarea";
