# Harbor package rules

`@prism-system/ui-harbor` is an independent design system implementing the current contract
(version 4). Keep its visual language inside `tokens.source.json`, `src/styles`, and
`src/components`; consuming apps should compose the components rather than replace their
appearance.

## Visual direction

- Summary: Harbor — A boat rental app for small marinas
- Direction: calm, precise, compact
- Avoid: heavy shadows, decorative gradients

## Available components

The package must always export the twenty-nine required components of the current
contract (version 4), in canonical order:

`Button`, `Input`, `Textarea`, `Card`, `Badge`, `Checkbox`, `RadioGroup`,
`Switch`, `Select`, `Tabs`, `Dialog`, `DropdownMenu`, `Tooltip`, `Separator`,
`Heading`, `Text`, `Link`, `Container`, `Stack`, `FormField`, `Center`, `Cluster`,
`Sidebar`, `AspectRatio`, `Combobox`, `DatePicker`, `NumberField`, `Slider`,
`FileUpload`.

The public API of these required exports is stable: never rename, remove, or alter one
to make room for something else. Do not maintain a second component catalog here or in
`README.md`: variants, sizes, and compound members are published by the generated
`design-system.json` manifest (`@prism-system/ui-harbor/manifest`), and the live catalog is the
Showcase route `/showcase/harbor`.

## Optional additions

The thirty-one optional contracts are capabilities, not stubs: only implement and
declare an optional component when it has real behavior, local CSS, and a public
export. An omitted optional name means it is unavailable. Do not hardcode an optional
set in the documentation; declare implemented components in the descriptor and
regenerate the manifest, and the Showcase catalog follows the declaration. The source
descriptor stays `schemaVersion: 4` and never declares `capabilities`: the generated
`schemaVersion: 5` manifest carries the canonical `capabilities.categories` inventory,
while availability remains the presence of a key in `manifest.components`. Do not
implement optional components in the starter until there is a concrete need.

## Icons

The generated package ships all fifty canonical Prism icons from the reserved
`./icons` entrypoint. The public names are stable semantic names; the initial
implementation wraps Lucide (`lucide-react`, ISC) through `src/icons/icon-base.tsx`, but
the API is Prism's `IconProps`, not Lucide's. Color inherits `currentColor`, size defaults
to `1em`, the default stroke is `1.75`, and decorative icons are hidden from assistive
technology by default. `LoadingIcon` is static unless a consumer opts into the documented
spin class; reduced motion removes it. Each icon lives in its own `src/icons/<Name>.tsx`
module so a single glyph can be replaced without changing the public export. The source
descriptor's `icons.names` and the real `./icons` exports must match exactly; the generated
manifest publishes availability only through `publicApi["./icons"]`. See
[ICONS.md](./ICONS.md).

## Extension points

Improve the system here, and only here:

- `tokens.source.json` — colors, typography, spacing, containers, breakpoints,
  layers, radius, shadows, and motion. Regenerate derived token artifacts with
  `pnpm ds:manifest harbor --write`; never hand-edit generated files.
- `src/styles` — surface, state, and composition rules.
- `src/components` — component appearance, variants, states, and optional
  additive components.

New reusable visual patterns belong in this package. Product-specific
compositions belong to the consuming app.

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

`@prism-system/ui-harbor` is the visual source of truth for products that adopt it. An
external coding agent consuming this package must:

1. **Identify the system and version.** The installed package is
   `@prism-system/ui-harbor`. `package.json.version` is authoritative, and the generated
   `design-system.json` manifest (also exported as `@prism-system/ui-harbor/manifest`) is
   `schemaVersion: 5` and records the current contract (`contractVersion: 4`), the same
   exact version, the component catalog, variants, sizes, compound members, the required
   `entrypoints` map with package.json-derived dependency/peer requirements, optional
   verified `extensions`, and the strict usage rules below. Its
   `capabilities.categories` inventory (composition,
   forms, data-display) is canonical category membership, not availability: support is
   only the presence of a component key in `manifest.components`, and category
   availability is derived by intersecting the two. Custom extensions are available only
   when they are declared in `manifest.extensions`; read their entrypoint import path,
   docs/example, effects, and the entrypoint requirements before using one. Read the
   manifest and this file before writing UI.
2. **Use the public API.** Import the twenty-nine required components from the package
   root, design tokens from `@prism-system/ui-harbor/tokens`, and icons from
   `@prism-system/ui-harbor/icons`. Import ordinary CSS from
   `@prism-system/ui-harbor/styles.css`; Tailwind v4 products additionally load
   `@prism-system/ui-harbor/tailwind.css` after `tailwindcss` and before `styles.css`. Never
   import package internals or paths that are not part of the `exports` map. Every
   component is a client module: a Next.js
   App Router Server Component may import and render its components as client
   references. A client reference exposes only the imported export, not static
   properties, so a Server Component imports the flat Card parts (`CardHeader`,
   `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) instead of
   `Card.Header`; compound statics work inside client components or a small
   `"use client"` wrapper. Do not use root exports as server-side utilities; the
   `./tokens` subpath stays server-safe.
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
`pnpm ds:check harbor` fails closed on any remaining mismatch.

For the repository lifecycle workflow, see `skills/use-design-system/SKILL.md`
(consume) and `skills/modify-design-system/SKILL.md` (evolve).

Design brief: Harbor — A boat rental app for small marinas
