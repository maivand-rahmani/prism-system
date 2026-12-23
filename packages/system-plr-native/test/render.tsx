import { PrismProvider, type PrismProviderProps } from "@prism-system/native-core";
import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, type TextStyle, type ViewStyle } from "react-native";

import { systemPlrNativeTokens } from "../src/index";

export const tokens = systemPlrNativeTokens;

export function renderPrism(
  element: ReactElement,
  provider: Partial<Omit<PrismProviderProps, "children">> = {},
) {
  return render(element, {
    wrapper: ({ children }) => (
      <PrismProvider tokens={tokens} scheme="light" direction="ltr" {...provider}>
        {children}
      </PrismProvider>
    ),
  });
}

export function styleOf(element: { props: Record<string, unknown> }) {
  return StyleSheet.flatten(element.props.style as ViewStyle & TextStyle) ?? {};
}
