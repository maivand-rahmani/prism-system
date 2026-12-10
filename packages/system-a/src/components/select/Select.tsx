"use client";

import * as React from "react";
import {
  Select as SelectRootPrimitive,
  SelectPrimitive as SelectNamespace,
  SelectContent as SelectContentPrimitive,
  SelectGroup as SelectGroupPrimitive,
  SelectItem as SelectItemPrimitive,
  SelectLabel as SelectLabelPrimitive,
  SelectSeparator as SelectSeparatorPrimitive,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue as SelectValuePrimitive,
  cn,
  type SelectContentProps as CoreSelectContentProps,
  type SelectGroupProps as CoreSelectGroupProps,
  type SelectItemProps as CoreSelectItemProps,
  type SelectLabelProps as CoreSelectLabelProps,
  type SelectProps as CoreSelectProps,
  type SelectSeparatorProps as CoreSelectSeparatorProps,
  type SelectTriggerProps as CoreSelectTriggerProps,
  type SelectValueProps as CoreSelectValueProps,
} from "@prism-system/ui-core";

import { ChevronDownIcon } from "../../icons/ChevronDown.js";

/**
 * Popper defaults this package applies to the listbox, kept internal so the
 * published `SelectContentProps` stays identical to the core contract: the
 * panel sits 8px below its trigger and keeps 16px from the viewport edge.
 */
const SELECT_POPPER_DEFAULTS = { sideOffset: 8, collisionPadding: 16 } as const;

export interface SelectProps extends CoreSelectProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
  id?: string;
}
interface SelectFieldContextValue {
  id: string;
  size: "sm" | "md" | "lg";
  invalid: boolean;
  messageId?: string;
  placeholder?: React.ReactNode;
}
const SelectFieldContext = React.createContext<SelectFieldContextValue | undefined>(undefined);
const SelectRoot = function Select({
  className,
  label,
  hint,
  error,
  size = "md",
  id: providedId,
  invalid = false,
  placeholder,
  children,
  ...props
}: SelectProps) {
  const generatedId = React.useId();
  const id = providedId || `maivand-a-select-${generatedId.replace(/:/g, "")}`;
  const messageId = error || hint ? `${id}-message` : undefined;
  const hasError = invalid || Boolean(error);
  return (
    <div className={cn("maivand-a-ui maivand-a-select-field", className)}>
      {label && (
        <label className="maivand-a-label" htmlFor={id}>
          {label}
        </label>
      )}
      <SelectFieldContext.Provider value={{ id, size, invalid: hasError, messageId, placeholder }}>
        <SelectRootPrimitive {...props}>{children}</SelectRootPrimitive>
      </SelectFieldContext.Provider>
      {(error || hint) && (
        <span
          id={messageId}
          className={error ? "maivand-a-error" : "maivand-a-hint"}
          role={error ? "alert" : undefined}
        >
          {error || hint}
        </span>
      )}
    </div>
  );
};
SelectRoot.displayName = "Select";
export const SelectTrigger = React.forwardRef<HTMLButtonElement, CoreSelectTriggerProps>(
  function SelectTrigger(
    { className, size, invalid, id: providedId, asChild = false, children, ...props },
    ref,
  ) {
    const field = React.useContext(SelectFieldContext);
    const resolvedSize = size ?? field?.size ?? "md";
    const resolvedInvalid = invalid ?? field?.invalid ?? false;
    const describedBy =
      [props["aria-describedby"], field?.messageId].filter(Boolean).join(" ") || undefined;
    return (
      <SelectTriggerPrimitive
        ref={ref}
        size={resolvedSize}
        invalid={resolvedInvalid}
        id={providedId || field?.id}
        asChild={asChild}
        className={cn("maivand-a-select-trigger", `maivand-a-input-${resolvedSize}`, className)}
        {...props}
        aria-describedby={describedBy}
      >
        {asChild ? (
          children
        ) : (
          <>
            {children}
            <ChevronDownIcon className="maivand-a-select-chevron" />
          </>
        )}
      </SelectTriggerPrimitive>
    );
  },
);
export const SelectValue = React.forwardRef<HTMLSpanElement, CoreSelectValueProps>(
  function SelectValue({ className, ...props }, ref) {
    const field = React.useContext(SelectFieldContext);
    return (
      <span ref={ref} className={cn("maivand-a-select-value", className)}>
        <SelectValuePrimitive placeholder={field?.placeholder} {...props} />
      </span>
    );
  },
);
export const SelectContent = React.forwardRef<HTMLDivElement, CoreSelectContentProps>(
  function SelectContent({ className, forceMount, position = "popper", ...props }, ref) {
    return (
      <SelectNamespace.Portal {...(forceMount ? { forceMount: true } : {})}>
        <SelectContentPrimitive
          ref={ref}
          {...SELECT_POPPER_DEFAULTS}
          className={cn("maivand-a-ui maivand-a-select-content", className)}
          position={position}
          {...props}
          {...(forceMount ? { forceMount: true } : {})}
        />
      </SelectNamespace.Portal>
    );
  },
);
export const SelectGroup = React.forwardRef<HTMLDivElement, CoreSelectGroupProps>(
  function SelectGroup({ className, ...props }, ref) {
    return (
      <SelectGroupPrimitive
        ref={ref}
        className={cn("maivand-a-select-group", className)}
        {...props}
      />
    );
  },
);
export const SelectLabel = React.forwardRef<HTMLDivElement, CoreSelectLabelProps>(
  function SelectLabel({ className, ...props }, ref) {
    return (
      <SelectLabelPrimitive
        ref={ref}
        className={cn("maivand-a-select-label", className)}
        {...props}
      />
    );
  },
);
export const SelectItem = React.forwardRef<HTMLDivElement, CoreSelectItemProps>(function SelectItem(
  { className, ...props },
  ref,
) {
  return (
    <SelectItemPrimitive ref={ref} className={cn("maivand-a-select-item", className)} {...props} />
  );
});
export const SelectSeparator = React.forwardRef<HTMLDivElement, CoreSelectSeparatorProps>(
  function SelectSeparator({ className, ...props }, ref) {
    return (
      <SelectSeparatorPrimitive
        ref={ref}
        className={cn("maivand-a-select-separator", className)}
        {...props}
      />
    );
  },
);
export const Select = Object.assign(SelectRoot, {
  Trigger: SelectTrigger,
  Value: SelectValue,
  Content: SelectContent,
  Group: SelectGroup,
  Label: SelectLabel,
  Item: SelectItem,
  Separator: SelectSeparator,
});
