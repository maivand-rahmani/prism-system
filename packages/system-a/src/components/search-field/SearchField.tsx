"use client";

import * as React from "react";
import { cn, useComposedRefs, type SearchFieldProps } from "@prism-system/ui-core";
import { CloseIcon } from "../../icons/Close.js";
import { SearchIcon } from "../../icons/Search.js";

export type { SearchFieldProps };

const DEFAULT_CLEAR_LABEL = "Clear search";

/** Set the value through the native setter so React's value tracker sees the change. */
function setNativeInputValue(input: HTMLInputElement, value: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  if (descriptor?.set) {
    descriptor.set.call(input, value);
  } else {
    input.value = value;
  }
}

export const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  function SearchField(
    {
      id: providedId,
      label,
      hideLabel = false,
      hint,
      error,
      invalid = false,
      value,
      defaultValue,
      onValueChange,
      onChange,
      clearLabel = DEFAULT_CLEAR_LABEL,
      className,
      disabled,
      readOnly,
      form: formAssociation,
      type: _type,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) {
    const generatedId = React.useId();
    const id = providedId || `maivand-a-search-field-${generatedId.replace(/:/g, "")}`;
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const composedRef = useComposedRefs(ref, inputRef);
    const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue ?? "");
    const isControlled = value !== undefined;
    const currentValue = (isControlled ? value : uncontrolledValue) ?? "";
    const hasError = Boolean(error || invalid || ariaInvalid === true || ariaInvalid === "true");
    const showClear = currentValue.length > 0 && !disabled && !readOnly;
    const describedBy =
      [error ? errorId : null, !error && hint ? hintId : null, ariaDescribedBy]
        .filter(Boolean)
        .join(" ") || undefined;

    React.useEffect(() => {
      if (isControlled) return;
      const form = inputRef.current?.form;
      if (!form) return;
      const handleReset = () => {
        const nextValue = defaultValue ?? "";
        setUncontrolledValue(nextValue);
        // The browser performs its own reset after this event; restore the
        // uncontrolled default once that default action has completed.
        queueMicrotask(() => {
          const input = inputRef.current;
          if (input) setNativeInputValue(input, nextValue);
        });
      };
      form.addEventListener("reset", handleReset);
      return () => form.removeEventListener("reset", handleReset);
    }, [defaultValue, formAssociation, isControlled]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(event);
      const nextValue = event.currentTarget.value;
      if (!isControlled) setUncontrolledValue(nextValue);
      onValueChange?.(nextValue);
    };

    const handleClear = () => {
      const input = inputRef.current;
      if (!input || input.disabled || input.readOnly) return;
      setNativeInputValue(input, "");
      // Route clearing through the native input event so onChange and
      // onValueChange observe exactly the same path as typing.
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    };

    return (
      <div className="maivand-a-ui maivand-a-search-field">
        <label
          className={cn(
            "maivand-a-search-field-label",
            hideLabel && "maivand-a-search-field-label-hidden",
          )}
          htmlFor={id}
        >
          {label}
        </label>
        <div
          className={cn(
            "maivand-a-search-field-control",
            hasError && "maivand-a-search-field-control-invalid",
          )}
        >
          <span className="maivand-a-search-field-icon" aria-hidden="true">
            <SearchIcon />
          </span>
          <input
            enterKeyHint="search"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            {...props}
            ref={composedRef}
            id={id}
            type="search"
            className={cn("maivand-a-search-field-input", className)}
            value={currentValue}
            onChange={handleChange}
            disabled={disabled}
            readOnly={readOnly}
            form={formAssociation}
            aria-describedby={describedBy}
            aria-invalid={hasError ? true : undefined}
          />
          {showClear && (
            <button
              type="button"
              className="maivand-a-search-field-clear"
              aria-label={clearLabel}
              onClick={handleClear}
            >
              <CloseIcon />
            </button>
          )}
        </div>
        {error ? (
          <p id={errorId} role="alert" className="maivand-a-search-field-error">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="maivand-a-search-field-hint">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
SearchField.displayName = "SearchField";
