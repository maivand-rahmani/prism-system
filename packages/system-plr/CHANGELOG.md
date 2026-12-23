# @prism-system/ui-system-plr

## 0.6.0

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
- 0b6ed37: The labels of inactive `Tabs` are dark enough to read on the tab list: 4.5:1 or more in both themes.
- 04f1ec9: A `Table.Head` with `scope="row"` looks like the cells of its row instead of a column label.
- Updated dependencies [5222022]
- Updated dependencies [909857f]
- Updated dependencies [b904e5d]
- Updated dependencies [5222022]
- Updated dependencies [2bec091]
- Updated dependencies [238b2cb]
  - @prism-system/contract@0.1.0
  - @prism-system/ui-core@3.3.0

## 0.5.0

### Minor Changes

- bb9246c: Bookmark, a new brand look for Plan Like Rahmani: white pages on warm canvas, forest green, eight
  activity color families, Onest for interface text, Vazirmatn and Playpen Sans Arabic for Persian and
  Dari, larger type, softer depth, and a dark theme to match. Every component is restyled.

  New `./product` entrypoint with the brand mark, navigation and tab bars, sheet, charts, calendar,
  3D books, page turns, a sky whose sun and moon follow the local clock, illustrations, and product
  icons. New `DirectionProvider`, and right-to-left support in Tabs, RadioGroup, ToggleGroup, Toolbar,
  Select, and DropdownMenu. Heading gains `size`; Text gains `tone`, `size`, `weight`, and `numeric`;
  Progress gains `accent`; table cells align with `align`. The Button loading spinner spins again.

  `PageFlip` takes `pending`, so the old page stays while the next one loads. `PaperBleed` lets a
  picture reach the edge of a page. Overlay triggers and close buttons with `asChild` no longer add
  button classes to the child they wrap.

  Outline cards now sit on a raised background, links have no inline padding, an empty state inside a
  card or paper is flat, and inputs never push past their column. On a phone the dialog footer stays
  in reach while a long sheet scrolls, and the hero sky keeps its sun below the words.

  The brand is a character: `Mascot` draws Rahmani in eleven animated moods, `BrandMark` and
  `BrandLogo` carry the small mark and the drawn name, and `DayPattern` is the 24-hour pattern.
  `SkyScene` takes a `foreground`, and `TimeBar` takes `cells`, for a bar of 24 hours.

  The Manrope font files are gone. The paper and oak grain variables still exist but are `none`.

## 0.4.0

### Minor Changes

- 1e3b1c5: Add fourteen optional component contracts and their Plan Like Rahmani implementations:
  Popover, AlertDialog, ToggleGroup, Toolbar, TagGroup, ListBox, TreeView, TimeField,
  SearchField, CheckboxGroup, RangeSlider, DateRangePicker, Spinner, and FileDropzone.
  The twenty-nine required components and optional omission semantics are unchanged.

  Update `prism-ds` to recognize the expanded catalog and improve narrow-terminal
  confirmation, project details, and large-catalog navigation. Older `prism-ds` versions
  reject manifests containing the new component names; upgrade the CLI before installing
  or upgrading to a design system that declares them.

### Patch Changes

- Updated dependencies [1e3b1c5]
  - @prism-system/ui-core@3.2.0

## 0.3.0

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
- Updated dependencies [530ae84]
- Updated dependencies [0938ef8]
  - @prism-system/ui-core@3.1.0

## 0.2.0

### Minor Changes

- 28020df: Add self-hosted handwritten typography for diary entries.

  - Bundle Caveat variable WOFF2 subsets (Latin, Latin Extended, Cyrillic,
    Cyrillic Extended) so handwriting works offline with `styles.css` and covers
    Russian, English, and digits.
  - Publish `typography.family.handwriting` as a token: available in the
    `@prism-system/ui-system-plr/tokens` export,
    `--maivand-plr-typography-family-handwriting` in CSS, and
    `--font-prism-handwriting` in the Tailwind bridge.
  - Add `Text variant="handwriting"` alongside the default `body` treatment for
    short reflective copy.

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

- Updated dependencies [3ba09d6]
  - @prism-system/ui-core@3.0.1

## 0.1.1

### Patch Changes

- 4003588: Prepare the Plan Like Rahmani design system for automated releases.
