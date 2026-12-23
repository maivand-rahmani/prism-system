# @prism-system/ui-system-plr-native

Plan Like Rahmani for React Native. The tokens are generated from the `tokens.source.json`
of the web package, so both platforms share one set of decisions. The components are native
implementations on React Native primitives; there is no WebView and no DOM.

In an Expo project:

```bash
npm install @prism-system/ui-system-plr-native @prism-system/native-core
npx expo install react-native-safe-area-context
# only for the icons entry
npx expo install react-native-svg
npm install lucide-react-native
```

```tsx
import { PrismProvider } from "@prism-system/native-core";
import { Button, DesignSystem, FormField, Input } from "@prism-system/ui-system-plr-native";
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
  the environments that really verified it. The whole native base set is implemented. The
  `ios-simulator` mark comes from commit `e55e79e`, before a small change of the color code in
  `Checkbox`, `RadioGroup`, and `Switch`; this version has not been run on iOS yet.
- **Icons.** The fifty shared names live in `@prism-system/ui-system-plr-native/icons`. Only
  that entry needs `react-native-svg` and `lucide-react-native`; install both to use it. An
  icon takes the ink of the control around it and grows with the text size.
- **Fonts.** Load Onest, Literata, and Caveat in the application and pass them as `fonts`
  to `PrismProvider`. A family that is not registered falls back to a platform font.
- **Style.** `style` accepts placement only (margins, flex, size, position). Color, type,
  radius, and padding come from tokens.
- **Text size.** Text follows the system setting and controls grow with it. The initials
  inside the fixed circle of `Avatar` stop at 1.4 times. Android cuts letters at the line, so
  a heading on several lines is looser there than on iOS.
- **Direction.** Components follow `direction` of the provider, also when it differs from
  the direction React Native started with.
- **Gestures.** `Slider`, sheets, and toasts use React Native's own responder, so no gesture
  package is needed. Every gesture has a visible or screen-reader alternative.
- **Dialogs.** `Dialog.Content presentation="sheet"` gives a bottom sheet. A toast that has to
  stay visible above an open dialog must be placed inside that dialog: the platform modal
  covers the rest of the screen.

Differences from the web contract are listed in `@prism-system/contract` (`platforms.js`) and
appear in the catalog.
