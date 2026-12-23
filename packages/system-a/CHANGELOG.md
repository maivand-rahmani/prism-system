# Changelog — @prism-system/ui-system-a

## 4.3.0

### Minor Changes

- 5222022: Projects can add their own components next to the contract. `prism.components.json` describes
  them, `@prism-system/contract/kit` validates and scaffolds them, and `createCatalog` lists them
  together with contract components and system extensions.

  Every system stylesheet also declares its tokens under system-neutral names, for example
  `--prism-color-text-primary`, so a project's component follows whichever system is installed.
  Existing variables are unchanged.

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

### Patch Changes

- 19b0a3f: Fix defects found by the first browser run of the component suites.

  - System A: an icon button keeps its square size on a phone, the coarse hit area of
    `Switch` is centered, short `Tabs` labels reach the 44px target, and the `Switch` thumb
    and the text of `Accordion`, `Table`, `Select` and `RadioGroup` follow RTL. A `Dialog`
    no longer overflows a phone in a product without a global `box-sizing` reset, inactive
    `ToggleGroup` labels reach AA contrast, and `CheckboxGroup` keeps ARIA state on its
    checkboxes, where it is valid.
  - System B: `Toast.Close` dismisses its toast, an icon button is 40px tall, `Input` no
    longer overflows at 320px, `Switch`, `Timeline`, `RadioGroup` and the toast close button
    follow RTL, and reduced motion stops the endless spinner and skeleton animations and
    reaches portaled surfaces. Destructive `Button` text and a plain `Tooltip.Trigger` are
    readable.
  - System B: the text of `Timeline` stands beside its rail instead of inside it, `Alert` parts
    get their own type and spacing, and an invalid `Select` and a disabled `Select`, `Input` or
    tab look it.
  - System A: the spinner of a loading `Button` and the dot of a `Badge` are drawn.
  - Systems A and B: a focused tab panel shows a focus ring, and in Safari so do the date and
    time fields.
  - System PLR: the days of the neighboring months in `Calendar` reach AA contrast.
  - All systems: a named `Avatar` is exposed as an image and `Toast.Viewport` as a region,
    so their labels are valid ARIA.

- 3e0e9f7: `Checkbox`, `Switch`, and `RadioGroup` inside a form no longer widen a right-to-left page. The
  hidden input that holds the form value stays one pixel in size instead of the control's width.
- fbb22be: `SearchField` shrinks with a narrow parent instead of keeping its natural width.
- 04f1ec9: A `Table.Head` with `scope="row"` looks like the cells of its row instead of a column label.
- Updated dependencies [5222022]
- Updated dependencies [909857f]
- Updated dependencies [b904e5d]
- Updated dependencies [5222022]
- Updated dependencies [2bec091]
- Updated dependencies [238b2cb]
  - @prism-system/contract@0.1.0
  - @prism-system/ui-core@3.3.0

## 4.2.0

### Minor Changes

- a46841e: System A now adapts to touch and narrow viewports without changing the Meridian
  identity. A coarse-pointer layer raises every interactive target to the 44px floor
  (density cannot undercut it), text-entry controls get a 16px mobile floor, hover is
  gated to fine pointers and replaced by press feedback, and floating surfaces respect
  `dvh` and safe-area insets. Dialog becomes a phone bottom sheet; Toast, Popover,
  Tooltip, DropdownMenu, Select, and Combobox fit the visible viewport; Tabs,
  Breadcrumbs, and Toolbar become contained scroll rails; Table ships a scroll wrapper;
  forms, selection controls, navigation, and data rows take touch sizing.

  The Showcase and Reference App gain viewport/safe-area/theme boot, dynamic viewport
  shells, mobile navigation, and app-owned table wrappers. Required APIs, compound
  members, desktop geometry, both themes, and the current contract remain unchanged.

## 4.1.0

### Minor Changes

- c5e208b: System A becomes **Meridian**: warm chalk paper and ink, one deep verdigris signal,
  an editorial Newsreader display hierarchy over Instrument Sans, mono data labels and
  tabular figures, 4/7/10 geometry, 1px hairlines with 2px rules, flat paper surfaces
  with reserved elevation, compact density, and functional motion with complete
  reduced-motion coverage.

  - Design tokens are rebuilt for light and dark themes. Dark is a separate composition:
    green-black canvas, bone text, bone primary actions, pastel-tuned status colors, and
    deeper true-black shadows. `src/styles/semantics.css` derives the field, footer,
    overlay, state, rule, disabled, soft-status, destructive, and metric roles from
    canonical tokens, adds `data-prism-density="compact|spacious"`, and provides the
    display-family, `maivand-a-numeric`, and `maivand-a-mono` typography roles.
  - Typography is replaced: Newsreader for page/section titles, metric figures, and
    dialog titles; Instrument Sans for the interface; IBM Plex Mono for column headers,
    metric labels, fieldset legends, identifiers, and exact amounts. The package declares
    the families and fallbacks; consumers load the fonts.
  - Component appearance is redesigned across the library: ink primary actions, recessed
    fields, pale-sage selection surfaces with 2px accent insets, underline tabs, ledger
    metrics, zebra data tables with mono end-aligned amounts, classification badges,
    opaque elevated overlays, and a precise 2px focus rule.
  - The icon catalog keeps all fifty canonical names and the stable `${Name}Icon` API;
    the shared stroke weight moves to 1.5 with `currentColor`, one optical size, and
    reduced-motion-safe loading.
  - The optional catalog is completed: `TagGroup`, `ListBox`, `TreeView`, `TimeField`,
    `RangeSlider`, `DateRangePicker`, and `FileDropzone` now ship with real behavior,
    Meridian styling, public exports, runtime entries, and descriptor entries. System A
    declares all thirty-one optional capabilities.

  Compatibility: required component names, required props, variants, and compound
  members are unchanged; this is a visual identity change. The generated manifest still
  declares the newly added optional component names, so install or upgrade a `prism-ds`
  reader that knows them before upgrading this system.

## 4.0.3

### Patch Changes

- Updated dependencies [1e3b1c5]
  - @prism-system/ui-core@3.2.0

## 4.0.2

### Patch Changes

- Updated dependencies [530ae84]
- Updated dependencies [0938ef8]
  - @prism-system/ui-core@3.1.0

## 4.0.1

### Patch Changes

- Updated dependencies [3ba09d6]
  - @prism-system/ui-core@3.0.1

## 4.0.0

### Major Changes

- bf53e2c: Shipped `design-system.json` manifests are now `schemaVersion: 5` with the same numeric
  `contractVersion: 4`. Every manifest carries a required `entrypoints` map whose
  requirements are resolved from `package.json` dependency/peer metadata, optional
  per-component `effects` (features, rendering, reduced-motion, graphics fallback), and an
  optional nonempty `extensions` map for verified custom PascalCase exports with an
  `apiVersion`, entrypoint, description, docs/example references, and effects. The
  package-owned `design-system.source.json` descriptor moves to `schemaVersion: 4` and
  gains the same optional `entrypoints`/`extensions`/`effects` declarations; it stays
  repository-only and is never shipped. `@prism-system/ui-core` and the shared component
  contract are unchanged.

  Readers built for schema 4 (or schema 3) cannot consume schema-5 manifests, so this
  upgrade needs explicit lockstep coordination: publish `@prism-system/tools` together
  with both systems, and upgrade `prism-ds` together with the installed system.
  `prism-ds` now requires `schemaVersion: 5`, rejects older manifests, and reads the
  entrypoint requirements and custom extension catalog only from the installed public
  manifest without executing package code. An older `prism-ds` cannot read a schema-5
  manifest.

## 3.1.1

### Patch Changes

- 144aef9: Clarify the React Server Components boundary for compound Card parts: in a Next.js App Router Server Component, render `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, and `CardFooter` from the package root instead of `Card.Header`, which stays available inside client components. The shipped README, AGENTS.md, and USAGE.md docs document the flat exports and a small `"use client"` wrapper alternative.

## 3.1.0

### Minor Changes

- 63c74ec: Publish the package root as a client entry: both the ESM and CJS bundles now open with a top-level `"use client"` directive, so a Next.js App Router Server Component can import and render the components as client references. The `./tokens` subpath stays server-safe in both formats.

## 3.0.0

### Major Changes

- fd0605b: Shipped `design-system.json` manifests are now `schemaVersion: 4` with the numeric
  `contractVersion: 4` and publish the full 29-required-component catalog. The
  package-owned `design-system.source.json` stays a repository-only `schemaVersion: 3`
  input and is never shipped or read from consumers.

  Readers built for schema 3 cannot consume schema-4 manifests, so this upgrade needs
  explicit lockstep coordination: publish `@prism-system/ui-core`, both systems, and
  `@prism-system/tools` in the same release, and upgrade `prism-ds` together with the
  installed system. An older `prism-ds` cannot read a schema-4 manifest, and the current
  tooling rejects schema 3.

### Patch Changes

- fd0605b: Preserve refs, handlers, and existing ARIA descriptions when composing FormField
  controls. Associate mounted help and error parts, keep default Control as a div
  wrapper, and apply invalid appearance from aria-invalid to Input and Textarea.
  Clarify the shared FormField contract, correct Stack metadata, and ship complete
  required-component composition examples with both systems.
- Updated dependencies [fd0605b]
- Updated dependencies [fd0605b]
  - @prism-system/ui-core@3.0.0

Historical release notes are archived at
[`docs/archive/release-history/ui-system-a.md`](../../docs/archive/release-history/ui-system-a.md).

Record every user-visible change with Changesets (`pnpm changeset`). Versioning and
publishing remain explicit, human-controlled steps; no local command publishes a
package. The current contract and lifecycle are documented in
[`docs/v4/README.md`](../../docs/v4/README.md) and
[`docs/guide.md`](../../docs/guide.md).
