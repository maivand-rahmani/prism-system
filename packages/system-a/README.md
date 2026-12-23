# @prism-system/ui-system-a

System A is the editorial quiet-premium option in the Maivand component family: warm
chalk paper, ink-led hierarchy, one deep verdigris signal, a Newsreader display serif over
Instrument Sans, mono data labels, precision hairlines, and short purposeful motion. It
implements the current contract (version 4) — twenty-nine required components plus the
thirty-one optional capabilities this package explicitly ships — and it publishes a
complete fifty-icon catalog.

## Design brief

- Summary: A precise, editorial design system for professional, data-dense business
  operating systems.
- Visual direction: Meridian — warm chalk paper and ink, a single verdigris accent for
  links, focus, and selection, ink primary actions, an editorial display serif over an
  interface sans, mono labels and tabular figures, 4/7/10 geometry, flat paper surfaces
  with reserved elevation, 1px hairlines and 2px rules, compact density, restrained
  motion, and complete light and dark themes.
- Interaction philosophy: minimal visual noise, predictable keyboard behavior,
  consistent opaque menus and overlays, efficient data-heavy workflows.
- Avoid: gradients, decorative shadows, oversized rounded cards, colored primary
  buttons, generic blue-purple accents, decorative animation, inconsistent radii, and
  component-specific one-off styling.

## Installation

```bash
pnpm add @prism-system/ui-system-a
```

The package is built for React 18+ and depends on `@prism-system/ui-core`.

### Typefaces

The visual identity uses three families: **Instrument Sans** (400–700 variable) for the
interface, **Newsreader** (300–600 variable) for display headings and metric figures, and
**IBM Plex Mono** (400/500) for labels, identifiers, and exact amounts. All three are
available under the SIL Open Font License 1.1. The package does
not bundle font binaries. Load the families in the application, self-hosted or through a
font service, before rendering. The declared fallbacks are a system sans for Instrument
Sans and a serif for Newsreader, so the system still renders if a family is missing.

### Client boundary

Every component is a client module. Page code contains only the
components that the page uses, also when a Server Component imports them, with Turbopack
and with webpack; the CommonJS bundle is one client module. In Next.js App Router a Server Component
may import and render the components — they arrive as named client references. A client reference exposes only the imported export, not
static properties attached to it: a Server Component renders Card parts through
the flat exports `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`,
and `CardFooter`, never `Card.Header`. The compound statics stay available
inside client components, including a small `"use client"` wrapper that composes
the parts (see [USAGE.md](./USAGE.md)). Keep server-side utilities out of the
root entry; the `@prism-system/ui-system-a/tokens` subpath is plain data and
stays server-safe.

## Quickstart

### Ordinary CSS

Import the stylesheet once, before any components render:

```tsx
import "@prism-system/ui-system-a/styles.css";
```

### Tailwind CSS v4

Tailwind v4 products add the standalone token bridge. Import order matters:
`tailwindcss` first, then the bridge, then the package styles.

```css
@import "tailwindcss";
@import "@prism-system/ui-system-a/tailwind.css";
@import "@prism-system/ui-system-a/styles.css";
```

The bridge does not import Tailwind itself; `prism-ds setup-tailwind --css <file>`
installs exactly this block in a consumer CSS file. Regular-CSS consumers need no
Tailwind.

### First screen

```tsx
import { Button, Card, FormField, Input } from "@prism-system/ui-system-a";
import "@prism-system/ui-system-a/styles.css";

export function Example() {
  return (
    <Card>
      <Card.Header>
        <Card.Title>Continue</Card.Title>
      </Card.Header>
      <Card.Content>
        <Button>Continue</Button>
        <FormField id="email">
          <FormField.Label>Email</FormField.Label>
          <FormField.Control asChild>
            <Input type="email" autoComplete="email" />
          </FormField.Control>
        </FormField>
      </Card.Content>
    </Card>
  );
}
```

This composition uses compound members (`Card.Header`, `FormField.Label`), which are
available inside client components. In a Next.js App Router Server Component, import
the flat Card exports (`CardHeader`, `CardTitle`, `CardContent`) from the package root
instead, or move the composition into a small `"use client"` wrapper. See
[Client boundary](#client-boundary).

See [USAGE.md](./USAGE.md) for a complete content page and interactive form,
including validation, focus refs, and Select trigger composition. The content-page and
interactive-form examples use only the twenty-nine required components; the later
data-presentation notes also demonstrate the optional `Table` and `SearchField` after
checking availability in the installed manifest.

## Foundations

Canonical values live only in this package's `tokens.source.json`; the generated
artifacts are the TypeScript token export (`@prism-system/ui-system-a/tokens`), the CSS
variables used by the components, and the Tailwind bridge. The derived semantic layer
adds centralized metrics and color roles on top. The same tokens feed the Foundations
section of the live catalog at **`/showcase/system-a`**.

- **themes** — light and dark semantic color trees: `text`, `surface`, `border`,
  `action`, `status`.
- **typography** — families, sizes, weights, line heights, letter spacing.
- **spacing** — scale plus semantic roles (`inline`, `inset`, `stack`, `section`).
- **containers** — tokenized content widths for `Container`.
- **breakpoints** — static build-time breakpoints; `sm = 40rem` is the canonical narrow
  composition switch.
- **layers** — z-index layers for overlays, modals, toasts, tooltips.
- **radius**, **shadow** — surface and elevation language.
- **motion** — durations and easing curves, including reduced-motion behavior.

On top of the generated values, `src/styles/semantics.css` derives the roles the
canonical token schema has no leaf for. Derived **color** roles reference canonical
tokens; **metrics** are centralized constants in the same layer and follow the density
modes:

- recessed field and footer surfaces, state surfaces (`state-hover`, `state-active`,
  `state-selected`), separators and editorial rules, disabled text, an interactive
  `accent`, overlay/backdrop surfaces, soft and outlined status surfaces, and a
  destructive action set;
- control, field, icon, table, menu, overlay, and surface metrics;
- density modes: set `data-prism-density="compact"` or `"spacious"` on the document
  root (or any wrapper) and every control, table, and surface follows; a coarse pointer
  floors every interactive target at 44px, and compact never undercuts that floor;
- typography roles: the `--maivand-a-typography-family-display` constant for Newsreader
  headings and metric figures, `maivand-a-numeric` for tabular figures in financial
  amounts and identifiers, `maivand-a-mono` for codes and hashes.

Because every derived color role references canonical tokens, changing a color token in
`tokens.source.json` and regenerating still updates every component that consumes it.
Control and surface metrics stay centralized in `semantics.css`, so they are adjusted in
one place and still respond to the density modes.

In a consumer, `prism-ds icons`, `prism-ds tokens [group]`, and
`prism-ds components [name]` list the shipped names and their CSS/Tailwind names from
the installed manifest without publishing values.

## Mobile

System A treats mobile as a capability layer on the same Meridian identity. On a coarse
pointer every interactive target is floored at 44px, text-entry controls compute to
16px, hover is gated to fine pointers and replaced by press feedback, and floating
surfaces respect the dynamic viewport and safe-area insets. At `40rem` and below, page
gutters widen, navigation becomes contained scroll rails, Card/Section footers wrap,
and Dialog becomes a phone bottom sheet. `data-prism-density="compact"` may tighten
horizontal rhythm and surface padding, but it cannot shrink a touch target.

Consuming apps own the document: export a viewport with `viewport-fit=cover`,
initialize the theme before paint, use `100dvh`/`100svh` shells, pad fixed chrome with
`env(safe-area-inset-*)`, and wrap tables in `.maivand-a-table-scroll`. See
[MOBILE.md](./MOBILE.md) for the full contract, component behavior, app composition,
deferrals, and the browser validation matrix.

## Components

The package root always exports the twenty-nine required components of the current
contract (version 4), in canonical order:

`Button`, `Input`, `Textarea`, `Card`, `Badge`, `Checkbox`, `RadioGroup`,
`Switch`, `Select`, `Tabs`, `Dialog`, `DropdownMenu`, `Tooltip`, `Separator`,
`Heading`, `Text`, `Link`, `Container`, `Stack`, `FormField`, `Center`,
`Cluster`, `Sidebar`, `AspectRatio`, `Combobox`, `DatePicker`, `NumberField`,
`Slider`, `FileUpload`.

The public API of these required components is stable: they are never renamed,
removed, or altered to make room for something else. Compound components expose
their documented static members (`Card.Header`, `Tabs.List`, `Dialog.Content`,
`DropdownMenu.Item`, `FormField.Control`, and so on) inside client components.
Card additionally publishes flat root exports for its parts (`CardHeader`,
`CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) so a Server
Component can render them; see [Client boundary](#client-boundary).

System A also implements these thirty-one optional capabilities, in canonical order:
`Grid`, `Section`, `Fieldset`, `Alert`, `Progress`, `Skeleton`, `Toast`,
`Accordion`, `Avatar`, `Breadcrumbs`, `Pagination`, `Table`, `Metric`,
`DescriptionList`, `Timeline`, `Meter`, `EmptyState`, `Popover`, `AlertDialog`,
`ToggleGroup`, `Toolbar`, `TagGroup`, `ListBox`, `TreeView`, `TimeField`,
`SearchField`, `CheckboxGroup`, `RangeSlider`, `DateRangePicker`, `Spinner`, and
`FileDropzone`. Optional
components are real capabilities, not stubs. Other optional names are not
implemented by this package and are therefore unavailable.

### Icons

System A ships all fifty canonical Prism icons from the reserved
`@prism-system/ui-system-a/icons` entrypoint using the stable `${Name}Icon` export
naming (`SearchIcon`, `ChevronDownIcon`, `CalendarIcon`, ...). Icons inherit
`currentColor`, default to `1em` so they follow their text or control, use one
1.5 stroke weight, and are decorative unless given a `label`. `LoadingIcon` is the only
glyph that animates, and reduced motion stops it. Icons are a separate catalog: they are
not components, variants, or capability categories, and the root entry does not
re-export them. See the live icon catalog at **`/showcase/system-a/icons`**.

Variants, sizes, compound members, and usage rules for every component are published
in the generated manifest at `@prism-system/ui-system-a/manifest` — that is the
single source of truth, not this list. See the states, variants, and examples in the
live catalog at **`/showcase/system-a`**, or read them offline with
`prism-ds components <name>`.

## Usage rules

- **Identity:** the visual source of truth is `@prism-system/ui-system-a` at the
  installed version.
- **Available UI:** the twenty-nine required components, the optional capabilities
  listed above, the icon catalog from `@prism-system/ui-system-a/icons`, their compound
  members, and the tokens from `@prism-system/ui-system-a/tokens`.
- **Compose with props.** Prefer existing components over local replacements, and use
  component props rather than class overrides.
- **Density and numerals.** Global density is a consumer choice
  (`data-prism-density`); tabular figures come from the documented
  `maivand-a-numeric` typography role rather than local font tweaks.
- **Layout stays in the product.** `grid`, `flex`, `gap`, positioning, and responsive
  rules are the product's job; the visual language stays here. On mobile the product
  also owns the viewport/safe-area setup, the page shell, table scroll wrappers, and
  navigation composition. Do not add app-level min-heights to override package touch
  sizing, and do not patch package CSS.
- **Mobile is explicit.** Coarse pointers take the 44px target floor automatically;
  use the package's `.maivand-a-table-scroll` wrapper and put a Dialog close inside the
  sticky header on a phone. See [MOBILE.md](./MOBILE.md).
- **Strict usage** disallows arbitrary colors, radius values, and shadows, duplicated
  primitives, large visual overrides, and local replacements for components that
  already exist here.
- **Extension:** reusable visual patterns belong in the design system; product and
  feature components stay in the product and are composed from these primitives.
- **Versioning:** `package.json.version` is authoritative; the manifest, the registry
  entry, and the runtime `DesignSystem.version` must match it.

## Development

```bash
pnpm build
pnpm typecheck
pnpm lint
```

Edit `tokens.source.json` as the source of truth, then regenerate the token
exports, CSS variables, and Tailwind bridge with
`pnpm ds:manifest system-a --write`. Generated token artifacts are not
hand-edited. Derived semantic roles, density modes, and typography helpers live in
`src/styles/semantics.css`; semantic color roles must reference canonical tokens,
while metric values are centralized constants in that layer and stay density-aware.
Shared behavior comes from `@prism-system/ui-core`; System A owns the quiet-premium
visual language.

## Manifest and version

Every installed System A package ships a generated `design-system.json` manifest,
available at `@prism-system/ui-system-a/manifest`. It is `schemaVersion: 5` and
records the current contract (`contractVersion: 4`), the exact package version, the
component catalog, variants, sizes, compound members, token names, and the strict
usage rules for this system. It also carries the required `entrypoints` map with
package.json-derived dependency/peer requirements for `.`, `./tokens`, and the
declared `./icons` catalog; System A declares no custom extensions, so the manifest
omits `extensions`. The manifest also carries the canonical
`capabilities.categories` inventory (`composition`, `forms`, `data-display`)
shared by every system: it maps component names to categories, not to availability.
A component is available only when its name is a key in `manifest.components`;
derive category availability by intersecting the two, and remember that categories
do not cover every component. Icon availability is only the `publicApi["./icons"]`
list, never the core vocabulary. The package-owned `design-system.source.json` is
`schemaVersion: 4` and must never declare a `capabilities` block. Regenerate the
manifest with `pnpm ds:manifest system-a --write` after changing the package-owned
`design-system.source.json`. Readers built for `schemaVersion: 4` must be upgraded
in lockstep: current `prism-ds` requires schema 5 and rejects schema 4, and an older
`prism-ds` cannot read a schema-5 manifest. Readers that predate the newly declared
optional component names also reject them, so upgrade `prism-ds` before installing
this version. After `changeset version` changes `package.json.version`,
run `pnpm ds:sync-versions` from the monorepo root to align the runtime version, the
generated manifest, and the registry entry; `pnpm ds:sync-versions --check` fails
without writing when they drift.
