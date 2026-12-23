# Harbor

`@prism-system/ui-harbor` is a portable React design system implementing the current
contract (version 4): twenty-nine required components, with optional components available only
when this package explicitly implements them. It is intentionally a small, readable
starting point for the Design Brief below rather than a finished product language.

## Design brief

- Summary: Harbor — A boat rental app for small marinas
- Visual direction: calm, precise, compact
- Avoid: heavy shadows, decorative gradients

## Installation

```bash
pnpm add @prism-system/ui-harbor
```

The package is built for React 18+ and depends on `@prism-system/ui-core` and
`lucide-react` (ISC; used only by the `./icons` entrypoint).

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
root entry; the `@prism-system/ui-harbor/tokens` subpath is plain data and stays
server-safe.

## Quickstart

### Ordinary CSS

Import the stylesheet once, before any components render:

```tsx
import "@prism-system/ui-harbor/styles.css";
```

### Tailwind CSS v4

Tailwind v4 products add the standalone token bridge. Import order matters:
`tailwindcss` first, then the bridge, then the package styles.

```css
@import "tailwindcss";
@import "@prism-system/ui-harbor/tailwind.css";
@import "@prism-system/ui-harbor/styles.css";
```

The bridge does not import Tailwind itself; `prism-ds setup-tailwind --css <file>`
installs exactly this block in a consumer CSS file. Regular-CSS consumers need no
Tailwind.

### First screen

```tsx
import { Button, Card, FormField, Input } from "@prism-system/ui-harbor";
import "@prism-system/ui-harbor/styles.css";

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
including validation, focus refs, and Select trigger composition. The examples
ship with this package and use only required components.

## Foundations

Values live only in this package's `tokens.source.json`; the generated artifacts are
the TypeScript token export (`@prism-system/ui-harbor/tokens`), the CSS variables used by the
components, and the Tailwind bridge. The same tokens feed the Foundations section of
the live catalog at **`/showcase/harbor`**.

The token source mandates these groups:

- **themes** — light and dark semantic color trees: `text`, `surface`, `border`,
  `action`, `status`.
- **typography** — families, sizes, weights, line heights, letter spacing.
- **spacing** — scale plus semantic roles.
- **containers** — tokenized content widths for `Container`.
- **breakpoints** — static build-time breakpoints.
- **layers** — z-index layers for overlays, modals, toasts, tooltips.
- **radius**, **shadow** — surface and elevation language.
- **motion** — durations and easing curves, including reduced-motion behavior.

In a consumer, `prism-ds tokens [group]` lists the semantic token names and their
CSS/Tailwind names from the shipped manifest without publishing values.

## Components

Every design system on the current contract provides the same twenty-nine required components:

- `Button`
- `Input`
- `Textarea`
- `Card`
- `Badge`
- `Checkbox`
- `RadioGroup`
- `Switch`
- `Select`
- `Tabs`
- `Dialog`
- `DropdownMenu`
- `Tooltip`
- `Separator`
- `Heading`
- `Text`
- `Link`
- `Container`
- `Stack`
- `FormField`
- `Center`
- `Cluster`
- `Sidebar`
- `AspectRatio`
- `Combobox`
- `DatePicker`
- `NumberField`
- `Slider`
- `FileUpload`

The public API of these required components is stable. Optional components are
omitted unless this package implements and declares them; the thirty-one optional
contracts are capabilities, not stubs. Components use only `@prism-system/ui-core`
for behavior and React; this package owns the visual tokens, CSS, and component
composition. Card publishes flat root exports for its parts (`CardHeader`,
`CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) so a Server
Component can render them; see [Client boundary](#client-boundary).

Variants, sizes, compound members, and usage rules for every component are published
by the generated `design-system.json` manifest (`@prism-system/ui-harbor/manifest`) — that
is the single source of truth. See the states, variants, and examples in the live
catalog at **`/showcase/harbor`**, or read them offline with
`prism-ds components <name>`.

## Icons

The package ships the complete fifty-icon Prism catalog from
`@prism-system/ui-harbor/icons`:

```tsx
import { SearchIcon } from "@prism-system/ui-harbor/icons";

<SearchIcon aria-hidden="true" />;
```

Icons inherit `currentColor`, default to `1em` and a `1.75` stroke, and are decorative
unless you pass `label` (or `aria-label`/`aria-labelledby`). Icon-only controls name the
control, not the icon. `LoadingIcon` is static by default; add
`className="maivand-harbor-icon-spin"` only when pending motion is appropriate, and
reduced motion removes it. See [ICONS.md](./ICONS.md) for the full canonical-name/Lucide
map, accessibility rules, replacement workflow, and license. Browse the live catalog at
**`/showcase/harbor/icons`**, or run `prism-ds icons [name] --cwd <root>`.

## Usage rules

- **Compose with props.** Prefer existing components over local replacements, and use
  component props rather than class overrides.
- **Layout stays in the product.** `grid`, `flex`, `gap`, positioning, and responsive
  rules are the product's job; the visual language stays here.
- **Strict usage** disallows arbitrary colors, radius values, and shadows, duplicated
  primitives, large visual overrides, and local replacements for components that
  already exist here.
- **Extension:** reusable visual patterns belong in this package; product and feature
  components stay in the product and are composed from these primitives.
- **Versioning:** `package.json.version` is authoritative; the manifest, the registry
  entry, and the runtime `DesignSystem.version` must match it.

## Development

```bash
pnpm build
pnpm typecheck
pnpm lint
```

Edit `tokens.source.json` as the source of truth, then regenerate token exports,
CSS variables, and the Tailwind bridge with `pnpm ds:manifest harbor --write`.
Generated token artifacts are not hand-edited. Refine `src/styles` and each
component folder together. Keep the
system class on every visual component so the package can be safely consumed
alongside another design system.

## Manifest and version

Every installed package ships a generated `design-system.json` manifest,
available at `@prism-system/ui-harbor/manifest`. It is `schemaVersion: 5` and records the
current contract (`contractVersion: 4`), the exact package version, the component
catalog, variants, sizes, compound members, the required `entrypoints` map with
package.json-derived dependency/peer requirements, optional verified `extensions`, and
the strict usage rules for this system. The icon catalog is published through the
reserved `./icons` entrypoint: availability is exactly `publicApi["./icons"]` (canonical
`${Name}Icon` exports), never a separate availability list or the shared core vocabulary.
A system without that entrypoint ships no icons.
The manifest also carries the canonical `capabilities.categories` inventory
(`composition`, `forms`, `data-display`) shared by every system: it maps component names
to categories, not to availability. A system supports a component only when its name is
a key in `manifest.components`; derive category availability by intersecting the
category names with those keys, and remember that categories do not cover every
component. The package-owned `design-system.source.json` stays `schemaVersion: 4` and
must never declare a `capabilities` block. Regenerate the manifest with
`pnpm ds:manifest harbor --write` after changing the package-owned
`design-system.source.json`. Readers built for `schemaVersion: 4` must be upgraded in
lockstep: current `prism-ds` requires schema 5 and rejects schema 4, and an older
`prism-ds` cannot read a schema-5 manifest. After `changeset version` changes
`package.json.version`, run `pnpm ds:sync-versions` from the monorepo root to align
the runtime version, the generated manifest, and the registry entry;
`pnpm ds:sync-versions --check` fails without writing when they drift.

## Consumer contract

- **Identity:** the visual source of truth is `@prism-system/ui-harbor` at the installed
  version.
- **Available UI:** the twenty-nine required components above, any optional components
  this package declares in its manifest, their compound members, and the tokens from
  `@prism-system/ui-harbor/tokens`.
- **Usage rules:** prefer existing components, use props rather than class
  overrides, and keep layout in the product while the visual language stays here.
- **Restrictions:** no arbitrary colors, radius, or shadows; no duplicated
  primitives; no local replacements for components that already exist here.
- **Extension:** reusable visual patterns belong in the design system; product
  and feature components stay in the product and are composed from these
  primitives.
