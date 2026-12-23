# AGENTS.md

Instructions for coding agents working inside this repository.

## What this repository is

A central monorepo that builds **portable design systems** for Maivand products.

Core idea:

> The visual language of a product is built separately from the product, validated
> in controlled isolation, and then consumed by real products as a package.

This repository is **not** an application and does not contain product business logic.

## Repository layout

```text
design-systems/
├── apps/
│   ├── showcase/          # component laboratory (/showcase/<id>), recipes, and Studio (/studio)
│   ├── reference-app/     # fixed composition test bed
│   └── native-gallery/    # Expo gallery of the native components (README has phone steps)
├── packages/
│   ├── contract/          # @prism-system/contract — platform-neutral vocabulary, tokens, catalog
│   ├── core/              # @prism-system/ui-core  — unstyled web foundation
│   ├── native-core/       # @prism-system/native-core — unstyled React Native foundation
│   ├── system-a/          # @prism-system/ui-system-a — test design system
│   ├── system-b/          # @prism-system/ui-system-b — test design system
│   ├── system-plr/        # @prism-system/ui-system-plr — Plan Like Rahmani, web
│   ├── system-plr-native/ # @prism-system/ui-system-plr-native — the same system, React Native
│   ├── recipes/           # @prism-system/recipes — tested screens to copy, with a generated index
│   ├── tools/             # @prism-system/tools — published consumer tooling (prism-ds)
│   └── mcp/               # @prism-system/mcp — MCP server for coding agents, on top of tools
├── examples/habit-kit/    # a project-owned component kit, web and React Native (private)
├── quality/               # browser, visual, and packed-artifact checks (private)
├── templates/                 # web and React Native package templates of `pnpm ds:create`
├── fixtures/consumer-product/ # static example of a product repository
├── skills/                # agent-agnostic lifecycle instructions
├── scripts/               # deterministic maintainer commands (ds:*)
├── ops/                   # self-hosting: ops/prism, server image, compose (ops/README.md)
├── config/                # registered design systems
├── schemas/               # manifest, config, and token schemas
└── docs/
    ├── guide.md           # human guide
    ├── new-product.md     # from an idea to a site and an app on a new system
    ├── roadmap.md         # single roadmap: audit, decisions, status, open work
    ├── v4/                # current specification, recipes, and quality criteria
    └── archive/           # historical development-stage material
```

## proccess control rules

- Запускай серверы и другие длительные процессы только для конкретной работы, отслеживая их PID и порты. Сразу после проверки останавливай собственные процессы вместе с их дочерними процессами; не затрагивай чужие. По возможности ограничивай потребление ресурсов и не держи лишние серверы одновременно.

## Package boundaries

- `@prism-system/contract` is the **platform-neutral** half: component and icon
  vocabulary, native expectations, shared semantic props, the token engine, the native
  manifest and recipe shapes, and the joined catalog. It imports no DOM, CSS, Radix, React
  Native, or Node built-in, and it contains no component and no token value. Every other
  package and script derives these lists from it; never copy one.
- A component that only some products need never enters the contract. Its owner declares it
  in `prism.components.json`, on `--prism-*` variables and `usePrismTheme()`, and
  `pnpm ds:component check` verifies it. See `docs/v4/README.md`.
- `@prism-system/native-core` is the **unstyled** React Native foundation: native
  contracts, `PrismProvider`, font and text-style resolution, platform preferences.
- `@prism-system/ui-core` is the **unstyled** web foundation. It owns DOM contracts,
  utilities, accessibility helpers, and hooks, and re-exports the vocabulary.
  It must never contain colors, tokens, typography, spacing, radius, shadows,
  motion values, or component appearance.
- Each `@prism-system/ui-system-*` package owns the **entire visual language**: tokens,
  styling, variants, states, and the concrete implementations of the shared
  component contract. It consumes `@prism-system/ui-core` and nothing from other systems.
- A `@prism-system/ui-system-*-native` package implements the same system in React Native.
  It owns no token source: `pnpm ds:manifest <web-id> --write` converts the web package's
  `tokens.source.json`. It consumes `native-core` and `contract` only, never a web package.
  `packages/system-plr-native` is the reference: `templates/design-system-native` copies its
  behavior, so run `node scripts/sync-native-template.mjs --write` after changing it.
- `@prism-system/recipes` holds **screens to copy**, not components: source that imports the
  design system as `prism:system`, live examples, and an index derived from the imports. It
  depends on `contract` only. Read `packages/recipes/AGENTS.md` before changing a recipe.
- `@prism-system/tools` is the **published tooling** (the `prism-ds` executable), not a
  UI package. It is independent of `@prism-system/ui-core` and every design system and
  imports no repository source at runtime. Its `search`/`info` commands are explicit
  network read-only; `install`/`use`/`upgrade`/`switch`/`remove` are the only commands
  that mutate consumer dependencies (via a fixed npm/pnpm command; `switch` retains the
  previous dependency and applies only reviewed literal substitutions); `connect`/`config`
  write only the consumer configuration (`package.json#designSystem` or
  `.design-system/config.json`) and the root `AGENTS.md` managed section;
  `setup-tailwind` edits only the explicitly
  named consumer CSS file; `components`/`tokens`/`check`/`check-usage`/`doctor`, default
  `recover`, and `skills list` are offline and read-only; `skills add/update/remove` may
  bootstrap the pinned `npx skills@1.7.0`; `self-update` updates only the CLI itself. It
  has no postinstall, copies no source, and never publishes.
- `@prism-system/mcp` is the **MCP server** over the operations of `@prism-system/tools`. It
  holds no design-system logic or list of its own, reads by default, and changes a project
  only with `--allow` plus a confirmation the client shows to a person. Read
  `packages/mcp/AGENTS.md` before changing it.
- `apps/*` only compose. They own layout, placement, and reference scenarios.
  They must not restyle, copy, or override package internals.

## Dependency direction

```text
web:     apps/*  ──►  ui-system-*         ──►  ui-core      ──►  contract
native:  apps/*  ──►  ui-system-*-native  ──►  native-core  ──►  contract
```

Rules:

- Web and native packages never import each other, directly or through a dependency.
  `scripts/platform-boundaries.test.mjs` enforces it.
- `contract` imports nothing from the workspace; `core` and `native-core` never import from
  a design system or an app.
- A design system never imports from another design system.
- Apps never import from `core` internals or duplicate UI components from packages.
- Cross-package imports use the published `@prism-system/*` package names, never
  relative paths that cross a package boundary.

## The shared component contract

There is exactly **one current contract**, identified at runtime by the numeric
`contractVersion: 4`. The names live in `@prism-system/contract`, the web types in
`@prism-system/ui-core`, and the native types in `@prism-system/native-core`. The
required and optional split below is the web requirement; the native base set and every
deliberate platform difference are in `packages/contract/src/platforms.js`, and a native
package declares only components that really work:

- **Required.** Exactly 29 components every design system must export with a
  compatible API:

```text
Button, Input, Textarea, Card, Badge, Checkbox, RadioGroup, Switch, Select,
Tabs, Dialog, DropdownMenu, Tooltip, Separator, Heading, Text, Link, Container,
Stack, FormField, Center, Cluster, Sidebar, AspectRatio, Combobox, DatePicker,
NumberField, Slider, FileUpload
```

- **Optional.** Thirty-one additional contracts. A system implements only the ones it
  really ships and declares them in its descriptor and generated manifest; an omitted
  name means unavailable, and empty stubs are not allowed:

```text
Grid, Section, Fieldset, Alert, Progress, Skeleton, Toast, Accordion,
Avatar, Breadcrumbs, Pagination, Table, Metric, DescriptionList, Timeline,
Meter, EmptyState, Popover, AlertDialog, ToggleGroup, Toolbar, TagGroup, ListBox,
TreeView, TimeField, SearchField, CheckboxGroup, RangeSlider, DateRangePicker,
Spinner, FileDropzone
```

The web contract types live in `@prism-system/ui-core` as one API:
`DesignSystemComponents`, `REQUIRED_COMPONENTS`, `OPTIONAL_COMPONENTS`,
`defineDesignSystem`, `DesignSystem` (with numeric `contractVersion: 4`), and the single
`createDesignSystemRegistry`. Do not add parallel versioned aliases, string contract
markers, or a second registry.

A design system's visual result may differ completely, and systems may differ in which
optional capabilities they declare, but the required public API must remain
interchangeable so Showcase and Reference App can switch systems without rewriting the
interface. Development-stage history is archived under `docs/archive/` and is not a
target for new work.

## The shipped manifest

Every design system publishes a generated, read-only `design-system.json` manifest at
`./manifest`. It is `schemaVersion: 5` with the same numeric `contractVersion: 4`; the
package-owned `design-system.source.json` descriptor is `schemaVersion: 4` and is a
repository-only input. The manifest also carries a top-level `capabilities.categories`
inventory (`composition`, `forms`, `data-display`): canonical category membership shared
by every system, not a second availability list. Per-system support remains only the
presence of a key in `manifest.components`; derive availability inside a category by
intersecting the category names with those keys. Categories are scoped, not exhaustive:
many components belong to no category. Never add, edit, or repeat `capabilities` in
`design-system.source.json`; regenerate the manifest with `pnpm ds:manifest <id> --write`.

The manifest also carries a required `entrypoints` map (always `.` and `./tokens` plus
every declared additional code entry) whose dependency/peer requirements are resolved
from `package.json`, optional per-component `effects`, and optional nonempty `extensions`
for verified custom exports (never canonical component names). A custom extension is
available only when declared in `manifest.extensions`; it stays outside the shared
contract and does not create a second runtime registry. Consumers import a custom
extension from its declared entrypoint, and `prism-ds` validates requirements only for a
selected entry, never for an unused extension.

There is exactly one current shipped manifest shape per platform. A native package ships
`design-system.json` with `platform: "native"` and its own `schemaVersion: 1`, validated
by `@prism-system/contract/catalog`; each component lists the environments that really
verified it. The web shape is unchanged and has no `platform` field. For web packages,
current tooling requires
`schemaVersion: 5` and rejects schema-4 and older manifests; manifest readers built for
schema 4 must be upgraded in lockstep, and an older published `prism-ds` cannot read a
schema-5 manifest. Older schema-5 readers also reject optional component names they do
not recognize. Before installing or upgrading a system that declares the newly added
optional components, upgrade `prism-ds` to a reader that knows those names.

## The shared icon catalog

Icons are a separate optional catalog, not components and not capability categories.
`@prism-system/contract` owns the neutral vocabulary and `@prism-system/ui-core`
re-exports it with the web prop shape: the exact fifty canonical `ICON_NAMES`, `ICON_CATEGORIES`, `IconName`, `IconProps`, `IconComponent`, and
the stable `${Name}Icon` export convention. Core contains no SVG path data, no Lucide
dependency, no color, stroke, default visual size, or motion.

A design system that ships icons declares a nonempty canonical subset in its
`design-system.source.json` `icons` section and publishes one real component per name
from the reserved `./icons` entrypoint. The generated manifest does **not** gain a new
top-level field: availability is exactly the verified `publicApi["./icons"]` list of
canonical `${Name}Icon` exports, and the entrypoint's `requirements` describe its real
dependencies. Adding the icon entrypoint alone remains compatible with older schema-5
readers, which do not expose the icon catalog command. Separately, a manifest declaring
new optional component names requires a reader that recognizes those names. A system
without an `./icons` entrypoint ships no icons, and tools must never treat the core
vocabulary as availability.

- A new package from `templates/design-system` ships all fifty icons by default.
- System PLR ships all fifty and is the first complete example.
- System A and System PLR ship all fifty icons; System B declares no icons, and that
  absence is valid.
- Replacing Lucide with a custom drawing keeps the public name, props, and
  `${Name}Icon` export unchanged.

## Styling ownership

The design system is responsible for:

```text
colors, typography, spacing, radius, borders, shadows, surfaces,
component appearance, component variants, interaction states, motion
```

The app is responsible only for:

```text
layout, composition, placement of components, reference scenarios
```

Correct:

```tsx
<Button variant="primary">Create</Button>
```

Wrong:

```tsx
<Button className="rounded-full bg-purple-500 shadow-xl">Create</Button>
```

## Rules for creating components

Depth, dimensional styling, and animation on an existing contract remain that
component's implementation in its existing folder and public API. Use the system's
existing token source; optional package-local motion helpers do not create a new
contract or catalog. For effects or independent custom-component requests, follow
the shared [lifecycle guidance](skills/references/visual-effects-and-custom-components.md),
which covers declared effects, custom extensions, and their entrypoint requirements.

1. Prefer an existing `@prism-system/ui-core` contract before inventing a new shape.
2. Prefer an existing shadcn/radix primitive before writing a new one.
3. Keep component logic and styling inside the design-system package.
4. Use CVA (`cva` re-exported from core) for variant-to-class mapping when it helps.
5. Follow the accessibility requirements documented in the contract types.
6. A new reusable visual pattern belongs to the design system; product-specific
   compositions belong to the app.

## Current implementation status

- The current contract (version 4) is defined in `@prism-system/ui-core` and implemented
  by `@prism-system/ui-system-a` and `@prism-system/ui-system-b`. Each system declares
  its real optional capabilities in its generated `design-system.json` manifest.
- `@prism-system/ui-system-a` and `@prism-system/ui-system-plr` implement the full
  required and optional contract; System A ships all fifty icons from its own `./icons`
  entry, System PLR ships all fifty from `./icons`, and System B ships none. The shared
  icon vocabulary, types, and export convention live in core; glyphs, colors, stroke,
  sizing, and motion live in each system.
- System B additionally ships declared custom extensions (`KeyboardScene`,
  `InteractiveWorkflowMap`) in separate public entrypoints with optional peers; System A
  declares none. `prism-ds` reads declared extensions and entrypoint requirements from the
  installed manifest catalog.
- Factory and lifecycle tooling is in place: `templates/`, the deterministic
  `pnpm ds:create`, `pnpm ds:register`, `pnpm ds:check`, `pnpm ds:manifest`,
  `pnpm ds:sync-versions`, and `pnpm ds:release` commands, and the
  `config/design-systems.json` registry. Showcase and Reference App integrate registered
  systems from that registry. A generated package ships the full fifty-icon catalog by
  default, with its own `./icons` entrypoint and Lucide dependency.
- `@prism-system/tools` ships the consumer `prism-ds` CLI with twenty root commands:
  explicit network reads (`search`, `info`), dependency-mutating commands (`install`,
  `use`, `upgrade`, `switch`, `remove`), configuration (`connect`, `config`), catalog reads
  (`components`, `icons`, `tokens`, `recipes`), project-owned components
  (`components create/check`), Tailwind v4 setup (`setup-tailwind`), offline checks
  (`check`, `check-usage`, `doctor`), skill management (`skills list/add/update/remove`),
  CLI self-update (`self-update`), and project recovery (`recover`). `switch` reviews
  actual usage against the target manifest, blocks on missing support, exposes dynamic
  usage as unverified, applies only reviewed literal module/CSS substitutions, and
  retains the previous dependency; `remove` is a separate explicit operation that refuses
  while active references remain. `skills list` is offline; `skills add/update/remove`
  may bootstrap the pinned `npx skills@1.7.0` (Node >= 22.20 for that command only) and
  install instructions, never dependencies or executions. `search` without a query lists
  the complete supported scope through npm's public replication key index and falls back
  to ranked registry search when that index is unavailable; a one-token package name or
  system id resolves directly, and other queries use ranked search.
  `self-update` is separate from design-system `upgrade`; `recover` defaults to offline
  advice and mutates only with an explicitly selected `--action --yes`.
- Acceptance checks: `pnpm ds:check <id>` for a package, `pnpm ds:check-tools` for the
  packed tooling and manifests, `pnpm ds:check-docs` for the active documentation, and
  `pnpm ds:check-all` for the full gate over packed artifacts. All of them are read-only
  or confined to temporary output; none publishes a package.
- Public package releases use the GitHub Changesets pipeline: commit a pending
  `.changeset/*.md` file to `main` and let `.github/workflows/release.yml` create,
  verify, and merge the version PR, then dispatch `.github/workflows/publish.yml`.
  Do not run `pnpm version-packages` locally before pushing; it consumes the changeset,
  so the Release workflow sees no pending release and does not publish. A direct version
  bump with no pending changeset does not publish, even if the Release run succeeds.
  `pnpm ds:release <id> --approved` only prepares a design-system release; it never
  versions or publishes it.
- Development-stage history lives in `docs/archive/`; it is historical, not current
  guidance.
- Do not scaffold retired contracts or harnesses unless explicitly asked.

## Commands

```bash
pnpm install        # install the workspace
pnpm dev            # run dev targets through Turborepo
pnpm build          # build all packages
pnpm lint           # lint all packages
pnpm typecheck      # typecheck all packages
pnpm test           # Node regression suites (run after build)
pnpm format         # format with Prettier
pnpm changeset      # record a release change
```

Design-system factory and lifecycle commands (maintainer tooling in this repository):

```bash
pnpm ds:create <id>                 # generate a new design-system package for the web
pnpm ds:create <id> --platforms web,native # the same for the web and React Native
pnpm ds:create <id> --platforms native # add React Native to a web-only system
pnpm ds:create <id> --tokens <file> # start from a token source exported by Studio
pnpm ds:register <id>               # register/sync a package in the registry
pnpm ds:check <id>                  # validate a package
pnpm ds:manifest <id> [--write]     # check/regenerate manifests and tokens, web and native
pnpm ds:platforms [--write]         # native support table per contract, from the manifests
pnpm ds:sync-versions [id] [--check] # align runtime/manifest/registry versions
pnpm ds:release <id> --approved     # prepare a release (never versions/publishes)
pnpm ds:check-tools                 # packed tooling and manifest check
pnpm ds:check-docs                  # active documentation and local-link check
pnpm ds:check-all                   # full acceptance gate (packed artifacts)
pnpm quality:artifacts              # packed boundaries, CSS containment, size
pnpm quality:components             # Chromium behavior, a11y, layout, touch
pnpm quality:visual                 # visual regression against baselines
pnpm quality:apps                   # built Showcase and Reference App
pnpm quality:engines                # Firefox, WebKit, emulated iPhone
pnpm quality:recipes                # every recipe live: states, widths, themes, RTL, a11y
pnpm quality:apps-engines           # Showcase, Studio, Reference App: Firefox, WebKit
pnpm quality:recipes-engines        # recipes: Firefox, WebKit
pnpm quality:native                 # native components rendered and pressed under Jest
pnpm quality:mcp                    # packed MCP server and CLI in a clean project
pnpm quality:next                   # packed packages in a clean Next.js app
pnpm quality:expo                   # packed native packages in a clean Expo app
pnpm quality:new-system             # a new system from the templates, in a copy (Chromium)
pnpm ds:connect --cwd <consumer-root>     # configure a consumer repository (wrapper)
pnpm ds:check-usage --cwd <consumer-root> # strict usage validation (wrapper)
```

Published consumer tooling (installed from npm in a product repository, not needed to
consume a released design system from here):

```bash
npx prism-ds search [query...] [--registry <url>] [--size <1..250>] [--json]
npx prism-ds info <package-or-id> [version] [--registry <url>] [--json]
npx prism-ds install <package-or-id> [version] --cwd <consumer-root> [--with-entry <value>] [--peer <name@version>] [--dry-run]
npx prism-ds use <package-or-id> [version] --cwd <consumer-root> [--tailwind --css <file>] [--check-usage] [--with-entry <value>] [--peer <name@version>] [--dry-run]
npx prism-ds upgrade <package-or-id> <exact-version> --cwd <consumer-root> [--with-entry <value>] [--peer <name@version>] [--dry-run]
npx prism-ds switch <target> [version] --cwd <consumer-root> [--css <file>] [--with-entry <value>] [--peer <name@version>] [--dry-run|--yes]
npx prism-ds remove [package] --cwd <consumer-root> [--css <file>] [--dry-run|--yes]
npx prism-ds components [name] --cwd <consumer-root> [--search <text>] [--available] [--platform web|native]
npx prism-ds components create <Name> --cwd <consumer-root> --summary "<sentence>" [--platforms web,native] [--dry-run] [--diff]
npx prism-ds components check --cwd <consumer-root>
npx prism-ds icons [name] --cwd <consumer-root> [--search <text>] [--available] [--platform web|native]
npx prism-ds tokens [group] --cwd <consumer-root> [--search <text>] [--platform web|native]
npx prism-ds recipes [id] --cwd <consumer-root> [--search <text>] [--available] [--platform web|native]
npx prism-ds check --cwd <consumer-root> [--css <file>] [--entry <path-or-extension>]
npx prism-ds setup-tailwind --cwd <consumer-root> --css <file> [--dry-run|--check]
npx prism-ds connect [package] --cwd <consumer-root> [--strict|--no-strict] [--check] [--dry-run]
npx prism-ds config [package-json|design-system] --cwd <consumer-root> [--check] [--dry-run] [--json]
npx prism-ds check-usage --cwd <consumer-root> [--ignore <glob>]
npx prism-ds doctor [package] --cwd <consumer-root> [--entry <path-or-extension>]
npx prism-ds skills list --cwd <consumer-root> [--global]
npx prism-ds skills add|update|remove <id> --cwd <consumer-root> --agent <id> [--global] [--dry-run|--yes]
npx prism-ds self-update [--check] [--cwd <consumer-root>] [--global] [--manager npm|pnpm] [--registry <url>] [--dry-run|--yes] [--json]
npx prism-ds recover [package] --cwd <consumer-root> [--css <file>] [--entry <path-or-extension>]
npx prism-ds recover [package] --cwd <consumer-root> --action <id> [--css <file>] [--dry-run|--yes]
```

Every command accepts `--json` (one object with an `outcome`: code, exit code, next steps);
changes accept `--dry-run`, and file changes `--diff`. Exit codes: `0` ok, `1` failed, `2` usage,
`3` confirmation required, `4` registry unavailable, `5` partial.

`search`/`info` are explicit network, read-only; `install`/`use`/`upgrade`/`switch`/`remove`
are the only commands that mutate consumer dependencies (`switch` retains the previous
dependency, `remove` is a separate explicit operation, and both apply only reviewed
literal substitutions/attributable cleanup — never product UI rewrites or source
deletion); `connect`/`config` write only the consumer configuration
(`package.json#designSystem` or `.design-system/config.json`) and the root `AGENTS.md`
managed section; `setup-tailwind`
edits only its explicitly named CSS file; `components`/`tokens`/`check`/`check-usage`/
`doctor` and default `recover` are offline and read-only. Declared network exceptions:
the bare-TUI startup may run one bounded (2500 ms), nonblocking, read-only update check
(`PRISM_DS_UPDATE_CHECK=0` disables it), `self-update` checks or explicitly installs the
CLI itself (never a design system), and `skills add/update/remove` may bootstrap the
pinned `npx skills@1.7.0` (network/npm cache) to install instructions only; `skills list`
stays offline. None of these reads a local design-systems checkout or imports repository
code at runtime; skills use only explicitly declared remote instruction sources.
`pnpm ds:connect` and `pnpm ds:check-usage` are compatibility wrappers around the same
implementation that ships as `@prism-system/tools`; `ds:create`, `ds:register`,
`ds:check`, `ds:manifest`, `ds:sync-versions`, `ds:release`, `ds:check-tools`,
`ds:check-docs`, and `ds:check-all` remain maintainer-only and are not published.

Lifecycle skills: `skills/create-design-system/SKILL.md` (create),
`skills/modify-design-system/SKILL.md` (evolve), `skills/use-design-system/SKILL.md`
(consume), and `skills/switch-design-system/SKILL.md` (switch systems). Each skill folder
is standalone: the copies under `skills/<skill>/references/` are generated from the
canonical `skills/references/*.md` files. Edit the canonical reference and run
`node scripts/sync-skill-references.mjs --write`; `--check` reports drift and is enforced
by the skills regression (`scripts/check-skills.test.mjs`).

Quality criteria and coverage limits: `docs/v4/quality.md`. CI, release, and publish
verification jobs share `.github/workflows/verify.yml`, which never starts a browser;
browser checks live in `.github/workflows/quality.yml`; the full acceptance gate is the
packed-artifact check run by `ds:check-all`.
