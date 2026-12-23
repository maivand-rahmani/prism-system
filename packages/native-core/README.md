# @prism-system/native-core

The unstyled React Native foundation of Prism. It is to native design systems what
`@prism-system/ui-core` is to web ones.

It contains the component contracts for React Native, the theme provider, the resolution of
fonts, text styles, and reduced motion, and unstyled behavior. It contains no visual decision
and no token value. An application normally installs a system package, such as
`@prism-system/ui-system-plr-native`, which depends on this one.

```tsx
import { PrismProvider, usePrismTheme } from "@prism-system/native-core";
import { systemPlrNativeTokens } from "@prism-system/ui-system-plr-native/tokens";

<PrismProvider tokens={systemPlrNativeTokens} scheme="system">
  <App />
</PrismProvider>;
```

`usePrismTheme()` returns the active colors, the token tree, the text direction, and the
reduced-motion setting. Load fonts in the application and pass them as `fonts`; a family
that is not registered falls back to the platform font.

## Behavior for your own components

A component that belongs to one product can use the same building blocks as the system:

| Export                                     | Purpose                                               |
| ------------------------------------------ | ----------------------------------------------------- |
| `createStyles`                             | Styles computed from the theme once per theme         |
| `useFieldControl`                          | State, name, and error of the surrounding `FormField` |
| `useContentColor`                          | Ink of the colored surface around an icon or text     |
| `androidLineHeight`                        | Line height that survives Android 14 text enlarging   |
| `useSlider`                                | Tap, drag, and screen-reader actions of a range       |
| `useOverlayTransition`, `useDragToDismiss` | Entering, leaving, and dragging a layer               |
| `snapNumber`, `parseNumberText`            | Step grid and localized digits                        |

Requires React 19.1 or newer and React Native 0.81 or newer.
