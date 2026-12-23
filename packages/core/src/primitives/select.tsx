"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";

import { useComposedRefs } from "../hooks/useComposedRefs.js";
import { cn } from "../utils/cn.js";
import { useResolvedDirection, type DirectionAnchor } from "./direction.js";

/** Raw Radix namespace, exposed for advanced composition in design systems. */
export { SelectPrimitive };

const SelectAnchorContext = React.createContext<DirectionAnchor | null>(null);

/**
 * Unstyled adapters over `@radix-ui/react-select`.
 *
 * Radix owns the combobox/listbox keyboard model, typeahead, collision-aware
 * positioning, and `aria-*` wiring. Core only merges `className`, maps the
 * contract's `size`/`invalid` semantics to `data-*`/`aria-invalid`, and adds
 * stable `data-slot` markers.
 *
 * `SelectGroup` and `SelectValue` are Radix components whose props already match
 * the contract. `Select` is Radix's root, following the direction of the page
 * around its trigger unless `dir` is given; the list opens in a portal and
 * carries that direction with it.
 */
export function Select({ dir, ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const { direction, attribute, setAnchor } = useResolvedDirection(dir);
  const anchor = React.useMemo(() => ({ attribute, setAnchor }), [attribute, setAnchor]);
  return (
    <SelectAnchorContext.Provider value={anchor}>
      <SelectPrimitive.Root dir={direction} {...props} />
    </SelectAnchorContext.Provider>
  );
}
Select.displayName = "Select";
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export interface SelectTriggerBaseProps extends React.ComponentPropsWithoutRef<
  typeof SelectPrimitive.Trigger
> {
  size?: "sm" | "md" | "lg";
  /** Marks the control as invalid and sets `aria-invalid`. */
  invalid?: boolean;
  /** Accepted for contract compatibility; rendered by `SelectValue`. */
  placeholder?: React.ReactNode;
}

export const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  SelectTriggerBaseProps
>(function SelectTrigger(
  { className, size = "md", invalid = false, placeholder: _placeholder, ...props },
  ref,
) {
  const anchor = React.useContext(SelectAnchorContext);
  return (
    <SelectPrimitive.Trigger
      ref={useComposedRefs(ref, anchor?.setAnchor)}
      {...(anchor && { dir: anchor.attribute })}
      data-slot="select-trigger"
      data-size={size}
      data-invalid={invalid || undefined}
      aria-invalid={invalid || undefined}
      className={cn(className)}
      {...props}
    />
  );
});
SelectTrigger.displayName = "SelectTrigger";

/**
 * Radix requires `Select.Viewport` inside `Select.Content`: the viewport owns
 * the collection slot that registers items for keyboard navigation, typeahead,
 * and scroll buttons. Core renders it here so every design system gets a
 * working listbox without exposing another compound member.
 */
export const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(function SelectContent({ className, children, ...props }, ref) {
  return (
    <SelectPrimitive.Content
      ref={ref}
      data-slot="select-content"
      className={cn(className)}
      {...props}
    >
      <SelectPrimitive.Viewport data-slot="select-viewport">{children}</SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  );
});
SelectContent.displayName = "SelectContent";

export const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(function SelectLabel({ className, ...props }, ref) {
  return (
    <SelectPrimitive.Label
      ref={ref}
      data-slot="select-label"
      className={cn(className)}
      {...props}
    />
  );
});
SelectLabel.displayName = "SelectLabel";

export const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(function SelectItem({ className, children, ...props }, ref) {
  return (
    <SelectPrimitive.Item ref={ref} data-slot="select-item" className={cn(className)} {...props}>
      <SelectPrimitive.ItemText data-slot="select-item-text">{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
});
SelectItem.displayName = "SelectItem";

export const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(function SelectSeparator({ className, ...props }, ref) {
  return (
    <SelectPrimitive.Separator
      ref={ref}
      data-slot="select-separator"
      className={cn(className)}
      {...props}
    />
  );
});
SelectSeparator.displayName = "SelectSeparator";
