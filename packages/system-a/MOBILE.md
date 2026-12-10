# Mobile adaptation

System A is Meridian at every width. Mobile is a capability layer, not a second visual
language: the same warm paper, ink actions, verdigris signal, editorial display type,
mono data labels, 4/7/10 geometry, and light/dark compositions. What changes is the
physical scale of interaction — hit areas, field type, overlay height, and how dense
navigation behaves on a touch screen.

This document is the current mobile contract for `@prism-system/ui-system-a`. It covers
the package and the composition rules consuming apps must follow. Component variants,
sizes, and compound members remain published by the generated
[`design-system.json`](./design-system.json) manifest.

## Principles

- **Do not shrink the desktop interface.** Desktop and fine-pointer tablet values stay
  where they were, except for shared fixes: hover gating, wrapping, overflow containment,
  the Switch travel correction, and read-only/disabled legibility.
- **Touch is a capability, not a width.** `@media (pointer: coarse)` raises target sizes
  and field type. A narrow desktop window still gets the desktop pointer treatment.
- **Narrow is a composition change.** The canonical narrow breakpoint is `sm = 40rem`.
  It changes page gutters, scroll rails, footer wrapping, and the phone overlay
  presentation. A phone bottom sheet uses one documented `30rem` query for Dialog,
  Toast, and AlertDialog actions only.
- **Preserve the component contract.** No required name, prop, variant, compound member,
  focus path, Escape behavior, focus trap, or ARIA relationship changed. Mobile work is
  CSS plus additive attribute defaults (`inputMode`, `enterKeyHint`) and internal
  positioning defaults.
- **Every visual decision stays token-based.** `tokens.source.json` is unchanged. The
  mobile roles are derived metrics in `src/styles/semantics.css`; no component introduces
  a raw color, a literal radius, or a new stylesheet.

## Conditions

| Condition   | Query                                       | Used for                                                             |
| ----------- | ------------------------------------------- | -------------------------------------------------------------------- |
| Narrow      | `@media (max-width: 40rem)`                 | Page gutters, wrapping, scroll rails, bounded panels                 |
| Coarse      | `@media (pointer: coarse)`                  | 44px targets, 16px field type, press-only feedback, static skeletons |
| Fine hover  | `@media (hover: hover) and (pointer: fine)` | Every `:hover` rule, without exception                               |
| Phone sheet | `@media (max-width: 30rem)`                 | Dialog sheet, Toast full width, AlertDialog stacked actions          |

Components that must react to their own width use container queries or intrinsic layout
(for example `CheckboxGroup`). The Sidebar root cannot query itself and remains a known
limitation: a very narrow embedded tile still follows the viewport rule; apps should
stack the composition outside it.

## Touch metrics

The coarse layer is declared after the density blocks and matches every density root and
wrapper. `data-prism-density="compact"` may keep its tighter horizontal rhythm and
surface padding, but it can never reduce a physical target below 44px. Spacious may grow
above the floor.

| Role                    | Desktop          | Coarse         | Compact coarse | Spacious coarse |
| ----------------------- | ---------------- | -------------- | -------------- | --------------- |
| Control height sm/md/lg | 28 / 34 / 40px   | 44 / 46 / 48px | 44 / 46 / 48px | 46 / 48 / 50px  |
| Menu / option row       | 32px             | 44px           | 44px           | 48px            |
| Selection hit area      | 28px             | 44px           | 44px           | 44px            |
| Tag / list / tree row   | 28 / 40 / 40px   | 44px           | 44px           | 44px            |
| Input text              | 14px (12px `sm`) | 16px           | 16px           | 16px            |
| Hint / caption          | 11px             | 12px           | 12px           | 12px            |
| Table cell / head       | 13 / 11px        | 14 / 12px      | 14 / 12px      | 14 / 12px       |
| Slider thumb / track    | 14 / 4px         | 24 / 6px       | 24 / 6px       | 24 / 6px        |

Named mobile roles include `--maivand-a-touch-target`, `--maivand-a-switch-hit-size`,
`--maivand-a-switch-travel-*`, `--maivand-a-tag-height`, `--maivand-a-list-row-height`,
`--maivand-a-tree-row-height`, `--maivand-a-typography-input-size`,
`--maivand-a-typography-caption-size`, `--maivand-a-container-gutter`,
`--maivand-a-overlay-gutter`, `--maivand-a-overlay-max-height`,
`--maivand-a-floating-max-height`, `--maivand-a-floating-max-width`,
`--maivand-a-sheet-max-height`, and the four logical safe-area aliases. Safe areas
resolve to `0` when an app has not opted into `viewport-fit=cover`.

## Platform layer

`src/styles/base.css` owns the browser artifacts no individual component should repeat:

- transparent tap highlight and `text-size-adjust: 100%`;
- `touch-action: manipulation` on button-like controls, links, labels, and native
  selection/file inputs;
- `user-select: none` / `-webkit-touch-callout: none` on controls, never on body text;
- `overscroll-behavior: contain` for component scroll regions;
- `color-scheme: light` on the root and `color-scheme: dark` on the dark theme, so native
  pickers, scrollbars, and form chrome follow Meridian;
- a hard 16px coarse floor for `input`, `select`, `textarea`, and the Select trigger,
  including `sm` variants — smaller fields are never worth an iOS zoomed layout;
- read-only fields keep secondary text on sunken paper with a default cursor; disabled
  fields keep their token treatment without a second iOS opacity dim.

Press feedback replaces hover on touch. Surfaces use the `state-active` wash; buttons
keep the existing press gradient; text controls reach accent/ink; selection controls
press through the mark, dot, or thumb. Hover remains available only on a fine pointer,
and keyboard highlight, open, checked, selected, focus, and disabled states stay outside
the hover query.

## Component behavior

### Overlays

- **Dialog** stays centered above `30rem` and becomes a bottom sheet at phone width:
  `90dvh` cap, full width, top-only radius, sticky header/footer, safe bottom inset, and
  a transition that is removed under reduced motion. Put the close control inside the
  sticky header on a phone; a direct content close scrolls with the body.
- **AlertDialog** never becomes a sheet. It stays centered, caps to the dynamic viewport,
  scrolls its body, and stacks full-width actions at phone width with the destructive
  action last.
- **Toast** moves from a 22rem bottom-right slip to a full-width bottom viewport on a
  phone, clears the home indicator, caps its height, and gives the close/action a 44px
  coarse target.
- **Popover** is always bounded and internally scrollable with contained overscroll.
- **Tooltip** caps to the viewport and wraps; on a coarse pointer the inline trigger
  carries a 44px hit square without changing line rhythm. It remains supplemental.
- **DropdownMenu**, **Select**, and **Combobox** fit the viewport, cap their height,
  contain overscroll, and wrap long labels. Menu, option, and trigger targets take the
  touch ladder. Combobox remains anchored (the core primitive has no portal); keep it out
  of clipping ancestors.

### Navigation and data

- **Tabs** become a horizontal rail on narrow screens with a hidden scrollbar, contained
  overscroll, non-shrinking labels, and the active rule still painted on the list
  hairline. Vertical tabs stay a column.
- **Breadcrumbs** become a readable horizontal scroller: links keep their text and only
  the current item may ellipsize.
- **Toolbar** scrolls horizontally rather than wrapping; separators remain.
- **ToggleGroup** becomes full-width equal segments with ellipsized labels.
- **Pagination**, **TagGroup**, **TreeView**, and **ListBox** consume the 44px touch
  rows. The tree twisty gets a 44px hit area without changing the row height; tag chips
  use the dedicated 44px tag floor rather than the 48px large control height.
- **Table** ships the documented `.maivand-a-table-scroll` wrapper
  (`overflow-x: auto`, contained overscroll, touch scrolling). Long cell text wraps;
  end-aligned amounts stay one line and scroll. The sticky head sticks within the
  wrapper; a horizontal-only wrapper is the nearest scrollport, so it does not pin the
  head to the page. Give the wrapper a max height when it must own vertical scroll and
  keep the header persistent.
- **Accordion** gates hover and adds a press wash while keeping its native trigger.
- **Timeline** raises captions and wraps long event text.

### Forms

- **Button** resolves every size and icon button through the 44/46/48 touch ladder while
  keeping the press gradient and disabled/busy behavior.
- **Input**, **Textarea**, **SearchField**, **DatePicker**, **TimeField**,
  **DateRangePicker**, **FileUpload**, and **NumberField** use the 46px coarse shell and
  the 16px base text floor. The SearchField input itself fills its 46px shell (not just
  the text line), so the whole field is tappable. Search defaults to
  `enterKeyHint="search"`, no autocapitalize/autocorrect, and no spellcheck; NumberField
  defaults to `inputMode="decimal"`. Native pickers and spinbuttons are preserved.
- **Checkbox**, **CheckboxGroup**, and **RadioGroup** keep their 16px box/ring geometry
  but grow the hit row to 44px; the press reads through the mark or dot.
- **Switch** keeps its 36×20 track and gains a centered 44×44 transparent hit slop. The
  large thumb travel is corrected with `--maivand-a-switch-travel-*` (a desktop fix as
  well).
- **Slider** and **RangeSlider** use the 24px thumb / 6px track coarse metrics;
  RangeSlider gains `touch-action: pan-y` and keeps its thumbs inside the track inset.
- **FileUpload** keeps the native picker with a 44px selector row and ellipsized names.
  **FileDropzone** keeps its 72px target and gains a danger focus ring; selected-file
  feedback is intentionally deferred (use FileUpload on phones).
- **FormField** and **Fieldset** raise hints/errors to 12px and wrap long labels; ARIA
  wiring is unchanged.

### Layout and static components

- **Card** and **Section** footers wrap at narrow width so two actions fit at 320px.
- **Metric** values and labels wrap instead of widening the grid; **Heading** long words
  break; **Badge** labels wrap on narrow screens and take the 12px caption floor on
  coarse pointers.
- **Container** and **Center** consume the mobile gutter token (10px desktop, 16px
  narrow).
- **EmptyState** uses the 24px phone inset; **Skeleton** is static on a coarse pointer.
- **Link** gets a press color and gates hover. Inline links in running text keep their
  line box; a standalone link needs app-level padding or a wrapper to reach a 44px
  target. Interactive **Avatar** chips grow to 44px; a non-interactive avatar stays
  32px. **DescriptionList** and **Alert** take the caption/term floor and wrap.
- Intrinsically responsive geometry (Grid, Cluster, AspectRatio, Separator, Progress,
  Meter, Spinner, Text) is unchanged.

## App composition

Consuming apps own the document and the page shell:

- Export a Next.js `viewport` with `width=device-width`, `initialScale: 1`,
  `viewportFit: "cover"`, `interactiveWidget: "resizes-content"`, `colorScheme`,
  and light/dark `themeColor`. Never use `maximum-scale=1` or `user-scalable=no`.
- Initialize the theme before paint from storage/`prefers-color-scheme`, persist it, and
  update `theme-color` when the user toggles. `data-prism-theme` must exist before the
  first paint.
- Use `100dvh`/`100svh` for shells, paint the canvas on `html/body`, and pad fixed or
  sticky chrome with `env(safe-area-inset-*)`. Set document `overscroll-behavior: none`.
- Wrap every table usage in `.maivand-a-table-scroll`.
- Compose mobile navigation (drawer/toggle, focus trap, bottom bar) in the app; the
  design system owns the rows, not the navigation model.
- Keep actions inside Card/Section/Dialog/AlertDialog footers in the composition. Put a
  Dialog close inside the sticky header on phones.
- Do not patch package internals with app CSS or copy package CSS into the product.

The Showcase and Reference App in this repository demonstrate the shell rules at
320–430px, including safe areas, theme boot, page navigation, table wrappers, and the
phone Dialog sheet.

## Validation

Automated coverage lives in `system-a.test.mjs`: it asserts the coarse layer order and
floor, density precedence, `color-scheme`, safe-area/floating tokens, the platform
reset, zero ungated `:hover` occurrences, the phone Dialog sheet, Toast/Table/Tabs
contracts, Switch travel/hit slop, and the touch keyboard defaults. `pnpm ds:check
system-a` covers the package, Showcase, and Reference App integration.

Browser review is manual because CI has no browser. The useful matrix is:

| Width | What it proves                                                             |
| ----- | -------------------------------------------------------------------------- |
| 320   | Smallest supported; header, two-action footers, 272px dialog, table scroll |
| 360   | Common Android baseline                                                    |
| 390   | iPhone baseline; overlay sheet, 44px targets                               |
| 430   | Pro Max; full-width toast and form footers                                 |
| 768   | Tablet; container queries, two-up grids                                    |
| 1024  | Tablet landscape; desktop shell intact                                     |

Check both themes, the phone keyboard open (search, dialog form, invite form), landscape
safe-area insets, reduced motion, and a course-pointer density pass with
`data-prism-density="compact"` on the root and on a wrapper. A component is not done
until it has no page overflow, every target measures at least 44×44 CSS px, text-entry
controls compute to 16px, hover does not stick, focus remains visible, and the desktop
composition is unchanged.

### Rendered evidence

The current pass used the production Showcase and Reference App in Chromium with 3× DPR
and touch emulation (`pointer: coarse`, `hover: none`), both themes.

- 320/360/390/430 and tablet 768/1024 have no document overflow. At 390, a 200% root
  text zoom still has no horizontal page overflow; the Showcase header becomes two rows
  and the tab rail scrolls.
- Buttons measure 44–48, checkboxes/radios 44, pagination/tree/tag/list/tab rows 44–46,
  and SearchField's input is 44 inside a 46px shell. Text-entry controls compute to
  16px. Compact density on a coarse root still yields 44px checkboxes/radios, 46px tabs,
  and 48px buttons.
- At 320 the Showcase tab rail is 296px wide with 330px of content and `overflow-x:
auto`; the table wrapper is 280px with contained inline overscroll; Toolbar and
  Breadcrumbs scroll instead of widening the page.
- Dialog at 320/393 is full width, bottom-flush, capped at `90dvh`, top-radius only,
  with sticky header/footer and 46px footer actions. A long variant sheet scrolls its
  body while the footer stays reachable. AlertDialog stays centered (361px at 393) with
  stacked full-width actions.
- DropdownMenu and Select items measure 44px with 14px labels; the Select viewport caps
  at 352px with contained overscroll; Popover is bounded at 820px high / 361px wide;
  Toast spans 361px at a 393px viewport with a 44px close.
- Desktop at 1280 with a fine pointer is unchanged: 40px header, 35px tab list, 28–40px
  buttons, and a centered 480×157 Dialog with 10px radius; no overflow. The Reference
  desktop shell keeps its 242px sidebar and bottom-right 352px toast.
- Theme boot and persistence were checked (toggle → reload keeps the saved theme and
  `theme-color`). The Reference app at 320 has a 44px scrolling nav and a 320px report
  sheet whose 46px footer actions are reachable; the demo toast yields while the sheet
  is open.

Limits: this is Chromium device emulation, not iOS Safari or real hardware. Safe-area
insets resolve to zero in emulation; keyboard-open states were checked structurally, not
with a real software keyboard. There is no automated cross-browser visual regression
suite.

## Deferred, intentionally

- Combobox portal/positioning (the core primitive has no portal; CSS bounds it).
- Visible NumberField steppers (native spinbutton semantics are preserved; typed entry
  with `inputMode="decimal"` is the supported mobile path).
- A Slider value readout inside the primitive (app composition).
- FileDropzone selected-file list (use FileUpload on phones).
- Sidebar self-container adaptation for very narrow embedded tiles.
- Stack's existing viewport collapse inside narrow tiles.
- Table record-card layout (the package ships the scroll wrapper; cards are app
  composition).
- Toast queue policy (the app owns count and duration).
