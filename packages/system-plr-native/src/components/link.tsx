import { usePrismTheme, type NativeLinkProps } from "@prism-system/native-core";
import { useState } from "react";
import { Linking, Text, type GestureResponderEvent } from "react-native";

import { typeStyle } from "../internal/typography.js";

export type LinkProps = NativeLinkProps;

export function Link({ href, onNavigate, onPress, style, ...props }: LinkProps) {
  const theme = usePrismTheme();
  const [pressed, setPressed] = useState(false);

  const handlePress = (event: GestureResponderEvent) => {
    onPress?.(event);
    if (onNavigate) {
      onNavigate(href);
      return;
    }
    Linking.openURL(href).catch((error: unknown) => {
      // No installed application handles the address, or the platform refused it.
      console.warn(`Link could not open "${href}".`, error);
    });
  };

  return (
    <Text
      accessibilityRole="link"
      {...props}
      onPress={handlePress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        typeStyle(theme, {
          leading: "relaxed",
          weight: "medium",
          color: theme.colors.action.secondaryText,
        }),
        { textDecorationLine: "underline", opacity: pressed ? 0.6 : 1 },
        style,
      ]}
    />
  );
}
