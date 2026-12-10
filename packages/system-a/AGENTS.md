# System A package rules

`@prism-system/ui-system-a` is an independent design system implementing the current
contract (version 4). System A is Meridian: warm chalk paper and ink, one deep verdigris
signal, an editorial display serif over an interface sans, mono data labels, and
precision rules, built for professional data-dense business software. Keep contrast
readable, borders as hairlines, primary actions ink-led, the verdigris accent reserved for
links, focus, and selection, numerals tabular, and motion short and functional. All
visual decisions live in this package's tokens and stylesheets; consuming apps should
compose the components rather than replace their visual language.

## Visual direction

- Summary: A precise, editorial design system for professional, data-dense business
  operating systems.
- Direction: Meridian — warm chalk paper and ink, hairline borders with 2px editorial
  rules, small deliberate radii (4/7/10), flat paper surfaces with reserved elevation,
  one deep verdigris accent for links/focus/selection, ink primary actions, Newsreader
  display hierarchy over Instrument Sans, IBM Plex Mono data labels and tabular figures,
  compact density, restrained enter/exit motion, complete light and dark themes.
- References: Linear's interaction clarity, Stripe's data presentation and typography,
  Swiss editorial typography. They are references, not templates: do not copy their
  palettes or layouts.
- Typefaces: Instrument Sans (interface), Newsreader (display titles and metric
  figures), IBM Plex Mono (labels, identifiers, amounts). The package declares the
  families and fallbacks but ships no binaries; consumers load the fonts.
- Avoid: gradients, decorative shadows, oversized rounded cards, colored primary
  buttons, generic blue-purple accents, decorative animation, inconsistent radii,
  oversized display type, and consumer-app styling overrides.

## Mobile behavior

Mobile is a capability layer on the same Meridian identity, not a second visual
language. Touch sizing and field type are floors in `src/styles/semantics.css` and
`src/styles/base.css`: a coarse pointer gets at least 44px targets and 16px text-entry
controls, and density modes may tune rhythm but never shrink a physical target. Every
`:hover` rule lives under `@media (hover: hover) and (pointer: fine)` and is replaced
by a token-based press state on touch. Narrow composition uses the canonical `sm =
40rem` breakpoint; the only documented `30rem` one-off is the Dialog sheet, Toast
viewport, and AlertDialog action stack. Floating surfaces stay bounded with `dvh` and
safe-area insets. Do not add a separate mobile theme, a second component catalog, or
app-level overrides of package CSS. The full contract is in [MOBILE.md](./MOBILE.md).

## Available components

The package always exports the twenty-nine required components of the current
contract (version 4), in canonical order:

`Button`, `Input`, `Textarea`, `Card`, `Badge`, `Checkbox`, `RadioGroup`,
`Switch`, `Select`, `Tabs`, `Dialog`, `DropdownMenu`, `Tooltip`, `Separator`,
`Heading`, `Text`, `Link`, `Container`, `Stack`, `FormField`, `Center`,
`Cluster`, `Sidebar`, `AspectRatio`, `Combobox`, `DatePicker`, `NumberField`,
`Slider`, `FileUpload`.

The public API of these required exports is stable: never rename, remove, or alter one
to make room for something else. Do not maintain a second component catalog here or in
`README.md`: variants, sizes, and compound members are published by the generated
`design-system.json` manifest (`@prism-system/ui-system-a/manifest`), and the live
catalog is the Showcase route `/showcase/system-a`.

## Optional additions

System A declares these thirty-one optional capabilities, and only these: `Grid`,
`Section`, `Fieldset`, `Alert`, `Progress`, `Skeleton`, `Toast`, `Accordion`,
`Avatar`, `Breadcrumbs`, `Pagination`, `Table`, `Metric`, `DescriptionList`,
`Timeline`, `Meter`, `EmptyState`, `Popover`, `AlertDialog`, `ToggleGroup`,
`Toolbar`, `TagGroup`, `ListBox`, `TreeView`, `TimeField`, `SearchField`,
`CheckboxGroup`, `RangeSlider`, `DateRangePicker`, `Spinner`, and `FileDropzone`. Optional components are
real capabilities, not stubs; an omitted optional name means it is unavailable. Do
not add another optional component without implementing real behavior, local CSS, a
public export, a runtime entry, and a descriptor entry — then regenerate the manifest
so the declared set and the Showcase stay in sync.

## Icon catalog

System A declares all fifty canonical Prism icons in `design-system.source.json`
under `icons`, implemented in `src/icons/` and published from the reserved `./icons`
entrypoint as `${Name}Icon`. Icons are not components: never add a name to
`components` or to `capabilities.categories` for an icon. Every icon keeps the
Lucide-backed glyph behind the shared `IconGlyph`, inherits `currentColor`, uses the
one system stroke weight, and exposes no color, size default, or motion of its own
except `LoadingIcon`, whose rotation stops under reduced motion. Replacing a glyph
keeps the public name and props unchanged.

## Extension points

Improve the system here, and only here:

- `tokens.source.json` — colors, typography, spacing, containers, breakpoints,
  layers, radius, shadows, and motion. Regenerate derived token artifacts with
  `pnpm ds:manifest system-a --write`; never hand-edit generated files.
- `src/styles/semantics.css` — derived semantic roles (state surfaces, separators,
  disabled text, accent, overlays, soft status fills, destructive action), control
  and surface metrics, density modes, typography roles, and the display-family
  constant (`--maivand-a-typography-family-display`) because the canonical token
  schema has no display slot. Semantic color roles must derive from canonical tokens;
  metric values are centralized constants in this layer and must stay density-aware.
- `src/styles` — base scope, surface, state, and composition rules.
- `src/components` — component appearance, variants, states, and optional
  additive components. Each component lives in its own
  `src/components/<kebab>/` folder with `<Name>.tsx`, `<kebab>.css`, and
  `index.ts`.
- `src/icons` — the declared icon catalog and its presentation CSS.

Additions must remain package-local and additive. Product-specific compositions
belong in consuming apps, while shared behavior and accessibility should come
from `@prism-system/ui-core` rather than duplicated primitives.

## Rules

1. Use `@prism-system/ui-core` primitives, contract types, and `cn` before
   writing a new primitive.
2. Keep every visual decision — colors, typography, spacing, radius, borders,
   shadows, states, motion — in this package. Consume the system through props,
   not through className overrides.
3. Do not import another design system or app code. Use only
   `@prism-system/ui-core` and React.
4. Avoid arbitrary colors, radii, and shadows, and do not duplicate primitives
   that core already provides.
5. Preserve compound static members and normalize optional Radix `forceMount`
   values before passing them to primitives.

## Consumer contract

`@prism-system/ui-system-a` is the visual source of truth for products that adopt
it. An external coding agent consuming this package must:

1. **Identify the system and version.** The installed package is
   `@prism-system/ui-system-a`. `package.json.version` is authoritative, and the
   generated `design-system.json` manifest (also exported as
   `@prism-system/ui-system-a/manifest`) records the current contract
   (`contractVersion: 4`), the same exact version, the component catalog, variants,
   sizes, compound members, and the strict usage rules below. Read the manifest and
   this file before writing UI.
2. **Use the public API.** Import the twenty-nine required components from the
   package root and design tokens from `@prism-system/ui-system-a/tokens`.
   Icons are available only from the separate `@prism-system/ui-system-a/icons`
   entrypoint, and only the names the installed manifest declares there.
   Import ordinary CSS from `@prism-system/ui-system-a/styles.css`; Tailwind v4
   products may additionally load `@prism-system/ui-system-a/tailwind.css`. Never
   import package internals or paths that are not part of the `exports` map.
   The published root is a client entry (both formats open with `"use client"`): a
   Next.js App Router Server Component may import and render its components as
   client references. A client reference exposes only the imported export, not
   static properties, so a Server Component imports the flat Card parts
   (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`)
   instead of `Card.Header`; compound statics work inside client components or a
   small `"use client"` wrapper. Do not use root exports as server-side utilities;
   the `./tokens` subpath stays server-safe.
3. **Keep the visual language here.** Colors, typography, spacing, radius,
   borders, shadows, surfaces, states, variants, and motion belong to this
   package. Consumers compose with props; they must not restyle components or
   copy package CSS.

See [USAGE.md](./USAGE.md) for complete page and form compositions using only
required contracts, including control refs, invalid state, and Select wiring.

### Usage rules

- Prefer an existing component over a local replacement.
- Layout is allowed (`grid`, `flex`, `gap`, responsive rules, positioning,
  page-specific composition). Visual language changes are not.
- If a component must look different for the whole product, change it here in
  the design system, not in the consuming app.

### Restrictions

Strict usage disallows arbitrary colors, arbitrary radius values, arbitrary
shadows, duplicated primitives, large visual overrides, and local replacements
for components that already exist here.

The strict checker covers supported TS/TSX syntax. It does not prove component
identity or detect every visual override in semantic utilities or external CSS;
review those against the package styling rules as well.

### Extension rules

A new pattern belongs to this package only when it is a reusable visual pattern
shared across the product. Product-specific and feature components stay in the
consuming app and are composed from these primitives. Additions must be
additive, package-local, and must never rename, remove, or alter a required
export.

### Version synchronization

`package.json.version` is authoritative. After `changeset version` rewrites it,
run `pnpm ds:sync-versions` from the monorepo root to align the runtime
`DesignSystem.version` in `src/design-system.ts`, the generated
`design-system.json`, and the registry entry in `config/design-systems.json`.
`pnpm ds:sync-versions --check` reports drift without writing, and
`pnpm ds:check system-a` fails closed on any remaining mismatch.

For the repository lifecycle workflow, see `skills/use-design-system/SKILL.md`
(consume) and `skills/modify-design-system/SKILL.md` (evolve).
