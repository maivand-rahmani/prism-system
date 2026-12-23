/**
 * Native component props.
 *
 * Each contract is the shared semantic props from `@prism-system/contract` plus
 * React Native's own props. The names below cover the agreed native base set.
 * An optional component gets its contract here when a system first implements
 * it, so no contract exists without a real component behind it.
 */
import type {
  AlertSharedProps,
  AspectRatioSharedProps,
  BadgeSharedProps,
  ButtonSharedProps,
  CardSharedProps,
  CheckboxSharedProps,
  FormFieldSharedProps,
  HeadingSharedProps,
  InputSharedProps,
  OpenStateProps,
  OptionSharedProps,
  ProgressSharedProps,
  RadioGroupSharedProps,
  SelectSharedProps,
  SeparatorSharedProps,
  SpinnerSharedProps,
  StackSharedProps,
  SwitchSharedProps,
  TabsSharedProps,
  TextareaSharedProps,
  ToastSharedProps,
} from "@prism-system/contract";
import type { ReactNode, Ref } from "react";
import type {
  ImageProps,
  PressableInstance,
  PressableProps,
  StyleProp,
  TextInputInstance,
  TextInputProps,
  TextInstance,
  TextProps,
  ViewInstance,
  ViewProps,
  ViewStyle,
} from "react-native";

type LayoutProperty =
  | "alignSelf"
  | "bottom"
  | "end"
  | "flex"
  | "flexBasis"
  | "flexGrow"
  | "flexShrink"
  | "height"
  | "left"
  | "margin"
  | "marginBottom"
  | "marginEnd"
  | "marginHorizontal"
  | "marginStart"
  | "marginTop"
  | "marginVertical"
  | "maxHeight"
  | "maxWidth"
  | "minHeight"
  | "minWidth"
  | "position"
  | "right"
  | "start"
  | "top"
  | "width"
  | "zIndex";

/**
 * Placement-only style accepted by every component.
 *
 * The application places components; it does not restyle them. Colors, type,
 * padding, radius, and shadows are therefore not part of this type.
 */
export type LayoutStyle = StyleProp<Pick<ViewStyle, LayoutProperty>>;

/** Props of a component whose root is a `View`. */
export type NativeViewProps = Omit<ViewProps, "style"> & {
  style?: LayoutStyle;
  ref?: Ref<ViewInstance>;
};

/** Props of a component whose root is a `Text`. */
export type NativeTextProps = Omit<TextProps, "style" | "role"> & {
  style?: LayoutStyle;
  ref?: Ref<TextInstance>;
};

/** Props of a component whose root is a `Pressable`. */
export type NativePressableProps = Omit<PressableProps, "style" | "children" | "disabled"> & {
  children?: ReactNode;
  style?: LayoutStyle;
  disabled?: boolean;
  ref?: Ref<PressableInstance>;
};

/** Requires an accessible name on a component that has no visible text. */
export interface NativeAccessibleName {
  accessibilityLabel: string;
}

/**
 * Merges the trigger's press handler and accessibility state into its single
 * child instead of rendering another pressable around it.
 */
export interface NativeAsChildProp {
  asChild?: boolean;
}

/** `size="icon"` has no visible text and needs `accessibilityLabel`. */
export type NativeButtonProps = ButtonSharedProps & NativePressableProps;

export type NativeInputProps = InputSharedProps &
  Omit<TextInputProps, "style" | "multiline" | "numberOfLines" | "editable"> & {
    style?: LayoutStyle;
    disabled?: boolean;
    required?: boolean;
    ref?: Ref<TextInputInstance>;
  };

export type NativeTextareaProps = TextareaSharedProps &
  Omit<TextInputProps, "style" | "multiline" | "editable"> & {
    style?: LayoutStyle;
    disabled?: boolean;
    required?: boolean;
    ref?: Ref<TextInputInstance>;
  };

/** `variant="interactive"` is a single pressable and needs `onPress`. */
export type NativeCardProps = CardSharedProps & NativeViewProps & Pick<PressableProps, "onPress">;
export type NativeCardHeaderProps = NativeViewProps;
export type NativeCardTitleProps = NativeTextProps;
export type NativeCardDescriptionProps = NativeTextProps;
export type NativeCardContentProps = NativeViewProps;
export type NativeCardFooterProps = NativeViewProps;

export type NativeBadgeProps = BadgeSharedProps & NativeViewProps;

/** `children` is the visible label and joins the press target. */
export type NativeCheckboxProps = CheckboxSharedProps & Omit<NativePressableProps, "onPress">;
export type NativeSwitchProps = SwitchSharedProps & Omit<NativePressableProps, "onPress">;

export type NativeRadioGroupProps = RadioGroupSharedProps & NativeViewProps;
export type NativeRadioGroupItemProps = OptionSharedProps & Omit<NativePressableProps, "onPress">;

export type NativeSelectProps = SelectSharedProps & { children?: ReactNode };
export type NativeSelectTriggerProps = NativePressableProps & Pick<InputSharedProps, "size">;
export interface NativeSelectValueProps {
  placeholder?: ReactNode;
}
export type NativeSelectContentProps = NativeViewProps & {
  /** Names the option sheet for assistive technology and shows as its title. */
  title: string;
};
export type NativeSelectGroupProps = NativeViewProps;
export type NativeSelectLabelProps = NativeTextProps;
export type NativeSelectItemProps = OptionSharedProps & Omit<NativePressableProps, "onPress">;
export type NativeSelectSeparatorProps = NativeViewProps;

export type NativeTabsProps = TabsSharedProps & NativeViewProps;
export type NativeTabsListProps = NativeViewProps;
export type NativeTabsTriggerProps = Omit<NativePressableProps, "onPress"> & { value: string };
export type NativeTabsContentProps = NativeViewProps & { value: string };

export type NativeDialogProps = OpenStateProps & { children?: ReactNode };
export type NativeDialogTriggerProps = NativePressableProps & NativeAsChildProp;
export type NativeDialogCloseProps = NativePressableProps & NativeAsChildProp;
export type NativeDialogContentProps = NativeViewProps & {
  /**
   * `center` is a card in the middle of the screen. `sheet` rises from the
   * bottom edge and can also be dragged down. Defaults to `center`.
   */
  presentation?: "center" | "sheet";
  /** Closes on an outside press and, for a sheet, on a drag. Hardware back always closes on Android. Defaults to `true`. */
  dismissable?: boolean;
};
export type NativeDialogHeaderProps = NativeViewProps;
export type NativeDialogFooterProps = NativeViewProps;
export type NativeDialogTitleProps = NativeTextProps;
export type NativeDialogDescriptionProps = NativeTextProps;

export type NativeSeparatorProps = SeparatorSharedProps & NativeViewProps;
/** Exposes the `header` role; React Native has no heading level to announce. */
export type NativeHeadingProps = HeadingSharedProps & NativeTextProps;
export type NativeTextComponentProps = NativeTextProps;

export type NativeLinkProps = NativeTextProps & {
  href: string;
  /** Handles navigation inside the app. Without it, `href` opens through `Linking`. */
  onNavigate?: (href: string) => void;
};

export type NativeContainerProps = NativeViewProps;
export type NativeStackProps = StackSharedProps & NativeViewProps;
export type NativeCenterProps = NativeViewProps;
export type NativeClusterProps = NativeViewProps;
export type NativeAspectRatioProps = AspectRatioSharedProps & NativeViewProps;
export type NativeSectionProps = NativeViewProps;
export type NativeSectionPartProps = NativeViewProps;
export type NativeSectionTextProps = NativeTextProps;

/**
 * Label, help, and error reach the control through accessibility props; there
 * is no DOM id to associate.
 */
export type NativeFormFieldProps = FormFieldSharedProps & NativeViewProps;
export type NativeFormFieldLabelProps = NativeTextProps;
export interface NativeFormFieldControlProps {
  /** Exactly one field component. It receives the field state and accessible texts. */
  children: ReactNode;
}
export type NativeFormFieldDescriptionProps = NativeTextProps;
export type NativeFormFieldErrorProps = NativeTextProps;

/**
 * `null` is an empty field. While typing, only a value inside the bounds is
 * reported; leaving the field clamps it and snaps it to `step`. `NaN` is never
 * reported.
 */
export type NativeNumberFieldProps = Omit<
  NativeInputProps,
  "value" | "defaultValue" | "onChange" | "onChangeText" | "keyboardType" | "inputMode"
> & {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible names of the step buttons. They default to English. */
  incrementLabel?: string;
  decrementLabel?: string;
};

/** Needs `accessibilityLabel` outside a `FormField`, which otherwise supplies the name. */
export type NativeSliderProps = Omit<NativeViewProps, "children"> & {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Called once when the gesture or accessibility action ends. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  invalid?: boolean;
  /** Text announced for a value. Defaults to the number itself. */
  formatValue?: (value: number) => string;
};

export type NativeAlertProps = AlertSharedProps & Omit<NativeViewProps, "role">;
export type NativeAlertTitleProps = NativeTextProps;
export type NativeAlertDescriptionProps = NativeTextProps;

export type NativeProgressProps = ProgressSharedProps &
  Omit<NativeViewProps, "children"> &
  NativeAccessibleName;
/** Always hidden from assistive technology; the surrounding region announces loading. */
export type NativeSkeletonProps = Omit<NativeViewProps, "children">;
export type NativeSpinnerProps = SpinnerSharedProps & Omit<NativeViewProps, "children">;

export interface NativeToastProviderProps {
  children?: ReactNode;
  /** Default auto-dismiss duration in milliseconds; `null` disables it. */
  duration?: number | null;
}
export type NativeToastViewportProps = NativeViewProps;
export type NativeToastProps = ToastSharedProps & Omit<NativeViewProps, "role">;
export type NativeToastTitleProps = NativeTextProps;
export type NativeToastDescriptionProps = NativeTextProps;
export type NativeToastActionProps = NativePressableProps;
export type NativeToastCloseProps = NativePressableProps & NativeAccessibleName;

export type NativeAvatarProps = NativeViewProps;
export type NativeAvatarImageProps = Omit<ImageProps, "style" | "alt"> & { alt: string };
export type NativeAvatarFallbackProps = NativeTextProps;

export type NativeEmptyStateProps = NativeViewProps;
export type NativeEmptyStateTitleProps = NativeTextProps;
export type NativeEmptyStateDescriptionProps = NativeTextProps;
export type NativeEmptyStateActionProps = NativeViewProps;
