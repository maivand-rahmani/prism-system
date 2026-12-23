/**
 * The native component map.
 *
 * Compound parts are static members of the root, exactly as on the web, so a
 * composition reads the same on both platforms. Parts that exist only for DOM
 * structure (`Dialog.Portal`, `Dialog.Overlay`, `Switch.Thumb`,
 * `RadioGroup.Indicator`) are not part of the native contract.
 */
import type { ComponentType } from "react";

import type * as Props from "./props.js";

/** Contracts of the agreed native base set, in canonical order. */
export interface NativeCoreComponents {
  Button: ComponentType<Props.NativeButtonProps>;
  Input: ComponentType<Props.NativeInputProps>;
  Textarea: ComponentType<Props.NativeTextareaProps>;
  Card: ComponentType<Props.NativeCardProps> & {
    Header: ComponentType<Props.NativeCardHeaderProps>;
    Title: ComponentType<Props.NativeCardTitleProps>;
    Description: ComponentType<Props.NativeCardDescriptionProps>;
    Content: ComponentType<Props.NativeCardContentProps>;
    Footer: ComponentType<Props.NativeCardFooterProps>;
  };
  Badge: ComponentType<Props.NativeBadgeProps>;
  Checkbox: ComponentType<Props.NativeCheckboxProps>;
  RadioGroup: ComponentType<Props.NativeRadioGroupProps> & {
    Item: ComponentType<Props.NativeRadioGroupItemProps>;
  };
  Switch: ComponentType<Props.NativeSwitchProps>;
  Select: ComponentType<Props.NativeSelectProps> & {
    Trigger: ComponentType<Props.NativeSelectTriggerProps>;
    Value: ComponentType<Props.NativeSelectValueProps>;
    Content: ComponentType<Props.NativeSelectContentProps>;
    Group: ComponentType<Props.NativeSelectGroupProps>;
    Label: ComponentType<Props.NativeSelectLabelProps>;
    Item: ComponentType<Props.NativeSelectItemProps>;
    Separator: ComponentType<Props.NativeSelectSeparatorProps>;
  };
  Tabs: ComponentType<Props.NativeTabsProps> & {
    List: ComponentType<Props.NativeTabsListProps>;
    Trigger: ComponentType<Props.NativeTabsTriggerProps>;
    Content: ComponentType<Props.NativeTabsContentProps>;
  };
  Dialog: ComponentType<Props.NativeDialogProps> & {
    Trigger: ComponentType<Props.NativeDialogTriggerProps>;
    Content: ComponentType<Props.NativeDialogContentProps>;
    Header: ComponentType<Props.NativeDialogHeaderProps>;
    Footer: ComponentType<Props.NativeDialogFooterProps>;
    Title: ComponentType<Props.NativeDialogTitleProps>;
    Description: ComponentType<Props.NativeDialogDescriptionProps>;
    Close: ComponentType<Props.NativeDialogCloseProps>;
  };
  Separator: ComponentType<Props.NativeSeparatorProps>;
  Heading: ComponentType<Props.NativeHeadingProps>;
  Text: ComponentType<Props.NativeTextComponentProps>;
  Link: ComponentType<Props.NativeLinkProps>;
  Container: ComponentType<Props.NativeContainerProps>;
  Stack: ComponentType<Props.NativeStackProps>;
  FormField: ComponentType<Props.NativeFormFieldProps> & {
    Label: ComponentType<Props.NativeFormFieldLabelProps>;
    Control: ComponentType<Props.NativeFormFieldControlProps>;
    Description: ComponentType<Props.NativeFormFieldDescriptionProps>;
    Error: ComponentType<Props.NativeFormFieldErrorProps>;
  };
  Center: ComponentType<Props.NativeCenterProps>;
  Cluster: ComponentType<Props.NativeClusterProps>;
  AspectRatio: ComponentType<Props.NativeAspectRatioProps>;
  NumberField: ComponentType<Props.NativeNumberFieldProps>;
  Slider: ComponentType<Props.NativeSliderProps>;
  Section: ComponentType<Props.NativeSectionProps> & {
    Header: ComponentType<Props.NativeSectionPartProps>;
    Title: ComponentType<Props.NativeSectionTextProps>;
    Description: ComponentType<Props.NativeSectionTextProps>;
    Content: ComponentType<Props.NativeSectionPartProps>;
    Footer: ComponentType<Props.NativeSectionPartProps>;
  };
  Alert: ComponentType<Props.NativeAlertProps> & {
    Title: ComponentType<Props.NativeAlertTitleProps>;
    Description: ComponentType<Props.NativeAlertDescriptionProps>;
  };
  Progress: ComponentType<Props.NativeProgressProps>;
  Skeleton: ComponentType<Props.NativeSkeletonProps>;
  Toast: ComponentType<Props.NativeToastProps> & {
    Provider: ComponentType<Props.NativeToastProviderProps>;
    Viewport: ComponentType<Props.NativeToastViewportProps>;
    Root: ComponentType<Props.NativeToastProps>;
    Title: ComponentType<Props.NativeToastTitleProps>;
    Description: ComponentType<Props.NativeToastDescriptionProps>;
    Action: ComponentType<Props.NativeToastActionProps>;
    Close: ComponentType<Props.NativeToastCloseProps>;
  };
  Avatar: ComponentType<Props.NativeAvatarProps> & {
    Image: ComponentType<Props.NativeAvatarImageProps>;
    Fallback: ComponentType<Props.NativeAvatarFallbackProps>;
  };
  EmptyState: ComponentType<Props.NativeEmptyStateProps> & {
    Title: ComponentType<Props.NativeEmptyStateTitleProps>;
    Description: ComponentType<Props.NativeEmptyStateDescriptionProps>;
    Action: ComponentType<Props.NativeEmptyStateActionProps>;
  };
  Spinner: ComponentType<Props.NativeSpinnerProps>;
}

/**
 * What a native system may declare. Every entry is optional: a name is present
 * only when the component really works, and tools report the missing part of the
 * base set from the manifest.
 */
export type NativeDesignSystemComponents = Partial<NativeCoreComponents>;

export type NativeComponentName = keyof NativeCoreComponents;
