# @prism-system/contract

## 0.1.0

### Minor Changes

- 5222022: Projects can add their own components next to the contract. `prism.components.json` describes
  them, `@prism-system/contract/kit` validates and scaffolds them, and `createCatalog` lists them
  together with contract components and system extensions.

  Every system stylesheet also declares its tokens under system-neutral names, for example
  `--prism-color-text-primary`, so a project's component follows whichever system is installed.
  Existing variables are unchanged.

- b904e5d: Add `@prism-system/mcp`, a Model Context Protocol server for Claude Code, Codex, OpenCode, and
  other clients. A coding agent reads the components, tokens, icons, recipes, documents, and
  diagnostics that the project really has installed. Changes are off by default: a command has to
  be allowed when the server is started, and the user confirms the exact plan in the client.

  `@prism-system/contract/catalog` exports `SYSTEM_PLACEHOLDER` and `applySystem`, which point the
  source of a recipe at the installed design system.

- 5222022: Add React Native. `@prism-system/native-core` has the native contracts, `PrismProvider`, font and
  text-style resolution, and unstyled behavior for fields, sliders, and overlays.
  `@prism-system/ui-system-plr-native` implements the whole native base set of 31 components on
  React Native primitives, with tokens generated from the web system's token source. Its `./icons`
  entry draws the fifty shared icons and needs `react-native-svg` and `lucide-react-native`, which
  are optional peers.

  `@prism-system/contract/tokens/color` exposes color parsing without the rest of the token engine,
  so an application does not bundle the generator.

- 2bec091: Add `@prism-system/contract`, the platform-neutral half of Prism: component and icon
  vocabulary, native expectations, shared semantic props, the token engine with web and React
  Native output, and the shared catalog and recipe metadata shapes.

  `@prism-system/ui-core` now takes the vocabulary and the shared value types from it. Every
  existing export of `@prism-system/ui-core` keeps its name, type, and value, so web consumers
  change nothing.

  The token source accepts optional `themes.*.color.accent`, `typography.family.display`, and
  `motion.easing.spring` entries. Both themes must declare the same colors.

- 238b2cb: A new package holds tested screens built from Prism components: shells, forms, sign-in,
  settings, dashboards, lists, tables, and information pages. Each one is source to copy, ships
  in a generated `recipes.json` with the exact components and icons it uses, and runs live with
  any design system that has them.

  A recipe in the index may list every file to copy in `files`.

  `contact-form`, `settings`, and `record-list` also have a React Native source.
