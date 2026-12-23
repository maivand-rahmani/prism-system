import { useDisclosure } from "@prism-system/contract/react";
import {
  createStyles,
  usePrismTheme,
  type NativeDialogCloseProps,
  type NativeDialogContentProps,
  type NativeDialogDescriptionProps,
  type NativeDialogFooterProps,
  type NativeDialogHeaderProps,
  type NativeDialogProps,
  type NativeDialogTitleProps,
  type NativeDialogTriggerProps,
} from "@prism-system/native-core";
import { Children, cloneElement, isValidElement, useRef } from "react";
import {
  AccessibilityInfo,
  ScrollView,
  Text,
  View,
  type GestureResponderEvent,
  type PressableInstance,
} from "react-native";

import { OverlaySurface } from "../internal/overlay-surface.js";
import { createRequiredContext } from "../internal/required-context.js";
import { typeStyle } from "../internal/typography.js";
import { Button, type ButtonProps } from "./button.js";

export type DialogProps = NativeDialogProps;
export type DialogTriggerProps = NativeDialogTriggerProps;
export type DialogContentProps = NativeDialogContentProps;
export type DialogHeaderProps = NativeDialogHeaderProps;
export type DialogFooterProps = NativeDialogFooterProps;
export type DialogTitleProps = NativeDialogTitleProps;
export type DialogDescriptionProps = NativeDialogDescriptionProps;
export type DialogCloseProps = NativeDialogCloseProps;

interface DialogContextValue {
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  setTrigger: (trigger: PressableInstance | null) => void;
  restoreFocus: () => void;
}

const [DialogProvider, useDialog] = createRequiredContext<DialogContextValue>(
  "Dialog parts must be used inside Dialog.",
);

const useStyles = createStyles(({ tokens }) => ({
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { padding: tokens.spacing.semantic.inset },
  header: { gap: tokens.spacing.scale[1], marginBottom: tokens.spacing.scale[4] },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: tokens.spacing.scale[2],
    marginTop: tokens.spacing.scale[6],
  },
}));

function DialogRoot({ children, ...disclosure }: DialogProps) {
  const { isOpen, setOpen } = useDisclosure(disclosure);
  const trigger = useRef<PressableInstance | null>(null);
  return (
    <DialogProvider
      value={{
        isOpen,
        setOpen,
        setTrigger: (instance) => {
          trigger.current = instance;
        },
        restoreFocus: () => {
          if (trigger.current) {
            AccessibilityInfo.sendAccessibilityEvent(trigger.current, "focus");
          }
        },
      }}
    >
      {children}
    </DialogProvider>
  );
}

/** Adds the press handler to the single child, or draws a system button around the text. */
function PressPart({
  asChild,
  onPart,
  children,
  onPress,
  ...props
}: ButtonProps & { asChild?: boolean; onPart: () => void }) {
  const press = (event: GestureResponderEvent) => {
    onPress?.(event);
    onPart();
  };
  if (!asChild) {
    return (
      <Button {...props} onPress={press}>
        {children}
      </Button>
    );
  }
  const child = Children.only(children);
  if (!isValidElement<ButtonProps>(child)) {
    throw new Error("Dialog.Trigger and Dialog.Close with asChild need one React element.");
  }
  return cloneElement(child, {
    ...props,
    onPress: (event) => {
      child.props.onPress?.(event);
      press(event);
    },
  });
}

function DialogTrigger(props: DialogTriggerProps) {
  const { isOpen, setOpen, setTrigger } = useDialog();
  return (
    <PressPart
      variant="outline"
      {...props}
      ref={setTrigger}
      accessibilityState={{ expanded: isOpen }}
      onPart={() => setOpen(true)}
    />
  );
}

function DialogClose(props: DialogCloseProps) {
  const { setOpen } = useDialog();
  return <PressPart variant="secondary" {...props} onPart={() => setOpen(false)} />;
}

function DialogContent({
  presentation = "center",
  dismissable = true,
  children,
  style,
  ...props
}: DialogContentProps) {
  const styles = useStyles();
  const { isOpen, setOpen, restoreFocus } = useDialog();
  return (
    <OverlaySurface
      open={isOpen}
      onClose={() => setOpen(false)}
      onExited={restoreFocus}
      presentation={presentation}
      dismissable={dismissable}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View {...props} style={style}>
          {children}
        </View>
      </ScrollView>
    </OverlaySurface>
  );
}

function DialogHeader({ style, ...props }: DialogHeaderProps) {
  return <View {...props} style={[useStyles().header, style]} />;
}

function DialogFooter({ style, ...props }: DialogFooterProps) {
  return <View {...props} style={[useStyles().footer, style]} />;
}

function DialogTitle({ style, ...props }: DialogTitleProps) {
  const theme = usePrismTheme();
  return (
    <Text
      accessibilityRole="header"
      {...props}
      style={[
        typeStyle(theme, { family: "display", size: "xl", weight: "semibold", leading: "tight" }),
        style,
      ]}
    />
  );
}

function DialogDescription({ style, ...props }: DialogDescriptionProps) {
  const theme = usePrismTheme();
  return (
    <Text {...props} style={[typeStyle(theme, { color: theme.colors.text.secondary }), style]} />
  );
}

export const Dialog = Object.assign(DialogRoot, {
  Trigger: DialogTrigger,
  Content: DialogContent,
  Header: DialogHeader,
  Footer: DialogFooter,
  Title: DialogTitle,
  Description: DialogDescription,
  Close: DialogClose,
});
