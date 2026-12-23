# @prism-system/ui-system-plr-native

## 0.1.1

### Patch Changes

- 57a0512: The manifest records the iOS Simulator run: every component of the native base set was used or
  drawn there by the packed gallery. That run was on commit `e55e79e`, before a small change of the
  color code in `Checkbox`, `RadioGroup`, and `Switch`. This version itself ran in the Android
  Emulator and has not been run on iOS yet.
- 3ebd895: `prism-ds switch` refuses a package of the other platform instead of replacing a web package
  with a React Native one. The React Native READMEs read tokens from `DesignSystem.tokens`, so an
  app can switch its system later without editing its imports.
- Updated dependencies [3ebd895]
  - @prism-system/native-core@0.1.1

## 0.1.0

### Minor Changes

- 5222022: Add React Native. `@prism-system/native-core` has the native contracts, `PrismProvider`, font and
  text-style resolution, and unstyled behavior for fields, sliders, and overlays.
  `@prism-system/ui-system-plr-native` implements the whole native base set of 31 components on
  React Native primitives, with tokens generated from the web system's token source. Its `./icons`
  entry draws the fifty shared icons and needs `react-native-svg` and `lucide-react-native`, which
  are optional peers.

  `@prism-system/contract/tokens/color` exposes color parsing without the rest of the token engine,
  so an application does not bundle the generator.

### Patch Changes

- Updated dependencies [5222022]
- Updated dependencies [b904e5d]
- Updated dependencies [5222022]
- Updated dependencies [2bec091]
- Updated dependencies [238b2cb]
  - @prism-system/contract@0.1.0
  - @prism-system/native-core@0.1.0
