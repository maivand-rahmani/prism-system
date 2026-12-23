import { usePrismTheme } from "@prism-system/native-core";
import { Button, Container, Heading, Toast } from "@prism-system/ui-system-plr-native";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ShowToast = (toast: { title: string; action?: { label: string; run: () => void } }) => void;

const ToastContext = createContext<ShowToast>(() => undefined);
export const useToast = () => useContext(ToastContext);

type ToastEntry = Parameters<ShowToast>[0] & { id: number };

export interface ScreenFrameProps {
  title?: string;
  onBack?: () => void;
  children: ReactNode;
}

/** What an application owns around the components: safe areas, scrolling, keyboard, toasts. */
export function ScreenFrame({ title, onBack, children }: ScreenFrameProps) {
  const { colors, tokens, direction } = usePrismTheme();
  const { top, bottom } = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const show = useCallback<ShowToast>((toast) => {
    setToasts((current) => [...current, { ...toast, id: (current.at(-1)?.id ?? 0) + 1 }]);
  }, []);
  const viewport = useMemo(
    () => (
      <Toast.Viewport testID="toasts">
        {toasts.map(({ id, title: text, action }) => (
          <Toast
            key={id}
            onOpenChange={(open) => {
              if (!open) setToasts((current) => current.filter((toast) => toast.id !== id));
            }}
          >
            <Toast.Title>{text}</Toast.Title>
            {action ? <Toast.Action onPress={action.run}>{action.label}</Toast.Action> : null}
            <Toast.Close accessibilityLabel="Dismiss" />
          </Toast>
        ))}
      </Toast.Viewport>
    ),
    [toasts],
  );

  return (
    <View style={{ flex: 1, direction, backgroundColor: colors.surface.canvas }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          testID="screen"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{
            paddingTop: top + tokens.spacing.scale[3],
            paddingBottom: bottom + tokens.spacing.scale[12],
          }}
        >
          <ToastContext.Provider value={show}>
            <Container>
              {onBack ? (
                <Button variant="link" onPress={onBack} testID="back">
                  All components
                </Button>
              ) : null}
              {title ? (
                <Heading level={1} style={{ marginBottom: tokens.spacing.scale[6] }}>
                  {title}
                </Heading>
              ) : null}
              <View style={{ gap: tokens.spacing.scale[8] }}>{children}</View>
            </Container>
          </ToastContext.Provider>
        </ScrollView>
      </KeyboardAvoidingView>
      {/* Scrolled content must not run under the clock. */}
      <View
        style={{
          position: "absolute",
          top: 0,
          start: 0,
          end: 0,
          height: top,
          backgroundColor: colors.surface.canvas,
        }}
      />
      {viewport}
    </View>
  );
}
