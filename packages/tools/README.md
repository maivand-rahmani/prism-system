# @prism-system/tools

Published tooling for `@prism-system` design systems. It finds and inspects published
styles in the npm registry, explicitly installs or upgrades one in a product, configures
the consumer contract, reads the installed component, icon, and token catalogs, validates strict
usage, sets up the Tailwind v4 bridge, and diagnoses the result.

- **Executable:** `prism-ds` with twenty root commands (`search`, `info`, `install`,
  `use`, `upgrade`, `switch`, `remove`, `connect`, `config`, `components`, `icons`, `tokens`,
  `recipes`, `check`, `check-usage`, `setup-tailwind`, `doctor`, `skills`, `self-update`, `recover`,
  `--help`). `skills` has `list`/`add`/`update`/`remove` subcommands and `components` has
  `create`/`check`; they are not separate root command names.
- **Interactive by default:** bare `prism-ds` (no arguments) run from the product root
  renders an inline interactive TUI in the current terminal, in place, and never spawns
  a child terminal or window. Argument commands and `--help` remain plain CLI
  invocations. Startup may perform one bounded (2500 ms), nonblocking, read-only update
  check; `PRISM_DS_UPDATE_CHECK=0` disables it. Navigation and confirmation are described
  under [Interactive TUI](#interactive-tui).
- **Not a UI package:** it depends on no design system and on no `@prism-system/ui-*`
  package. Its runtime dependencies are `@prism-system/contract` (the shared names, catalog,
  and component-kit rules; data and pure functions only), TypeScript, and the Runeframe/Ink
  TUI runtime.
- **Web and React Native:** a web package ships `schemaVersion: 5` and a native one, always
  named `@prism-system/ui-<id>-native`, ships `platform: "native"` with its own
  `schemaVersion: 1`. Both use `contractVersion: 4`; any other shape is rejected. A project
  that installs both packages of one system has one design system, and its web package leads
  unless the configuration names the native one.
- **One current contract:** the package-owned
  `design-system.source.json` descriptor is `schemaVersion: 4` and is never shipped;
  this tooling never sees it. The manifest's `entrypoints`, `extensions`, and `effects`
  metadata is the only source for the custom-extension catalog and selected-entry
  requirements; nothing is inferred from a name. Icons are read only from the reserved
  `./icons` entrypoint's real `publicApi` exports; the fixed core vocabulary is never
  treated as availability, and a system without that entrypoint ships no icons.
- **Explicit boundaries:** `search`/`info` are network read-only; `install`/`use`/
  `upgrade`/`switch`/`remove` mutate consumer dependencies (`switch` retains the previous
  dependency and `remove` is a separate explicit operation); `self-update` installs a
  newer CLI only with `--yes`; `skills add/update/remove` may bootstrap the pinned
  `npx skills@1.7.0` and mutate only the selected skill directory; `setup-tailwind`
  mutates only the explicitly named consumer CSS file; `connect`/`config` write only the
  consumer configuration (`package.json#designSystem` or `.design-system/config.json`) and
  the managed section in the root `AGENTS.md`; `components create` writes only new files and
  `prism.components.json`, never over an existing file; `components`/`tokens`/`recipes`/
  `check`/`check-usage`/`doctor`, default `recover`, and `skills list` are offline (`check-usage` and other
  scanner-backed steps may lazy-load TypeScript). The bare-TUI startup update check is
  the only automatic network read and can be disabled with `PRISM_DS_UPDATE_CHECK=0`.
  No postinstall, no source copying, no publishing, no hidden package selection, and no
  access to the design-systems source repository. A regular-CSS consumer needs no
  Tailwind; only the token bridge does.

## Install

Install it from npm alongside the design system your product consumes, exactly like any
other dependency:

```bash
npm install --save-dev @prism-system/tools
npm install @prism-system/ui-system-a
```

Then run it with `npx` (or from `node_modules/.bin`).

## Quick path

```bash
# 1. Find a published style (explicit network, read-only).
npx prism-ds search "calm editorial"

# 2. Inspect its shipped manifest (explicit network, read-only).
npx prism-ds info @prism-system/ui-system-a

# 3. Install, connect, and verify usage in one explicit step (mutates dependencies).
npx prism-ds use @prism-system/ui-system-a --cwd . --check-usage

# 4. One offline read-only health report for CI and agents.
npx prism-ds check --cwd .
```

## Interactive TUI

Run `npx prism-ds` with no arguments from the product root. The TUI targets the current
directory (it takes no `--cwd`), renders inline in the current terminal, and never spawns
a child terminal; argument commands and `--help` remain plain CLI invocations.

The main screen reflects the project state: with nothing installed it offers the
read-only catalog (browse, search, inspect a release); an installed-but-unconfigured
package offers Configure / Connect; a connected project gets tabs `1`–`6` (or `←`/`→`) for
Systems, Components, Tokens, Checks, Icons, and Recipes. An empty project also names what would
block an install, such as a missing package manager, before you pick a system. Press `m`
on any tab for **Manage**, which groups:

- **System lifecycle** (`s`) — switch to another exact release after a usage-aware
  compatibility review, or remove an unused system as a separate operation;
- **Skills** (`k`) — the Prism and curated design catalogs, with project/global scope and
  a supported agent chosen explicitly;
- **Update prism-ds** (`u`) — a read-only check and an explicit CLI update, separate from
  a design-system upgrade;
- **Project recovery** (`r`) — offline diagnosis first, then only applicable repairs.

Contextual controls and their shortcuts appear on the relevant screen; the footer is
reserved for navigation. `?` lists every key of the current screen. `Esc` goes back,
cancels, or clears a filter, and `q` (or `Ctrl+C`; `Ctrl+C` in a text field) exits.

In **Components**, **Tokens**, **Icons**, and **Recipes**, `/` filters the whole catalog, not only the
open section, and shows the matches while you type. After a failed check, `f` opens the
repairs that apply to it; the same key works when the project state cannot be read.

In **Components**, `a` lists the components this project adds itself, with their import,
platforms, and compatibility with the installed packages. `n` creates one: enter a name and
one sentence about its purpose, review the files with `v`, and confirm. Cancelling writes
nothing and keeps what you typed. This is `prism-ds components create` without its options;
use the command to choose a folder, a category, or platforms.

In **Skills**, click a skill or select it with the keyboard and press Enter to open its
details. Choose an agent and project or global scope in the dialog, then choose Install,
Update, or Remove to review the proposed change. Opening the dialog and changing these
settings are offline. Unmanaged installations cannot be updated or removed by `prism-ds`.

In **Update prism-ds**, check for a release and preview the local update or an explicitly
selected global target. Choose npm or pnpm when requested; a global choice does not
override a detected local manager. An `npx` copy cannot update itself: an explicit global
target may install a separate copy and might not be verifiable. Restart `prism-ds` after
a verified update.

Every change is previewed read-only first: the exact target and version, the
package-manager command, and planned file effects; a switch adds usage/compatibility
coverage, a removal lists preserved files, a skill change shows its source revision and
placements, and a CLI update shows the installation context. Nothing is applied until you
confirm with `y` or Apply; `Esc`/`n` cancels. Enter activates the focused control. When a
preview lists managed files, press `v` to see each file's changed lines, and `f` there to
switch to its exact before/after content.
If the state changes after review, the operation is refused instead of applying a stale plan.

On a release details screen with nothing installed, `i` installs only, `u` installs and
connects, `a` chooses a skill agent, and `n` uses without skill setup. The consumer-use
skill is offered when an agent is explicitly chosen or reliably detected; an unresolved
selection stays pending and does not block system setup. Skill add/update/remove installs
instructions only — it never executes them or installs product dependencies. On
Node < 22.20 the pinned `npx skills@1.7.0` installer cannot run: skill changes are blocked
with a clear message while catalog and inventory keep working. The startup update check is
one bounded (2500 ms), nonblocking, read-only request; `PRISM_DS_UPDATE_CHECK=0` disables
it, and no update is ever installed automatically.

## Results, exit codes, and diffs

Every command accepts `--json`, and then stdout holds exactly one JSON object, on failure
too; npm/pnpm output is captured and quoted only in failure messages. Next to the
command's own fields each object carries an `outcome`:

```json
{
  "ok": false,
  "failures": ["..."],
  "errorCode": "no-design-system",
  "outcome": {
    "command": "check",
    "code": "failed",
    "exitCode": 1,
    "message": "...",
    "nextSteps": [{ "label": "See the published design systems", "command": "prism-ds search" }]
  }
}
```

| Exit code | `outcome.code`          | Meaning                                                                  |
| --------- | ----------------------- | ------------------------------------------------------------------------ |
| 0         | `ok`                    | Done, or the read succeeded.                                             |
| 1         | `failed`                | The operation or a health check failed.                                  |
| 2         | `usage`                 | Wrong command line; nothing was read or changed.                         |
| 3         | `confirmation-required` | A valid plan exists and nothing changed; repeat with `--yes`.            |
| 4         | `unavailable`           | The registry could not be reached; retry later.                          |
| 5         | `partial`               | A change started and did not finish; run `recover` before anything else. |

`nextSteps` is advice only: no command is ever run for you, and `command` is `null` when a
step has no single command. Text output prints the same steps after the result.

`--dry-run` plans without writing. `--diff` adds a unified diff of every file the plan
touches (`diffs[]` with `path`, `kind`, `added`, `removed`, and `diff` in JSON). Files that
npm/pnpm itself rewrites, such as the lockfile, are not predictable and are not in the diff.

`prism-ds help <command>` shows one command, and `prism-ds help --json` describes all of
them: arguments, network use, what each may write, and whether it needs `--yes`.

**For another front end.** `createPrismOperations({ cwd })` exposes the same read,
`preview*`, and `execute*` operations the TUI uses. Execution re-plans, compares with the
accepted preview, and refuses on any drift. `readCatalog()` returns the shared catalog of
`@prism-system/contract/catalog` for everything installed in the project, and
`previewComponent()`/`createComponent()` add a project component the same reviewed way.
`describeOutcome`, `COMMANDS`, the `filter*Catalog` functions, and `collectFileDiffs` are
exported beside it, so an MCP server or a script needs no copy of this logic.

## Network commands

### `prism-ds search [query...]`

Explicit network, read-only. With no query it lists the complete published
`@prism-system/ui-*` scope through npm's public replication key index
(`replicate.npmjs.com/registry/_all_docs`) and reads each package's latest packument, so
a newly published style appears even when the ranked search index has not caught up. If
that index is unavailable, or a custom `--registry` does not expose it, the command falls
back to ranked `GET /-/v1/search`. A one-token package name or system id is resolved
directly through its packument; any other query uses ranked search. Results are
restricted to supported `@prism-system/ui-*` names (tools, core, and foreign packages are
excluded) and sorted deterministically. `--size <1..250>` caps the result list (default 25
for a query, 250 when listing); `--json` emits stable JSON (`source`, `warnings`, `name`,
exact `version`, `description`, `keywords`).

### `prism-ds info <package-or-id> [version]`

Explicit network, read-only. Accepts only a supported `@prism-system/ui-*` name or a
lower-kebab system id and an optional exact semver (tags, ranges, aliases, and
git/file/workspace specs are rejected). It resolves an omitted version only through an
exact `dist-tags.latest`, validates the numeric `contractVersion: 4` and
`exports["./manifest"] === "./design-system.json"`, downloads the tarball **in memory**
with SRI verification, and validates the shipped `design-system.json` identity, version,
schema, contract, and required shape. Output includes the visual direction, the available
required and optional components, declared custom extensions with their entrypoint
requirements and effects, token groups and artifacts, docs, and the Showcase
route. `--json` emits a stable allowlisted object that includes the validated full
manifest.

## Dependency-mutating commands

### `prism-ds install <package-or-id> [version] --cwd <root>`

One of the commands that mutate consumer dependencies. It resolves and
validates the exact version from the registry first; if that fails, the package manager is
never invoked. The manager is detected from a valid `packageManager` field
(`npm@...`/`pnpm@...`) or exactly one supported lockfile
(`package-lock.json`/`pnpm-lock.yaml`); missing, unsupported, or ambiguous managers fail
closed (never a silent npm default). It runs a fixed command (`npm install` / `pnpm add`)
with one save mode (`--save-dev`/`--save-prod`, default prod), optional `--save-exact`
(`--exact`), always `--ignore-scripts`, `--registry=<url>`, and the exact
`<package>@<version>` argument. No user-supplied extra arguments, no shell on POSIX, and a
constrained `cmd.exe /d /s /c` adapter on Windows. After a zero exit it verifies the
installed package through the public `./manifest` export and exact identity/version checks.
When the selected `--cwd` is itself a pnpm workspace root (`pnpm-workspace.yaml`), the
command includes `-w` to target that root explicitly. A workspace member or standalone
project keeps its own target; the tool does not redirect it to a parent workspace.

With `--with-entry <extension|entrypoint|consumer-file>` it additionally selects one or
more entries and plans their declared requirements: an installed peer that satisfies the
range is retained, a missing peer with an exact declared range is installed at that exact
version, and a missing peer with a non-exact range requires an explicit
`--peer name@exact-version` (repeatable) that satisfies the declared range. Selected
peers are verified after install. Without `--with-entry`, no entry requirements are
planned and the ordinary package install is unchanged.

### `prism-ds use <package-or-id> [version] --cwd <root>`

The explicit one-step workflow: resolve registry → install → verify → `connect` with the
exact package. `--check-usage` runs the strict checker afterwards (`--ignore <glob>`
requires it). `--tailwind --css <file>` additionally performs the Tailwind v4 setup after a
successful install and connect: it requires an installed Tailwind v4 target and preflights
the named CSS file before any dependency mutation, then edits only that file.
`--with-entry <extension|entrypoint|consumer-file>` and `--peer name@exact-version` plan
and verify the selected entry's declared requirements during the same install step.
`--dry-run` resolves the exact target and the exact manager command (and, with `--tailwind`,
the planned CSS import diff; with `--with-entry`, the entry selection and normalized peer
plan) without spawning or writing. The target is always explicit;
the package is never discovered. A completed package-manager mutation is not rolled back
automatically — failures report the boundary (registry, package-manager, command,
preflight, spawn, manager, verify, connect, check-usage, setup-tailwind).

### `prism-ds upgrade <package-or-id> <exact-version> --cwd <root>`

Explicitly upgrade an installed design system to an exact registry version. The exact
version is required. Before any dependency mutation it validates the registry target and
compares its valid manifest against the installed one, reporting deterministic component
and token name additions/removals, changes to existing component variants/sizes/members
and effects, custom-extension additions/removals and `apiVersion`/`entrypoint`/effects
changes, entrypoint requirement additions/removals/changes, schema/contract metadata, and
public export targets. JSON output keeps the existing `components.added/removed` and
`tokens.added/removed` fields and adds `components.changed`, `extensions`, `entrypoints`,
`metadata`, and `exports`. Component, token, and extension names are compared as sets, so
reordering does not report a change. The manifest contains token names rather than token
values, so the diff cannot report value changes. On a real run it uses the same fixed
npm/pnpm path as `use`, verifies the exact installed identity/version, then reconnects;
`--with-entry`/`--peer` plan and verify the selected entry's declared requirements.
`--dry-run` resolves the target and manager and returns the exact command plus the planned
consumer file effects without spawning or writing. It only mutates consumer dependencies
and never the design-systems source repository; a manager mutation is never rolled back.

### `prism-ds switch <target> [version] --cwd <root>`

Explicitly move a connected consumer from its current system to another exact release.
The target is resolved and validated from the registry first; then the installed and
target public manifests are compared and the consumer's actual usage is scanned —
literal imports and entrypoints, extensions, and supported literal variant, size,
compound-member, and token-name references. Missing target support for actively used
APIs is a **blocker**; dynamic or otherwise unsupported usage is reported as
**unverified** rather than compatible. Nothing beyond reviewed literal module/CSS import
substitutions and managed integration changes is rewritten: component structure, props,
and application source are never rewritten, and controls are never restyled.
`--css <file>` explicitly names the one CSS file whose literal package-name imports may
be substituted (never guessed). The bounded literal active-usage scan also auto-selects
entries: every target extension it found imported (deduplicated by name; compatibility
has already proved the target declares the same name and entrypoint) is included in peer
planning automatically, and the plan reports them as `autoSelectedEntries` in `--json`
output. Only literally detected usage is selected — installed-but-unused extensions and
arbitrary entry files are never selected.
`--with-entry <extension|entrypoint|consumer-file>` explicitly adds target entries beyond
detected usage, and `--peer name@exact-version` resolves a missing peer with a non-exact
declared range. Selected-entry requirements use the same safe planner as
`install`/`use`/`upgrade`: a satisfying installed peer is retained, a missing peer with
an exact declared range is installed at that exact version, and a missing peer with a
non-exact range requires the explicit satisfying `--peer`. Selected peers are verified
afterward against the declared ranges. `--dry-run` resolves the target, the exact manager
command, and the planned substitutions without spawning or writing.
A real run uses the same fixed npm/pnpm path as `use` (`--ignore-scripts`,
no user-supplied extra arguments), verifies the installed target, applies the reviewed
substitutions, and reconnects. The previous dependency is **retained**; removing it is
the separate `remove` operation. A completed package-manager mutation is never rolled
back automatically, and partial effects are reported precisely.

Token names do not reveal token values: the manifest diff cannot establish visual
equality, rendering behavior, accessibility, or runtime compatibility.

### `prism-ds remove [package] --cwd <root>`

Explicitly remove the selected system once it is unused. It refuses while active source
imports or token references remain, and previews removal of the selected dependency plus
only unchanged, attributable generated integration (`package.json#designSystem` or
`.design-system/config.json` when byte-identical to the generated configuration, the root
`AGENTS.md` managed section, and attributable legacy `.design-system/` cleanup). Unrelated
dependencies, peers, instructions, consumer CSS, and edited generated
files are preserved; any required manual cleanup is explained instead of guessed. The
explicit `--css <file>` names the CSS file inspected for residual imports. With no
`--css`, no CSS file is scanned or guessed: CSS is not inspected, a `css-not-inspected`
compatibility warning is reported in the human plan and JSON result, and the CSS is left
unchanged. `setup-tailwind` records no ownership marker, so exact
`@import "<package>/tailwind.css"` / `"<package>/styles.css"` lines can never be attributed
to the tool: `remove` never deletes or rewrites them. When the named CSS file contains
such imports, the plan fails closed before any dependency uninstall or file write —
`--dry-run` reports the same blocker and no planned changes — and the bytes are left
untouched for manual removal. A named CSS file without them is left byte-identical and
does not block removal. `--dry-run` resolves and previews without spawning or writing;
`--yes` is required to mutate. It never deletes product UI, whole configuration
directories, or arbitrary files, and it verifies the dependency and the planned owned
integration are absent afterward.

## Offline commands

### `prism-ds connect [package] --cwd <consumer-root>`

Offline and configure-only. It writes the consumer configuration plus one managed section
in the consumer root `AGENTS.md`, and nothing else. The configuration goes wherever it is
already stored — the `"designSystem"` field in the consumer root `package.json`, or
`.design-system/config.json` in the extended layout (see `prism-ds config` below) —
so a deliberate `.design-system/config.json` is never migrated back into `package.json`.
Your own `AGENTS.md` content outside the markers is preserved, re-running replaces the
section in place without duplicating it, and malformed markers fail closed. It never
installs packages, never edits `dependencies`/`devDependencies`, copies no source, and
never mutates the design-system repository. It creates no `.design-system/` directory
unless the extended location is the active one. `--check` and `--dry-run` write nothing
and report the same plan.
Options: `--strict` / `--no-strict`, `--check`, `--dry-run`.

The written configuration has this shape (optional `"ignore": ["<glob>"]` is preserved):

```json
{
  "designSystem": {
    "schemaVersion": 1,
    "package": "@prism-system/ui-<id>",
    "version": "<exact>",
    "strict": true
  }
}
```

**Discovery order.** An explicit `--package`, then `package.json#designSystem`, then
`.design-system/config.json` in the extended layout, then a legacy root-level
`.design-system/config.json` (read-only migration path), then dependency discovery when
exactly one supported `@prism-system/ui-*` package is installed. An unsupported package, an
unknown `schemaVersion`, a legacy config naming a different package, multiple candidates, a
missing package, or mismatched versions fail closed.

**Migrating an existing installation.** `connect` converts a legacy root-level
`.design-system/config.json` and the older generated `.design-system/AGENTS.md` in the same
idempotent run: the configuration moves into `package.json` and the instructions into the
root `AGENTS.md` managed section. The `.design-system/` directory is removed only when it
becomes empty, so `skills.json` or any consumer-owned file keeps it. Re-running `connect`
against a current installation is byte-stable.

### `prism-ds config [package-json|design-system] --cwd <consumer-root> [--check] [--dry-run] [--json]`

Offline. It reports or moves where a consumer stores its design-system configuration. There
are exactly two supported locations and both are equivalent:

- `package-json` — the `"designSystem"` field in the consumer root `package.json`;
- `design-system` — `.design-system/config.json` in the **extended layout**, which wraps the
  _identical_ subtree under the same key:

```json
{
  "designSystem": {
    "schemaVersion": 1,
    "package": "@prism-system/ui-<id>",
    "version": "<exact>",
    "strict": true
  }
}
```

Only the location changes; the subtree is the same in both places, and each file describes
itself, so a consumer can never be left with two competing configurations. A root-level
`.design-system/config.json` without the `designSystem` wrapper is the pre-`package.json`
legacy layout and is still migrated automatically.

With no positional it reports the active location and writes nothing (non-zero when nothing
is configured). `config package-json` moves the configuration into `package.json#designSystem`
and removes `.design-system/config.json`; `config design-system` does the reverse and removes
the `package.json` field. Moving back to `package-json` also retires the `.design-system/`
directory once it becomes empty (a `skills.json` or any consumer file keeps it) and restores
the exact prior `package.json` bytes.

Moving never installs packages, never edits dependencies, and never changes the selected
package or version. `connect` keeps whichever location is already active, so a deliberate
`.design-system/config.json` stays where it is. `--check` answers one question — is the
target location active? — and exits 1 when a move is pending; it is not a general contract
check (that is `connect --check`). `--dry-run` writes nothing, and `--json` emits
machine-readable output only.

### `prism-ds components [name] --cwd <consumer-root> [--search <text>] [--available] [--platform <name>]`

Offline, read-only component catalog for the installed design system, read only through its
public `./manifest` (no package code is executed, nothing is written). It lists the 29
required components plus every known optional contract, where an undeclared optional
is reported unavailable with no fabricated metadata. `--search` matches every given word
against names, variants, sizes, members, and categories; `--available` hides what this
system does not ship. Availability is decided only by the
presence of the component key in `manifest.components`; the generated
`capabilities.categories` inventory (composition, forms, data-display) is canonical
category membership, not a second availability list, and category availability is derived
by intersecting its names with those keys. Declared `manifest.extensions` are listed as a
separate group with their `apiVersion`, import path, description, docs/example, declared
effects, and entrypoint requirements; an undeclared extension does not exist. `[name]`
selects one known component or declared extension, including an unavailable optional; an
unknown name is rejected. The example route is
derived from the validated manifest `id` as `/showcase/<id>`. The TUI Components view reads
the same catalog and shows its extension section only for a system that declares one.

The components a project adds itself are listed after the system's own, with their import
path and whether the installed package has everything they use.

For a React Native package the base set is the native core of the contract. A component is
listed as available only when the package declares it, with the environments in which it was
verified, and a name with no native form is marked as such. `--platform web|native` selects
the package when a project installs both; `icons`, `tokens`, and `recipes` accept it too.

**Monorepos.** Point `--cwd` at the root. The packages listed in `pnpm-workspace.yaml` or in
`workspaces` count as parts of the project, so the web app can declare the web package and the
mobile app the native one. `check` compares the two, `check-usage` judges the files of an app
by the package that app declares, and every catalog reads both. Apps with different design
systems are separate projects: run the command in each app's folder.

### `prism-ds components create <Name> --cwd <consumer-root> --summary "<sentence>"`

Offline. Adds a component that the design system does not have and this project needs. It
writes a small component that already works, takes every color, size, and radius from the
installed system (`--prism-*` variables on the web, `usePrismTheme()` on native), and comes
with an example and documentation. The component is declared in `prism.components.json`, so
this CLI, Showcase, Studio, and coding agents list it next to the built-in ones. The code
belongs to the project and is meant to be changed.

- `--platforms web,native` — default: every platform the project has a package for. Without
  an installed system, name them explicitly.
- `--directory <folder>` — default: a folder for the component inside `src/components`,
  `components`, or `app/components`, whichever exists.
- `--import <specifier>` — what product code writes. Default: the `tsconfig.json` alias that
  covers the folder, or the path from the project root.
- `--category <name>` — lower-kebab group in the catalog; default `general`.

A contract component name, an icon name, a name that exists, an existing file, or a folder
outside the project is refused. New files are created exclusively and the document is
updated last; when a write fails, what the run created is removed. `--dry-run` and `--diff`
show every file first. After the first component, run `connect` once so that the managed
`AGENTS.md` section tells agents about the project's own components.

### `prism-ds components check --cwd <consumer-root>`

Offline and read-only. Checks the project's `prism.components.json`, the files it names, and
their source: a missing export, test, example, or documentation, literal colors, variables
that tie a component to one system, undeclared packages, and imports of the other platform.
Then it compares each component with the installed packages: every contract component, icon,
and optional token it uses has to exist there. Kits shipped by declared dependencies are
checked for compatibility; their source is their owner's concern. The same check is part of
`check`. Exit code 1 means a component has a problem; a project without its own components
passes.

### `prism-ds recipes [id] --cwd <consumer-root> [--search <text>] [--available] [--platform <name>]`

Offline and read-only. Lists the project's own recipes and those of the packages it
declares, such as `@prism-system/recipes`, with the components, icons, and project
components each one uses and whether the installed system has them.

The project's own recipes are in a `recipes.json` at its root, in the same form that a
package ships (`schemas/recipes.schema.json`, named in `$schema`). A `recipes.json` without
that `$schema` is somebody else's data and is ignored. In JSON, `source` is the package a
recipe comes from, or `null` for an own one, and its files are relative to `directory`. When
an own recipe keeps the id of a shipped one, `recipes <id>` shows the own one. A recipe of
the project that names a missing file is reported as a problem.

### `prism-ds icons [name] --cwd <consumer-root> [--search <text>] [--available]`

Offline, read-only icon catalog for the installed design system, read only through its
public `./manifest` (no package code is executed, nothing is written or installed). The
catalog is the real `publicApi["./icons"]` list of canonical `${Name}Icon` exports, plus
the reserved `./icons` entrypoint's requirements; it is never inferred from the shared
vocabulary in `@prism-system/ui-core`. A system with no `./icons` entrypoint reports
`supported: false`, zero available icons, and the fifty known-but-unavailable canonical
names, so the absence is explicit rather than fabricated availability. `[name]` accepts a
canonical name (`Search`), a public export name (`SearchIcon`), or a unique
case-insensitive name; a known but undeclared icon is reported unavailable, and an unknown
name is rejected. Text output groups available icons by canonical category and shows the
entrypoint, public import path, and requirements; `--json` returns the same catalog in a
stable machine-readable shape. The TUI Icons view reads the same catalog.

### `prism-ds tokens [group] --cwd <consumer-root> [--search <text>]`

Offline, read-only catalog of semantic token names mapped to the CSS custom properties and
Tailwind bridge names the installed system actually generates. Prefixes come only from
`manifest.tokens.names` (`cssVariablePrefix`, `tailwindUtilityPrefix`); token values are
never published, and generated CSS/TypeScript artifacts are never read or executed.
`[group]` selects one of the nine token groups. A React Native package has no CSS names;
its tokens show the expression that code reads from `usePrismTheme()` instead, such as
`tokens.spacing.scale[2]`.

### `prism-ds check --cwd <consumer-root> [--css <file>] [--entry <path-or-extension>]`

Offline, read-only health report for a connected consumer. It aggregates, with each check
captured independently and a stable status (`passed`, `failed`, `not_checked`,
`not_applicable`): the consumer configuration (`package.json#designSystem` or
`.design-system/config.json`), the full `doctor`
diagnostics (including the `./tailwind.css` bridge), the public `./styles.css` export, the
Tailwind v4 prerequisite, the CSS import order, strict usage, required/optional
component availability, the optional icon catalog, the web and native package of one
system when both are installed, and the project's own components. The stylesheet and
Tailwind checks are `not_applicable` to a React Native package, and a native core component
that is not implemented yet is named without failing. A system without icons is never
failed for that absence; a declared icon catalog must match its real `publicApi["./icons"]`
exports and package export target. The CSS import order is checked **only** when an explicit
`--css <file>` is given; with no `--css`
the report never scans for or guesses a CSS file and marks the imports `not_checked`. The
named `--css` check is read-only. It never writes, installs, executes package code, or runs
project scripts, and exits non-zero only when a required check fails.

With `--entry <extension|entrypoint|consumer-file>` it additionally resolves the selected
entry, scans it literally (string `import`/`import()`/`require()` specifiers only), and
validates every declared requirement against the installed version and the declared range.
Without `--entry` the prerequisite scan is reported as skipped; the command never scans the
repository to guess entries. Only peer failures are consumer-actionable; dependency-kind
requirements are informational.

### `prism-ds setup-tailwind --cwd <consumer-root> --css <file>`

Offline. It verifies an installed current-contract system and an installed Tailwind v4, and
that the package's `./tailwind.css` and `./styles.css` export targets exist, then makes
exactly one explicitly named CSS file inside `--cwd` load, in order:

```css
@import "tailwindcss";
@import "<package>/tailwind.css";
@import "<package>/styles.css";
```

Every other line is preserved byte-for-byte, a second design-system bridge fails closed,
and re-running is idempotent. It never installs Tailwind or the design system and never
edits dependencies. `--dry-run` previews the planned change and exits 0 even when imports
are pending. `--check` is a read-only pass/fail gate: it exits non-zero when imports need
adding or reordering, and succeeds only when the CSS file is already correctly configured.

### `prism-ds check-usage --cwd <consumer-root>`

Offline, deterministic AST-based validation of strict usage from the installed package's
shipped `./manifest`. It flags arbitrary colors/radius/shadows in class tokens, visual
inline-style overrides and unverifiable styles, and obvious local primitive replacements.
Strict findings exit non-zero; non-strict findings are warnings. `--ignore <glob>` adds a
root-relative ignore (repeatable). TypeScript is lazy-loaded for scanner-backed
operations: this command, `check --entry`/`--with-entry` planning, the `switch`
compatibility scan, and `recover` when it needs the same scanner.

### `prism-ds doctor [package] --cwd <consumer-root> [--entry <path-or-extension>]`

Offline read-only diagnostics: realpath containment, package discovery, the installed
version resolved from the current package link or a Node resolution fallback, the public
`./manifest` and its version,
exact identity/version invariants, the Tailwind bridge advertisement/export/file, and
the consumer configuration state (`package.json#designSystem` or
`.design-system/config.json`). With `--entry` it adds the same
selected-entry prerequisite validation as `check`; without it no entry is scanned. It
writes nothing and exits non-zero
when any check fails. When it finds an applicable project-state issue, it points at the
matching `recover` action; `doctor` and `check` remain offline and read-only.

## Skills commands

`prism-ds skills` manages two independent catalog types: **first-party Prism lifecycle
instructions** and **curated general-design instructions** (UI, UX, accessibility,
component composition, motion, 3D). Technology names in the catalog are tags, not
additional lifecycle contracts. Installation scope (project or global) and the target
agent are separate, explicit choices from a bounded allowlist.

### `prism-ds skills list --cwd <root> [--global]`

Offline, read-only inventory of the selected scope. It reports what is actually on disk,
including installations made outside Prism — a lock entry alone never establishes
existence or integrity — and reports the shared canonical placement instead of promising
per-agent isolation. It contains no invented popularity or usage statistics.

### `prism-ds skills add <id> --cwd <root> --agent <id> [--global] [--dry-run] [--yes]`

### `prism-ds skills update <id> --cwd <root> --agent <id> [--global] [--dry-run] [--yes]`

### `prism-ds skills remove <id> --cwd <root> --agent <id> [--global] [--dry-run] [--yes]`

Explicit, confirmed operations against the trusted catalog. The first-party source is the
approved `maivand-rahmani/prism-system` repository, resolved to an immutable commit during
explicit planning and frozen into the confirmed operation; the tooling never reads a local
design-systems checkout at runtime. `add`/`update` may bootstrap the pinned
`npx skills@1.7.0` executable (network and npm cache). An existing installation is never
silently replaced: `update` requires verified, unchanged managed content, and a modified
or unverifiable installation is blocked with manual-preservation guidance. `--dry-run`
previews without invoking the installer; `--yes` confirms the mutation. Installing skills
installs **instructions only** — it never executes them and never installs Three.js, GSAP,
or any other product dependency.

The four first-party skills are `use-design-system` and `switch-design-system` (consumer
instructions) and `create-design-system` and `modify-design-system` (author-workspace
instructions). Each ships portable, self-contained references and never requires the
design-systems checkout. `use` may include the consumer skill in its visible setup plan
only when an agent is explicitly selected with `--skill-agent <id>` (repeatable) or
reliably identified; `--no-skills` opts out. No provider is guessed and no authoring
skills are installed automatically.

## CLI self-update

### `prism-ds self-update [--check] [--cwd <root>] [--global] [--manager npm|pnpm] [--registry <url>] [--dry-run] [--yes] [--json]`

Checks for or explicitly installs a newer release of this CLI. It is deliberately separate
from `upgrade`, which upgrades a design-system package. The invocation context is
classified as local, global, ephemeral, source, or unknown; only an identified or
explicitly selected supported installation is updated, through fixed exact
package-manager arguments. Unknown, source, and ephemeral contexts receive accurate
advice instead of a guessed global mutation. `--check` is a read-only report;
`--dry-run` previews the exact command; `--yes` is required to mutate. A post-install
verification that cannot run is reported as partial, never as success, and a completed
package-manager mutation is never rolled back automatically.
For a local pnpm installation at a workspace root, the planned update includes `-w`;
workspace members and global installations are not redirected to that root.

**TUI startup exception:** bare `prism-ds` may perform one bounded (2500 ms),
nonblocking, read-only update check when it starts. Set `PRISM_DS_UPDATE_CHECK=0` to
disable it. The check never mutates the installation, never writes to the consumer, and
never blocks startup when the network is unavailable. It is the only automatic network
access in the package; every other network call requires an explicit command.

## Recovery

### `prism-ds recover [package] --cwd <root> [--css <file>] [--entry <entry>]`

### `prism-ds recover [package] --cwd <root> --action <id> [--css <file>] [--dry-run] [--yes]`

Turns project-state diagnostics into applicable recovery actions. The default run is
offline, read-only, and structured: it reports the observed state and only actions valid
for it. An optional `[package]` positional (or `--package <name>`) names the installed
system explicitly when discovery is ambiguous. Missing or malformed `package.json` →
`designSystem` configuration receives guidance that includes migrating a detected legacy
`.design-system/config.json` through `connect`; multiple candidates, missing peers, and
schema mismatches receive distinct guidance; an upgrade is not recommended as a universal
repair, and no CSS file or version is guessed. `--action <id>` selects one reported
action; the applicable existing connect and Tailwind planners are reused, and `--dry-run`
previews while `--yes` confirms the mutation. Completing an action is not the same as
repairing the issue or making the project healthy: the targeted diagnosis is rechecked and
unresolved postchecks remain visible. Unknown errors stay manual with their reason
visible.

## Consumer contract

For a product repository, the public contract is:

1. the consumer configuration — `package.json` → `"designSystem"` or
   `.design-system/config.json` in the extended layout (written by
   `connect`/`config`/`use`/`upgrade`);
2. the installed package's manifest at `<package>/manifest`;
3. the installed package's `AGENTS.md`;
4. the installed package's `README.md`;
5. the public TypeScript API of the package;
6. the public `./styles.css` and `./tailwind.css` subpaths.

The exact installed version, the manifest version, and any version recorded in the consumer
configuration must match. The consumer config schema is
`schemaVersion: 1` (`CONSUMER_SCHEMA_VERSION`); both locations hold the identical subtree,
`connect` keeps whichever one is active, `config` moves it explicitly, and a legacy
root-level `.design-system/config.json` is read only to migrate it. An unknown config
`schemaVersion` fails closed. For the manifest, only the current shape (`schemaVersion: 5`, numeric
`contractVersion: 4`) is accepted. There is one shipped manifest shape, so readers of
`schemaVersion: 4` and older must be upgraded in lockstep:
an older `prism-ds` cannot read a schema-5 manifest, and this tooling rejects schema 4 and
older. Even an older schema-5 reader rejects optional component names it does not know.
Before installing or upgrading a system that declares newly added optional components,
update `prism-ds` to a release that recognizes them; otherwise manifest validation fails.
The manifest's top-level `capabilities.categories` inventory (composition, forms,
data-display) is canonical category membership, not availability: per-system support is
only the presence of a key in `manifest.components`, and category availability is derived
by intersecting the two. Custom extensions are available only as declared in
`manifest.extensions`, and their entrypoint `requirements` are the only source for the
selected-entry peer checks; nothing is inferred from a name. Never edit or repeat
`capabilities` in the package-owned `design-system.source.json`, which is
`schemaVersion: 4`. The generated manifest remains the authoritative design metadata.

## Requirements

- Node.js `>= 22.0.0` (the inline interactive TUI requires the Runeframe/Ink runtime).
  The `skills` commands use the pinned `npx skills@1.7.0`, which requires Node.js
  `>= 22.20.0`; on older Node those commands are blocked gracefully with a clear message,
  and every other command keeps working.
- Tailwind CSS v4 only when a product uses the token bridge; regular CSS consumers need
  none.

## Maintainer tooling is separate

`pnpm ds:create`, `ds:register`, `ds:check`, `ds:manifest`, `ds:sync-versions`,
`ds:release`, `ds:check-tools`, `ds:check-docs`, and `ds:check-all` are maintainer
commands that operate on the design-systems source repository. They are not part of this
package and are not needed to consume a published design system.

## License

MIT.
