/**
 * Compile-time check that the web contract keeps the shared semantic props.
 *
 * `@prism-system/contract` defines what a prop means on every platform; this
 * package adds DOM props and web-specific documentation. For each component
 * below, the shared props must exist on the web props with exactly the same
 * type, so a change on one side fails the typecheck instead of drifting.
 *
 * Nothing here ships: `tsconfig.build.json` excludes `*.test.ts`.
 */
import type * as Shared from "@prism-system/contract";
import type * as Web from "./index.js";

type Same<Left, Right> = [Left] extends [Right] ? ([Right] extends [Left] ? true : false) : false;

/** The shared props of a web contract, compared member by member of a union. */
type Conforms<SharedProps, WebProps> = {
  [Key in keyof SharedProps]-?: Key extends keyof WebProps
    ? Same<SharedProps[Key], WebProps[Key]>
    : false;
}[keyof SharedProps];

/** Accepts only `true`; `false` or `boolean` names a drifting contract. */
type Expect<Result extends true> = Result;

export type SharedPropConformance = [
  Expect<Conforms<Shared.ButtonSharedProps, Web.ButtonProps>>,
  Expect<Conforms<Shared.InputSharedProps, Web.InputProps>>,
  Expect<Conforms<Shared.TextareaSharedProps, Web.TextareaProps>>,
  Expect<Conforms<Shared.CardSharedProps, Web.CardProps>>,
  Expect<Conforms<Shared.BadgeSharedProps, Web.BadgeProps>>,
  Expect<Conforms<Shared.CheckboxSharedProps, Web.CheckboxProps>>,
  Expect<Conforms<Shared.SwitchSharedProps, Web.SwitchProps>>,
  Expect<Conforms<Shared.RadioGroupSharedProps, Web.RadioGroupProps>>,
  Expect<Conforms<Shared.SelectSharedProps, Web.SelectProps>>,
  Expect<Conforms<Shared.TabsSharedProps, Web.TabsProps>>,
  Expect<Conforms<Shared.ComboboxSharedProps, Web.ComboboxProps>>,
  Expect<Conforms<Shared.OptionSharedProps, Web.SelectItemProps>>,
  Expect<Conforms<Shared.OptionSharedProps, Web.ComboboxItemProps>>,
  Expect<Conforms<Shared.OpenStateProps, Web.DialogProps>>,
  Expect<Conforms<Shared.OpenStateProps, Web.AlertDialogProps>>,
  Expect<Conforms<Shared.OpenStateProps, Web.PopoverProps>>,
  Expect<Conforms<Shared.OpenStateProps, Web.DropdownMenuProps>>,
  Expect<Conforms<Shared.OpenStateProps, Web.TooltipProps>>,
  Expect<Conforms<Shared.SeparatorSharedProps, Web.SeparatorProps>>,
  Expect<Conforms<Shared.HeadingSharedProps, Web.HeadingProps>>,
  Expect<Conforms<Shared.StackSharedProps, Web.StackProps>>,
  Expect<Conforms<Shared.AspectRatioSharedProps, Web.AspectRatioProps>>,
  Expect<Conforms<Shared.FormFieldSharedProps, Web.FormFieldProps>>,
  Expect<Conforms<Shared.AlertSharedProps, Web.AlertProps>>,
  Expect<Conforms<Shared.ProgressSharedProps, Web.ProgressProps>>,
  Expect<Conforms<Shared.SpinnerSharedProps, Web.SpinnerProps>>,
  Expect<Conforms<Shared.ToastSharedProps, Web.ToastProps>>,
  Expect<Conforms<Shared.AccordionSingleSharedProps, Web.AccordionSingleProps>>,
  Expect<Conforms<Shared.AccordionMultipleSharedProps, Web.AccordionMultipleProps>>,
  Expect<Conforms<Shared.ToggleGroupSingleSharedProps, Web.ToggleGroupSingleProps>>,
  Expect<Conforms<Shared.ToggleGroupMultipleSharedProps, Web.ToggleGroupMultipleProps>>,
  Expect<Conforms<Shared.TagGroupSharedProps, Web.TagGroupProps>>,
  Expect<Conforms<Shared.TreeViewSharedProps, Web.TreeViewProps>>,
  Expect<Conforms<Shared.CheckboxGroupSharedProps, Web.CheckboxGroupProps>>,
  Expect<Conforms<Shared.SearchFieldSharedProps, Web.SearchFieldProps>>,
  Expect<Conforms<Shared.DateRangePickerSharedProps, Web.DateRangePickerProps>>,
  Expect<Conforms<Shared.RangeSliderSharedProps, Web.RangeSliderProps>>,
];
