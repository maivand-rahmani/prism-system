/**
 * Shared semantic props.
 *
 * Each interface holds only what means the same thing on every platform:
 * controlled state, named variants, sizes, and slots. The web contract in
 * `@prism-system/ui-core` intersects these with native DOM props, and the
 * native contract in `@prism-system/native-core` intersects them with React
 * Native props. A prop whose value or timing differs by platform (DOM events,
 * portals, element names, form serialization) belongs to that platform's
 * contract and never appears here.
 */
import type { ReactNode } from "react";

/** Shared control sizes. */
export type Size = "sm" | "md" | "lg";

/** Shared orientation. */
export type Orientation = "horizontal" | "vertical";

/** Text direction. */
export type Direction = "ltr" | "rtl";

/** Tri-state checked value. */
export type CheckedState = boolean | "indeterminate";

/** Open state shared by every overlay. */
export interface OpenStateProps {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Validation and availability state shared by every field. */
export interface FieldStateProps {
  disabled?: boolean;
  required?: boolean;
  /** Marks the control invalid and exposes that state to assistive technology. */
  invalid?: boolean;
}

/**
 * `primary` is the main call to action, `destructive` marks irreversible
 * actions, and `link` renders as an inline text-styled action.
 */
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = Size | "icon";

export interface ButtonSharedProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Busy state. The accessible name stays stable while loading. */
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export interface InputSharedProps {
  size?: Size;
  invalid?: boolean;
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
}

export interface TextareaSharedProps {
  size?: Size;
  invalid?: boolean;
  /** Grows with its content. */
  autoResize?: boolean;
}

export type CardVariant = "default" | "muted" | "outline" | "elevated" | "interactive";
export type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardSharedProps {
  variant?: CardVariant;
  padding?: CardPadding;
}

export type BadgeVariant =
  "default" | "secondary" | "success" | "warning" | "danger" | "info" | "outline";
export type BadgeSize = "sm" | "md";

export interface BadgeSharedProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
}

export interface CheckboxSharedProps extends FieldStateProps {
  checked?: CheckedState;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: CheckedState) => void;
  size?: Size;
}

export interface SwitchSharedProps extends FieldStateProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: Size;
}

/** Single string value shared by RadioGroup, Tabs, and similar controls. */
export interface SingleValueProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface RadioGroupSharedProps extends SingleValueProps {
  required?: boolean;
  disabled?: boolean;
  orientation?: Orientation;
}

export interface SelectSharedProps extends SingleValueProps, OpenStateProps, FieldStateProps {
  placeholder?: ReactNode;
}

export interface TabsSharedProps extends SingleValueProps {
  orientation?: Orientation;
}

export interface ComboboxSharedProps extends SingleValueProps, OpenStateProps, FieldStateProps {
  /** Query text. It filters and displays; it never becomes the value by itself. */
  inputValue?: string;
  defaultInputValue?: string;
  onInputValueChange?: (inputValue: string) => void;
  requiredMessage?: string;
}

/** An option inside Select, Combobox, and similar lists. */
export interface OptionSharedProps {
  value: string;
  disabled?: boolean;
  /** Plain text used for search and for announcing the option. */
  textValue?: string;
}

export interface SeparatorSharedProps {
  orientation?: Orientation;
  /** Removes the separator from the accessibility tree. */
  decorative?: boolean;
}

/** Semantic heading level. It is never a visual size. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeadingSharedProps {
  level: HeadingLevel;
}

export interface StackSharedProps {
  /** Flow direction. Implementations default to `"vertical"`. */
  direction?: Orientation;
  /** Allows items to wrap. Implementations default to `false`. */
  wrap?: boolean;
}

export interface AspectRatioSharedProps {
  /** Positive width-to-height ratio. Implementations default to `1`. */
  ratio?: number;
}

export type FormFieldSharedProps = FieldStateProps;

/** Meaning of an Alert announcement: polite by default, assertive for `"alert"`. */
export type LiveRole = "status" | "alert";

export interface AlertSharedProps {
  role?: LiveRole;
}

export interface ProgressSharedProps {
  /** `undefined` or `null` is indeterminate; other values clamp to `0..max`. */
  value?: number | null;
  /** Upper bound. Implementations default to `100`. */
  max?: number;
}

export interface SpinnerSharedProps {
  /** Accessible name of the pending work. */
  label: string;
}

export interface ToastSharedProps extends OpenStateProps {
  /** Auto-dismiss duration in milliseconds; `null` disables it. */
  duration?: number | null;
  role?: LiveRole;
}

export interface AccordionSingleSharedProps extends SingleValueProps {
  type: "single";
  /** Allows closing the open item. */
  collapsible?: boolean;
}

export interface AccordionMultipleSharedProps {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  collapsible?: never;
}

export type AccordionSharedProps = AccordionSingleSharedProps | AccordionMultipleSharedProps;

export interface ToggleGroupSingleSharedProps extends SingleValueProps {
  type: "single";
  disabled?: boolean;
  orientation?: Orientation;
}

export interface ToggleGroupMultipleSharedProps {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  disabled?: boolean;
  orientation?: Orientation;
}

export type ToggleGroupSharedProps = ToggleGroupSingleSharedProps | ToggleGroupMultipleSharedProps;

export interface TagGroupItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface TagGroupSharedProps {
  label: ReactNode;
  items: readonly TagGroupItem[];
  onRemove?: (value: string) => void;
  /** Builds the accessible name of a remove control. */
  removeLabel?: (label: string) => string;
  emptyLabel?: ReactNode;
}

export interface TreeViewNode {
  value: string;
  label: string;
  disabled?: boolean;
  children?: readonly TreeViewNode[];
}

export interface TreeViewSharedProps {
  label: ReactNode;
  nodes: readonly TreeViewNode[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  expandedValues?: readonly string[];
  defaultExpandedValues?: readonly string[];
  onExpandedValuesChange?: (values: string[]) => void;
}

export interface CheckboxGroupSharedProps {
  legend: ReactNode;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  required?: boolean;
  requiredMessage?: string;
  invalid?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
}

export interface SearchFieldSharedProps {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  invalid?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  clearLabel?: string;
}

/** `[start, end]` as ISO `YYYY-MM-DD` strings; an empty string is unset. */
export type DateRangePickerValue = [start: string, end: string];

export interface DateRangePickerSharedProps extends FieldStateProps {
  label: ReactNode;
  startLabel?: ReactNode;
  endLabel?: ReactNode;
  value?: DateRangePickerValue;
  defaultValue?: DateRangePickerValue;
  onValueChange?: (value: DateRangePickerValue) => void;
  min?: string;
  max?: string;
  error?: ReactNode;
  hint?: ReactNode;
  rangeErrorMessage?: string;
  invalidDateMessage?: string;
  readOnly?: boolean;
}

export type RangeSliderValue = [number, number];

export interface RangeSliderSharedProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  invalid?: boolean;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
  value?: RangeSliderValue;
  defaultValue?: RangeSliderValue;
  onValueChange?: (value: RangeSliderValue) => void;
  startLabel?: string;
  endLabel?: string;
}
