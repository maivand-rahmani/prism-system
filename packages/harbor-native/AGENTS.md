# @prism-system/ui-harbor-native package rules

The React Native half of Harbor. Its web half is `@prism-system/ui-harbor`; the two never
import each other.

## Visual direction

- Summary: Harbor — A boat rental app for small marinas
- Direction: calm, precise, compact
- Avoid: heavy shadows, decorative gradients

## Changing this package

It is generated once and then owned here, in the design-system repository.

- **Tokens.** `src/tokens/index.ts`, `src/version.ts`, and `design-system.json` are generated.
  Change `packages/harbor/tokens.source.json` and run
  `pnpm ds:manifest harbor --write`; both platforms change together.
- **Look.** `src/components` and `src/internal/color.ts` hold the appearance. Read every value
  from `usePrismTheme()`; a literal color, size of type, or radius breaks the shared language.
- **Behavior.** Names, states, gestures, and focus come from `@prism-system/native-core` and the
  shared contracts. Keep them when you change the look, and keep touch targets at 44 dp or more.
- **Declaration.** A component is listed in `design-system.source.json` and exported from
  `src/components/index.ts` only when it works. `verified` names only the environments in
  which it really ran.
- **Checks.** `pnpm --filter @prism-system/ui-harbor-native test:native` runs the components on React
  Native's JavaScript with native modules mocked; it says nothing about a device. See the
  system on a phone with `PRISM_SYSTEM=harbor pnpm --filter @prism-system/native-gallery
start`.

## Using this package in an application

1. Read `design-system.json` first: a component, variant, or part that is not listed there does
   not exist.
2. Import components from the root, tokens from `@prism-system/ui-harbor-native/tokens`, and icons from
   `@prism-system/ui-harbor-native/icons`. Never import package internals or the web package.
3. Wrap the application once in `SafeAreaProvider` and `PrismProvider`.
4. Place components with `style`; do not restyle them. A missing look is a change to this
   package, not to the application.
5. Give a control without visible text an `accessibilityLabel`.
