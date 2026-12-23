---
"@prism-system/contract": minor
"@prism-system/native-core": minor
"@prism-system/ui-system-plr-native": minor
---

Add React Native. `@prism-system/native-core` has the native contracts, `PrismProvider`, font and
text-style resolution, and unstyled behavior for fields, sliders, and overlays.
`@prism-system/ui-system-plr-native` implements the whole native base set of 31 components on
React Native primitives, with tokens generated from the web system's token source. Its `./icons`
entry draws the fifty shared icons and needs `react-native-svg` and `lucide-react-native`, which
are optional peers.

`@prism-system/contract/tokens/color` exposes color parsing without the rest of the token engine,
so an application does not bundle the generator.
