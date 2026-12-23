# @prism-system/native-core

The unstyled React Native foundation of Prism. It is to native design systems what
`@prism-system/ui-core` is to web ones.

It contains the component contracts for React Native, the theme provider, and the
resolution of fonts, text styles, and reduced motion. It contains no visual decision and
no token value. An application normally installs a system package, such as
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

Requires React 19.1 or newer and React Native 0.81 or newer. The behavior has not been
verified on an iOS or Android device yet; see `docs/roadmap.md` in the repository.
