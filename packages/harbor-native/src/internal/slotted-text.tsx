import { isPlainText } from "@prism-system/native-core";
import type { ReactNode } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";

/** Wraps plain text in a `Text`; leaves composed content to its author. */
export function SlottedText({
  children,
  style,
}: {
  children?: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  return isPlainText(children) ? <Text style={style}>{children}</Text> : children;
}
