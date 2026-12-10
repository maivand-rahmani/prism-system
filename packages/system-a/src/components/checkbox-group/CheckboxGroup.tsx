"use client";

import * as React from "react";
import {
  cn,
  useComposedRefs,
  type CheckboxGroupItemProps,
  type CheckboxGroupProps,
} from "@prism-system/ui-core";

export type { CheckboxGroupProps, CheckboxGroupItemProps };

const DEFAULT_REQUIRED_MESSAGE = "Select at least one option.";

interface CheckboxGroupContextValue {
  name: string | undefined;
  selected: readonly string[];
  invalid: boolean;
  resetVersion: number;
  toggle: (value: string, checked: boolean) => void;
}

const CheckboxGroupContext = React.createContext<CheckboxGroupContextValue | null>(null);

function useCheckboxGroup(): CheckboxGroupContextValue {
  const context = React.useContext(CheckboxGroupContext);
  if (!context) throw new Error("CheckboxGroup.Item must be used inside CheckboxGroup.");
  return context;
}

const CheckboxGroupRoot = React.forwardRef<HTMLFieldSetElement, CheckboxGroupProps>(
  function CheckboxGroup(
    {
      id: providedId,
      className,
      legend,
      name,
      value,
      defaultValue,
      onValueChange,
      required = false,
      requiredMessage,
      invalid = false,
      hint,
      error,
      children,
      disabled,
      form: formAssociation,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) {
    const generatedId = React.useId();
    const id = providedId || `maivand-a-checkbox-group-${generatedId.replace(/:/g, "")}`;
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const fieldsetRef = React.useRef<HTMLFieldSetElement | null>(null);
    const itemsRef = React.useRef<HTMLDivElement | null>(null);
    const composedRef = useComposedRefs(ref, fieldsetRef);
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = React.useState<string[]>(() =>
      defaultValue ? [...defaultValue] : [],
    );
    const [resetVersion, setResetVersion] = React.useState(0);
    const selected = React.useMemo<readonly string[]>(
      () => (isControlled ? (value ?? []) : uncontrolledValue),
      [isControlled, uncontrolledValue, value],
    );
    const hasError = Boolean(error || invalid || ariaInvalid === true || ariaInvalid === "true");
    const describedBy =
      [error ? errorId : null, !error && hint ? hintId : null, ariaDescribedBy]
        .filter(Boolean)
        .join(" ") || undefined;

    // Only the group's own top-level items participate in its selection and
    // required rule; a nested CheckboxGroup owns its inputs separately.
    const getGroupInputs = React.useCallback((): HTMLInputElement[] => {
      const items = itemsRef.current;
      if (!items) return [];
      return Array.from(items.children)
        .filter((child) => child.classList.contains("maivand-a-checkbox-group-item"))
        .map((child) =>
          child.querySelector<HTMLInputElement>(
            ":scope > .maivand-a-checkbox-group-control > .maivand-a-checkbox-group-input",
          ),
        )
        .filter((input): input is HTMLInputElement => input !== null);
    }, []);

    // Enforce `required` through native constraint validation on the first
    // enabled checkbox, as the contract requires. Disabled items never count.
    const syncValidity = React.useCallback(() => {
      const inputs = getGroupInputs();
      const enabledInputs = inputs.filter((input) => !input.disabled);
      const firstEnabled = enabledInputs[0];
      const hasEnabledSelection = enabledInputs.some((input) => input.checked);
      const message =
        required && !hasEnabledSelection ? (requiredMessage ?? DEFAULT_REQUIRED_MESSAGE) : "";
      for (const input of inputs) input.setCustomValidity("");
      if (message && firstEnabled) firstEnabled.setCustomValidity(message);
    }, [getGroupInputs, required, requiredMessage]);

    React.useEffect(() => {
      syncValidity();
    }, [syncValidity, selected, children, disabled]);

    React.useEffect(() => {
      const form = fieldsetRef.current?.form;
      if (!form) return;
      const handleReset = (event: Event) => {
        // The reset algorithm and every listener finish before this microtask;
        // by then a cancelled reset can be recognized.
        queueMicrotask(() => {
          if (event.defaultPrevented) return;
          if (isControlled) {
            // Controlled groups keep their caller-owned selection; re-render
            // the items so the browser's reset cannot leave them visually out
            // of sync with `value`.
            setResetVersion((version) => version + 1);
            return;
          }
          const nextValue = defaultValue ? [...defaultValue] : [];
          setUncontrolledValue(nextValue);
          // Re-apply the uncontrolled default after the browser's own reset
          // action and re-evaluate the group's native required validity.
          for (const input of getGroupInputs()) {
            input.checked = nextValue.includes(input.value);
          }
          syncValidity();
        });
      };
      form.addEventListener("reset", handleReset);
      return () => form.removeEventListener("reset", handleReset);
    }, [defaultValue, formAssociation, getGroupInputs, isControlled, syncValidity]);

    const toggle = React.useCallback(
      (itemValue: string, checked: boolean) => {
        const current = isControlled ? Array.from(value ?? []) : uncontrolledValue;
        const next = checked
          ? current.includes(itemValue)
            ? current
            : [...current, itemValue]
          : current.filter((entry) => entry !== itemValue);
        if (!isControlled) setUncontrolledValue(next);
        onValueChange?.(next);
      },
      [isControlled, onValueChange, uncontrolledValue, value],
    );

    const contextValue = React.useMemo<CheckboxGroupContextValue>(
      () => ({ name, selected, invalid: hasError, resetVersion, toggle }),
      [hasError, name, resetVersion, selected, toggle],
    );

    return (
      <CheckboxGroupContext.Provider value={contextValue}>
        <fieldset
          {...props}
          ref={composedRef}
          id={id}
          className={cn("maivand-a-ui", "maivand-a-checkbox-group", className)}
          disabled={disabled}
          form={formAssociation}
          aria-describedby={describedBy}
          aria-invalid={hasError ? true : undefined}
          aria-required={required ? true : undefined}
        >
          <legend className="maivand-a-checkbox-group-legend">{legend}</legend>
          <div ref={itemsRef} className="maivand-a-checkbox-group-items">
            {children}
          </div>
          {error ? (
            <p id={errorId} role="alert" className="maivand-a-checkbox-group-error">
              {error}
            </p>
          ) : hint ? (
            <p id={hintId} className="maivand-a-checkbox-group-hint">
              {hint}
            </p>
          ) : null}
        </fieldset>
      </CheckboxGroupContext.Provider>
    );
  },
);
CheckboxGroupRoot.displayName = "CheckboxGroup";

export const CheckboxGroupItem = React.forwardRef<HTMLInputElement, CheckboxGroupItemProps>(
  function CheckboxGroupItem(
    {
      id: providedId,
      className,
      value,
      label,
      description,
      onChange,
      disabled,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      ...props
    },
    ref,
  ) {
    const group = useCheckboxGroup();
    const generatedId = React.useId();
    const id = providedId || `maivand-a-checkbox-group-item-${generatedId.replace(/:/g, "")}`;
    const labelId = `${id}-label`;
    const descriptionId = `${id}-description`;
    const checked = group.selected.includes(value);
    const isInvalid = group.invalid || ariaInvalid === true || ariaInvalid === "true";
    const describedBy =
      [description ? descriptionId : null, ariaDescribedBy].filter(Boolean).join(" ") || undefined;

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(event);
      if (event.defaultPrevented) return;
      group.toggle(value, event.currentTarget.checked);
    };

    return (
      <label className="maivand-a-checkbox-group-item">
        <span className="maivand-a-checkbox-group-control">
          <input
            {...props}
            ref={ref}
            id={id}
            type="checkbox"
            name={group.name}
            value={value}
            checked={checked}
            onChange={handleChange}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy || (ariaLabel ? undefined : labelId)}
            aria-describedby={describedBy}
            aria-invalid={isInvalid ? true : undefined}
            className={cn("maivand-a-checkbox-group-input", className)}
          />
          <span className="maivand-a-checkbox-group-box" aria-hidden="true">
            <span className="maivand-a-checkbox-group-mark" />
          </span>
        </span>
        <span className="maivand-a-checkbox-group-copy">
          <span id={labelId} className="maivand-a-checkbox-group-label">
            {label}
          </span>
          {description ? (
            <span id={descriptionId} className="maivand-a-checkbox-group-description">
              {description}
            </span>
          ) : null}
        </span>
      </label>
    );
  },
);
CheckboxGroupItem.displayName = "CheckboxGroupItem";

export const CheckboxGroup = Object.assign(CheckboxGroupRoot, {
  Item: CheckboxGroupItem,
});
