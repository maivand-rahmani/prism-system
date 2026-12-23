# Changelog — @prism-system/ui-core

## 3.3.0

### Minor Changes

- 909857f: Components follow the direction of the page. Select, Tabs, RadioGroup, DropdownMenu,
  ToggleGroup, and Toolbar no longer write `dir="ltr"` into a right-to-left page; their arrow
  keys and popups use the direction around them and react when it changes. An explicit `dir`
  still wins. TreeView swaps its horizontal arrow keys in right-to-left content.

  In System PLR, `DirectionProvider` still sets the direction for everything inside it, and
  without it a component also follows a `dir` set on a part of the page.

  The ES module build is split per component, icon, and System PLR product file, so an application ships only what it
  imports: one `Button` costs about 2 KB of compressed JavaScript instead of 83 KB. Every
  public import, the CommonJS build, and the stylesheet stay the same.

  In Next.js a Server Component that imports from a system ships only the components it renders.
  Turbopack and webpack find client code differently, so the package root, `./icons`, and
  `./product` now have a second ES form for webpack, chosen by the `webpack` export condition.

  The published types name every package they use in `dependencies`, so they also resolve in an
  install without hoisting.

  `@prism-system/ui-core` adds `ToggleGroupRoot`, `ToolbarRoot`, `ToolbarToggleGroupRoot`, and
  `logicalKey`.

- 2bec091: Add `@prism-system/contract`, the platform-neutral half of Prism: component and icon
  vocabulary, native expectations, shared semantic props, the token engine with web and React
  Native output, and the shared catalog and recipe metadata shapes.

  `@prism-system/ui-core` now takes the vocabulary and the shared value types from it. Every
  existing export of `@prism-system/ui-core` keeps its name, type, and value, so web consumers
  change nothing.

  The token source accepts optional `themes.*.color.accent`, `typography.family.display`, and
  `motion.easing.spring` entries. Both themes must declare the same colors.

### Patch Changes

- Updated dependencies [5222022]
- Updated dependencies [b904e5d]
- Updated dependencies [5222022]
- Updated dependencies [2bec091]
- Updated dependencies [238b2cb]
  - @prism-system/contract@0.1.0

## 3.2.0

### Minor Changes

- 1e3b1c5: Add fourteen optional component contracts and their Plan Like Rahmani implementations:
  Popover, AlertDialog, ToggleGroup, Toolbar, TagGroup, ListBox, TreeView, TimeField,
  SearchField, CheckboxGroup, RangeSlider, DateRangePicker, Spinner, and FileDropzone.
  The twenty-nine required components and optional omission semantics are unchanged.

  Update `prism-ds` to recognize the expanded catalog and improve narrow-terminal
  confirmation, project details, and large-catalog navigation. Older `prism-ds` versions
  reject manifests containing the new component names; upgrade the CLI before installing
  or upgrading to a design system that declares them.

## 3.1.0

### Minor Changes

- 0938ef8: Add the shared fifty-icon Prism catalog. Core now exports the canonical
  `ICON_NAMES`, `ICON_CATEGORIES`, `IconName`, `IconProps`, and `IconComponent`
  contract without any SVG, colors, or Lucide dependency. `@prism-system/ui-system-plr`
  ships all fifty icons from its `./icons` entrypoint, inherits the system's ink and
  themes, and validates its declaration against the real source and build exports.
  The template now generates the same fifty-icon entrypoint, and `prism-ds` gains an
  offline `icons [name] --cwd <root> [--json]` catalog plus icon-aware check-usage,
  switch, check, and doctor behavior. The shipped manifest stays schema 5: icon
  availability is the real `publicApi["./icons"]` list, so released readers continue
  to accept the manifest and simply do not expose the new catalog command.

### Patch Changes

- 530ae84: Support dependency updates and local CLI self-updates at pnpm workspace roots, and
  verify the current installed package after pnpm replaces its link. Align Radix overlay
  dependencies so nested dialogs and selects share the same dismissal layer in supported
  installations. Give PLR icon buttons a 3rem minimum target in both dimensions and prevent
  them from shrinking in flex layouts.

## 3.0.1

### Patch Changes

- 3ba09d6: Fix the shared Select listbox and the Plan Like Rahmani font delivery.

  - Core `SelectContent` now renders the required Radix viewport, restoring
    ArrowUp/ArrowDown/Home/End navigation, typeahead, and scroll buttons.
  - Core `SelectItem` now routes children through `SelectItemText`, restoring the
    selected-value display, native form options, and controlled value stability
    when a form option list changes dynamically.
  - Core upgrades `@radix-ui/react-select` to 2.4.1 for its controlled-value
    synchronization fixes.
  - `@prism-system/ui-system-plr` self-hosts Literata and Manrope WOFF2 subsets,
    so `styles.css` no longer emits a remote Google Fonts `@import` that breaks
    Turbopack or gets dropped in production builds.
  - Document that `Stack` owns its gap and that product wrappers are the intended
    way to change spacing.

## 3.0.0

### Major Changes

- fd0605b: The shared contract now requires the full 29-component map. Nine contracts are newly
  required on top of the previous V4 layer's twenty: `Center`, `Cluster`, `Sidebar`,
  `AspectRatio`, `Combobox`, `DatePicker`, `NumberField`, `Slider`, and `FileUpload`. The
  parallel V2/V4 aliases and the separate V4 registry are gone in favor of one
  `DesignSystemComponents` map, one `DesignSystem` type, and one
  `createDesignSystemRegistry`; `contractVersion` stays the numeric `4`.

  Design-system implementers must now provide all 29 entries: maps with only the previous
  twenty no longer typecheck and are rejected at registration. Release in lockstep with
  the schema-4 systems and `@prism-system/tools`.

### Patch Changes

- fd0605b: Preserve refs, handlers, and existing ARIA descriptions when composing FormField
  controls. Associate mounted help and error parts, keep default Control as a div
  wrapper, and apply invalid appearance from aria-invalid to Input and Textarea.
  Clarify the shared FormField contract, correct Stack metadata, and ship complete
  required-component composition examples with both systems.

Historical release notes are archived at
[`docs/archive/release-history/ui-core.md`](../../docs/archive/release-history/ui-core.md).

Record every user-visible change with Changesets (`pnpm changeset`). Versioning and
publishing remain explicit, human-controlled steps; no local command publishes a
package. The current contract and lifecycle are documented in
[`docs/v4/README.md`](../../docs/v4/README.md) and
[`docs/guide.md`](../../docs/guide.md).
