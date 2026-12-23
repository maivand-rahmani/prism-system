<!-- Generated standalone copy for the `modify-design-system` skill. Canonical source:
     `skills/references/react-native.md` in the design-systems author
     workspace; edit that file and run
     `node scripts/sync-skill-references.mjs --write`.
     Do not edit this copy. Workspace paths such as `docs/...`, `packages/...`,
     and `schemas/...` are author-workspace files, not installed with this skill. -->

# React Native reference

A design system can ship for the web, for React Native, or for both. One system on two
platforms is **two packages with one token source**: `@prism-system/ui-<id>` and
`@prism-system/ui-<id>-native`. The native package has no `tokens.source.json`; its values
are generated from the web package, so a color or a radius is decided once. Components are
separate implementations, because a phone has no CSS, no hover, and no anchored popovers.

What is the same on both platforms: component names, the meaning of variants and sizes, icon
names, and tokens. What differs is listed per component in the workspace file
`docs/v4/platforms.md`, and for an installed package in its manifest and TypeScript types:

| Web                                            | React Native                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| `import "<package>/styles.css"`, Tailwind      | `PrismProvider` with the tokens; no stylesheet                           |
| `var(--prism-*)` or a Tailwind bridge utility  | `usePrismTheme()` from `@prism-system/native-core`                       |
| `onClick`, `onChange`, `htmlFor`, `aria-label` | `onPress`, `onChangeText`, the `FormField` context, `accessibilityLabel` |
| `FormField.Control asChild`                    | `FormField.Control` around the control                                   |
| `Select` opens a listbox                       | `Select.Content` is a sheet and needs a `title`                          |
| `className` places a component                 | `style` places a component (margins, flex, size, position), nothing else |
| 29 required components, 31 optional            | 31 base components, every other name only when its manifest declares it  |

A name that one platform has can be missing on the other one. A freshly created web package
has `DropdownMenu`, `Tooltip`, `Sidebar`, `Combobox`, `DatePicker`, and `FileUpload` that the
native one lacks; the native one has `Section`, `Alert`, `Progress`, `Skeleton`, `Toast`,
`Avatar`, `EmptyState`, and `Spinner` that the web scaffold adds only when you implement them.
Always read the manifest of the package you are working with.

## When creating a design system

- **Ask which platforms the product has** when the session does not say it: a site, a mobile
  app, or both. "Mobile" is ambiguous. A responsive site in a phone browser needs the web
  package alone; an app from a store needs the native one.
- `--platforms web,native` creates both packages, `--platforms web` (the default) the web one.
  There is no native-only system: the token source lives in the web package. For a product
  that is only an app, create both and refine only the native components.
- Everything the command writes works: 31 components, 50 icons, light and dark themes, and
  behavior tests, in a neutral look. Refine it, do not rewrite it. Tokens first
  (`tokens.source.json`, then `pnpm ds:manifest <id> --write`), because they change both
  platforms; then the component styles of each package. In the native package these are
  `src/components` and `src/internal/color.ts`.
- Translate the direction, do not copy pixels. Keep the platform's own habits: touch targets
  of 44 dp or more, press feedback instead of hover, sheets instead of popovers, the system
  text size, safe areas, and the back gesture.
- A web-only system gets React Native later with `pnpm ds:create <id> --platforms native`.
  It takes the name, brief, and tokens from the web package and changes nothing there.

## When modifying a design system

- A token change reaches both platforms. Review both, and mention both packages in the
  Changeset.
- A component change is made twice or is deliberately for one platform; say which. Never
  import a web package in native source or the reverse; share a decision through a token.
- Read values from `usePrismTheme()`, and build styles with `createStyles`, which computes
  them once per theme. Keep behavior in `@prism-system/native-core`; the system package owns
  the look.
- A component goes into the native `design-system.source.json` and
  `src/components/index.ts` only when it works. `verified` lists the environments where it
  really ran: `types` and `render` come from the commands below; `ios-simulator`,
  `android-emulator`, `ios-device`, and `android-device` only from a run there.
- `packages/system-plr-native` is the reference for behavior. The template of new systems
  copies it: after changing a shared file there, run
  `node scripts/sync-native-template.mjs --write`.

## Checking the native package in the workspace

| Command                                                              | What it proves                                                          |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm ds:check <id>`                                                 | both packages: manifests, boundaries, types, lint, builds, native tests |
| `pnpm --filter @prism-system/ui-<id>-native test:native`             | the components on React Native's JavaScript, native modules mocked      |
| `node quality/scripts/check-expo-consumer.mjs --system <id>`         | the packed package in a clean Expo project: types and Metro bundles     |
| `PRISM_SYSTEM=<id> pnpm --filter @prism-system/native-gallery start` | every component on a real phone, through Expo Go and a QR code          |

The first three run without a phone and prove nothing about appearance, gestures, or a
screen reader. Say so, and ask the user to open the gallery on a phone, or run a simulator
where one is available. Stop the gallery server after the review.

## When using a released system in an Expo or React Native app

Install the native package, its foundation, and its peers, then connect:

```bash
npm install @prism-system/ui-<id>-native @prism-system/native-core
npx expo install react-native-safe-area-context
# only for the icons entry
npx expo install react-native-svg && npm install lucide-react-native
npx prism-ds connect @prism-system/ui-<id>-native --cwd <consumer-root>
```

Wrap the application once. `DesignSystem.tokens` exists in every native system, so this code
survives a switch:

```tsx
import { PrismProvider } from "@prism-system/native-core";
import { DesignSystem } from "@prism-system/ui-<id>-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function App() {
  return (
    <SafeAreaProvider>
      <PrismProvider tokens={DesignSystem.tokens} scheme="system">
        <Screens />
      </PrismProvider>
    </SafeAreaProvider>
  );
}
```

- Load the font families that the system names in the application and pass them as `fonts`; a
  family that is not registered falls back to the platform font.
- Read colors and spacing for your own layout from `usePrismTheme()`; `prism-ds tokens
--platform native` prints the exact expression for each value. Literal colors, type sizes,
  radii, and shadows are usage errors in strict mode.
- There is no Tailwind setup and no CSS import. `prism-ds check` reports those checks as not
  applicable.
- When the product also has a site, each app connects its own package. In one workspace,
  `prism-ds check` compares the two versions; keep them on the same release.
- Finish with the project's type check and a bundle, for example
  `npx expo export --platform ios` and `--platform android`, then `prism-ds check`. A bundle
  is not a look at the screen: ask for a phone or a simulator, or report it as unchecked.

## When switching systems

- Switch on one platform at a time, from a `-native` package to a `-native` package. The
  command refuses the other platform.
- An app that imports the named tokens (`<id>NativeTokens`) gets a blocker, because that name
  belongs to one system. Replace it with `DesignSystem.tokens` first.
- A target system without a native package cannot be used in the app. That is a decision for
  its owner (`pnpm ds:create <id> --platforms native` in the design-system repository), not
  something to work around in the product.
- A product with a site and an app usually moves both. Preview both, then apply one after the
  other.
