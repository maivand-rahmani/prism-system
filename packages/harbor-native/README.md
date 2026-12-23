# @prism-system/ui-harbor-native

Harbor for React Native. The tokens are generated from the `tokens.source.json` of
the web package `@prism-system/ui-harbor`, so both platforms share one set of decisions. The
components are native implementations on React Native primitives; there is no WebView and no
DOM.

- Summary: Harbor — A boat rental app for small marinas
- Visual direction: calm, precise, compact
- Avoid: heavy shadows, decorative gradients

## Installation

In an Expo project:

```bash
npm install @prism-system/ui-harbor-native @prism-system/native-core
npx expo install react-native-safe-area-context
# only for the icons entry
npx expo install react-native-svg
npm install lucide-react-native
```

```tsx
import { PrismProvider } from "@prism-system/native-core";
import { Button, DesignSystem, FormField, Input } from "@prism-system/ui-harbor-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

export function App() {
  return (
    <SafeAreaProvider>
      <PrismProvider tokens={DesignSystem.tokens} scheme="system">
        <FormField>
          <FormField.Label>Email</FormField.Label>
          <FormField.Control>
            <Input keyboardType="email-address" autoCapitalize="none" />
          </FormField.Control>
        </FormField>
        <Button onPress={() => {}}>Continue</Button>
      </PrismProvider>
    </SafeAreaProvider>
  );
}
```

`SafeAreaProvider` is required: dialogs, sheets, toasts, and `Container` read the insets.
Every native system has `DesignSystem.tokens`, so this line stays the same when the product
moves to another system.

## What to know

- **Availability.** `design-system.json` lists every component, its variants and parts, and
  the environments that really verified it.
- **Icons.** The fifty shared names live in `@prism-system/ui-harbor-native/icons`. Only that entry
  needs `react-native-svg` and `lucide-react-native`. An icon takes the ink of the control
  around it and grows with the text size.
- **Fonts.** Load the families that the token source names in the application and pass them as
  `fonts` to `PrismProvider`. A family that is not registered falls back to a platform font.
- **Style.** `style` accepts placement only (margins, flex, size, position). Color, type,
  radius, and padding come from tokens.
- **Text size.** Text follows the system setting and controls grow with it.
- **Direction.** Components follow `direction` of the provider.
- **Gestures.** `Slider`, sheets, and toasts use React Native's own responder, so no gesture
  package is needed. Every gesture has a visible or screen-reader alternative.
- **Dialogs.** `Dialog.Content presentation="sheet"` gives a bottom sheet. A toast that has to
  stay visible above an open dialog must be placed inside that dialog.

Differences from the web contract are listed in `@prism-system/contract` (`platforms.js`) and
appear in the catalog.
