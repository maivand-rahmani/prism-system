# AGENTS.md — @prism-system/tools

Package-local instructions. Read the repository root `AGENTS.md` first.

## Identity

`@prism-system/tools` is the **published tooling** for `@prism-system` design systems. It
ships the `prism-ds` executable with twenty root commands:

```text
search         npm Registry search for supported @prism-system/ui-* styles (network, read-only)
info           fetch and validate a published style's manifest (network, read-only)
install        explicitly install a style into a consumer (mutates consumer dependencies)
use            install, verify, connect, optional usage check, optional Tailwind setup (mutates dependencies)
upgrade        explicitly upgrade to an exact version, diff the manifest, re-connect (mutates dependencies)
switch         move a consumer to another exact system release after a compatibility review (mutates dependencies; retains the previous dependency)
remove         remove the selected system and its attributable integration once no active references remain (mutates dependencies)
connect        configure an already-installed style in a consumer (offline; writes only the consumer configuration and the root AGENTS.md managed section)
config         show or move where a consumer stores its design-system configuration (offline; writes only the package.json field and/or .design-system/config.json)
components     read the installed style's component catalog and the project's own components (offline); `create` adds a project component, `check` verifies them
icons          read the installed style's icon catalog and public imports (offline, manifest-only)
tokens         read the installed style's token catalog (offline, manifest-only)
recipes        read the recipes of the project and its packages with their compatibility (offline)
check          one offline read-only consumer health report (offline)
setup-tailwind make one explicit consumer CSS file load the Tailwind v4 bridge (offline; edits that file only)
check-usage    deterministic strict usage validation (offline; TypeScript AST + manifest)
doctor         read-only consumer diagnostics (offline)
skills         list/add/update/remove official Prism and curated design skills (list offline; add/update/remove may bootstrap pinned npx and mutate skill directories)
self-update    check for or explicitly install a newer CLI release (network; installs only with --yes)
recover        turn project-state diagnostics into applicable recovery actions (default offline read-only; --action mutates only with --yes)
```

`skills` is one root command with `list`/`add`/`update`/`remove` subcommands, and
`components` has `create`/`check`; the subcommands are not separate root command names. A bare `prism-ds` invocation starts the
inline TUI.

It reads the current manifest shape of each platform (web `schemaVersion: 5`, native
`schemaVersion: 1` with `platform: "native"`, numeric `contractVersion: 4` for both) and
rejects anything else. Shared names, the native manifest, the joined catalog, and the
component-kit rules come from `@prism-system/contract`; never copy a list of them here. The package-owned source descriptor `design-system.source.json`
is `schemaVersion: 4`, is repository-only, and is never read from a consumer. The
manifest's `entrypoints`/`extensions`/`effects` metadata drives the extension catalog
and selected-entry peer planning; custom exports are never inferred from a name. It is
not a UI package, not `@prism-system/ui-core`, and not a
design system. It ships no colors, tokens, styling, or components of its own — the catalog
commands only read an installed package's public `./manifest`.

## Ownership

This package owns:

- the consumer contract implementation and its storage location (`connect`, `config`) and
  the generated consumer configuration plus root `AGENTS.md` managed section;
- the strict usage checker (`check-usage`) and its rule catalog;
- read-only diagnostics (`doctor`) and the aggregated offline health report (`check`);
- the offline component catalog (`components`) and the token catalog (`tokens`);
- the workspaces of a monorepo and what each of them declares (`src/workspaces.mjs`);
- finding a project's packages, component kits, and recipe index and joining them through
  the contract's catalog (`src/project-catalog.mjs`, `recipes`);
- creating and checking the components a project adds (`src/project-components.mjs`);
- the offline icon catalog (`icons`), derived only from the installed manifest's
  verified `publicApi["./icons"]` and entrypoint requirements;
- the extension catalog and the selected-entry prerequisite scan/peer planning
  (`--with-entry`, `--peer`, `--entry`);
- the Tailwind v4 setup planner/writer (`setup-tailwind`);
- the npm Registry client, catalog orchestration, and in-memory tarball/manifest
  validation (`search`, `info`);
- package-manager detection and fixed install-command construction (`install`, `use`,
  `upgrade`), including the exact-version manifest/capability diff;
- the usage-aware compatibility scanner and planner for `switch` (literal imports,
  entrypoints, extensions, variants/sizes/compound members, token names) and the
  attributable-removal planner for `remove`;
- the skills catalog, offline inventory, and pinned Skills CLI planning
  (`skills list/add/update/remove`);
- the CLI self-update planner and installation-context detection (`self-update`);
- the recovery planner (`recover`), which reuses the existing connect and Tailwind
  planners for explicitly selected actions;
- the published `prism-ds` CLI and its argument handling;
- the command catalog (`src/command-catalog.mjs`), the outcome codes, exit codes, and next
  steps (`src/outcome.mjs`), file diffs (`src/text-diff.mjs`), catalog filters
  (`src/catalog-query.mjs`), and the `createPrismOperations` facade
  (`src/operations.mjs`) that every front end shares.

This package must never:

- import `@prism-system/ui-core` or any `@prism-system/ui-*` design system;
- import from `apps/*`, `scripts/*`, `templates/*`, or another package's internals;
- read, assume, or hardcode the design-systems source repository at runtime;
- run a postinstall, install anything at import time, or make network calls outside an
  explicit `search`/`info`/`install`/`use`/`upgrade`/`switch`/`remove`/`skills`/
  `self-update` invocation — the one automatic exception is the bounded, nonblocking,
  read-only TUI startup update check (`PRISM_DS_UPDATE_CHECK=0` disables it);
- edit consumer files outside an explicit command's owned surface (`connect`/`config`'s
  consumer configuration field or file and root `AGENTS.md` managed section,
  `setup-tailwind`'s explicitly named CSS file, `components create`'s new files and
  `prism.components.json`, `switch`'s reviewed literal
  module/CSS substitutions, `remove`'s attributable integration cleanup);
- replace or delete a skill installation without confirmed, verified managed content, or
  write skills outside the explicitly selected scope and agent;
- execute installed skill instructions, install product dependencies for them, or invent
  skill popularity or usage statistics;
- guess a package manager, registry target, CSS file, version, or self-update context;
- copy a design system's component source or styling into a consumer (`components create`
  writes the contract's neutral starter for a new component, never a system's code);
- publish or version a package.

The installed design-system package is resolved from the consumer's current direct
`node_modules` link, with Node package resolution as a fallback for hoisted installations.
It is read only through its public `exports` (notably `./manifest`).

## Network and mutation boundaries

- `search`/`info` are explicit network, read-only. They never write to the consumer or
  repository and never install. A no-query `search` first enumerates the complete
  supported scope through npm's public replication key range
  (`replicate.npmjs.com/registry/_all_docs`) and reads each package's latest packument; if
  that index is unavailable, or a custom registry does not expose it, the same command
  falls back to ranked `GET /-/v1/search`. A one-token package name or system id is
  resolved directly through its packument; any other query uses ranked search. Both
  listing paths are bounded, redirect-rejected, size-limited, and read-only. The only
  other network access is explicit `self-update`, the pinned Skills CLI bootstrap of
  `skills add/update/remove`, and the bounded TUI startup update check below; `skills list`
  stays offline.
- `install`/`use`/`upgrade`/`switch`/`remove` are the **only** commands allowed to
  mutate consumer dependencies. They resolve and validate the exact version from the
  registry first, detect npm/pnpm (never a silent default), run a fixed command with
  `--ignore-scripts`, no user-supplied extra arguments, and no shell on POSIX (a
  constrained `cmd.exe /d /s /c` adapter on Windows), then verify the installed package
  before they connect. A pnpm `add` targeting the selected workspace root includes `-w`;
  a workspace member is never redirected to its parent. The same rule applies to a local
  CLI `self-update`. `switch` retains the previous dependency and additionally applies
  only the reviewed literal module/CSS import substitutions and managed integration
  changes; `remove` removes only the selected dependency plus unchanged, attributable
  integration, never product UI or arbitrary files. Because `setup-tailwind` writes no
  ownership marker, `remove` never deletes or rewrites exact package `@import` bridge lines
  in an explicit `--css` file: they fail the plan closed with manual-removal guidance and
  zero effects, including on `--dry-run`, and the CSS bytes are preserved; a named CSS file
  without them is left byte-identical and does not block removal; with no `--css`, no CSS
  file is scanned or guessed and the plan reports a `css-not-inspected` coverage warning
  instead of implying CSS was checked. `--dry-run` resolves and plans without spawning or
  writing, and a mutation is never rolled back automatically. None of them touch the
  design-systems source repository.
- `connect` stays offline and writes only the consumer configuration — the
  `package.json#designSystem` field or `.design-system/config.json`, whichever location is
  already active (a legacy root-level file is migrated) — and the root `AGENTS.md` managed
  section; it never edits dependencies.
- `config` stays offline and only reads or moves the configuration between
  `package.json#designSystem` and `.design-system/config.json` (extended layout): it writes
  only those two paths, retires `.design-system/` only when it becomes empty, and never
  installs packages, edits dependencies, or changes the selected package or version.
  `--check` reports only whether the target location is active; `connect --check` remains
  the contract check.
- `setup-tailwind` stays offline and edits only the explicitly named `--css` file inside
  `--cwd`; it never installs or edits dependencies, and its `--dry-run`/read-only check
  never writes.
- `components create` stays offline, never overwrites a file, writes the document last, and
  removes what it created when a write fails. It never edits dependencies: a missing
  package is a warning.
- `components`/`tokens`/`recipes`/`check`/`check-usage`/`doctor` stay offline and never edit
  dependencies. `check` never scans for or guesses a CSS file: its import-order check runs
  only with an explicit, read-only `--css`, and its entry prerequisite scan runs only with
  an explicit `--entry`; `install`/`use`/`upgrade`/`check`/`doctor` never scan a repository
  to guess entries: `install`/`use`/`upgrade` plan peers only for an explicitly selected
  entry (`--with-entry`/`--entry`, including a named consumer file), and `check`/`doctor`
  validate only the requirements of the entry selected with `--entry`. `switch`
  additionally auto-selects entries:
  its bounded literal active-usage scan automatically includes every extension it found
  imported and the target declares with the same name and entrypoint (deduplicated by
  name) in the same peer planning, and the plan reports them as `autoSelectedEntries`
  (`--json`); explicit `--with-entry` still adds entries beyond detected usage. Peer
  actions always come from the same safe planner — a satisfying installed peer is
  retained, a missing peer with an exact declared range is installed at that exact
  version, and a missing peer with a non-exact range requires an explicit satisfying
  `--peer name@exact-version` — and selected peers are verified afterward against the
  declared ranges.
- `recover` defaults to offline, read-only structured advice. Only an explicitly selected
  `--action <id>` may mutate, reusing the applicable existing connect/Tailwind planner
  with `--dry-run`/`--yes`; no CSS file or version is guessed, and a completed action is
  reported separately from a repaired or healthy project.
- `skills list` is offline and read-only, and observes actual files in both scopes
  including installations made outside Prism; a lock entry never establishes existence or
  integrity. `skills add/update/remove` may bootstrap the pinned `npx skills@1.7.0`
  (network/npm cache) and write only the selected skill in the explicitly selected
  scope/agent; they require confirmation, never silently replace local modifications, and
  block unknown/unmanaged updates. Installing a skill installs instructions only: it never
  executes them or installs product dependencies. The shared canonical placement is
  reported instead of promising per-agent isolation.
- `self-update` is explicit network and separate from `upgrade` (which upgrades a design
  system). `--check` is read-only; mutation requires `--yes` and an identified or
  explicitly selected supported installation with fixed exact package-manager arguments.
  Unknown, source, and ephemeral contexts receive advice instead of a guessed global
  update; an unverified post-install state is partial, never success.
- The bare-TUI startup may perform one bounded (2500 ms), nonblocking, read-only update
  check. `PRISM_DS_UPDATE_CHECK=0` disables it. It never mutates, never writes to the
  consumer, and never blocks startup when the network is unavailable.
- Registry URLs are http(s), credential-free, redirect-rejected, timeout- and size-limited.
  Tarballs are read and parsed in memory only; SRI `dist.integrity` is verified when
  present, and manifest identity/version/contract/schema/shape fail closed.

## Results and front ends

- A command declares its arguments, network use, and writes in `COMMANDS`; parsing, help,
  and `help --json` read that one entry.
- With `--json`, stdout is exactly one JSON object carrying `outcome`. Never let a child
  process inherit stdout there or in the TUI: use `CAPTURED_MANAGER_STDIO`.
- Exit codes come only from `EXIT_CODES`: `0` ok, `1` failed, `2` usage, `3` confirmation
  required, `4` registry unavailable, `5` partial. Throw `codedError(ERROR_CODES.…)` where
  the cause is known instead of matching message text later.
- Business logic lives in the backends and the operations facade. A front end adds
  presentation and consent only, and applies a change only with the preview it showed.
- `outcome`, `text-diff`, `suggest`, `catalog-query`, and `command-catalog` import nothing.

## Runtime dependencies

- TypeScript is declared as a runtime dependency and is lazy-loaded only for
  scanner-backed operations: the strict usage checker (`check-usage`, and the usage step
  of `check`/`use --check-usage`), the explicit selected-entry scan (`--entry`,
  `--with-entry`), the `switch` compatibility scan, and any `recover` scan that needs it.
  `connect`, `config`, `doctor`, `components`, `tokens`, `check` without scanner steps,
  `setup-tailwind`, `search`, `info`, `install`, `use` without `--check-usage`, `upgrade`,
  `remove`, `skills`, and `self-update` must not require it eagerly.
- The pinned Skills CLI bootstrap is resolved at explicit `skills add/update/remove` time
  (`npx skills@1.7.0`); it is never a package dependency, never runs at import time, and
  never runs for `skills list`.
- No other runtime dependency may be added without updating the published package. The
  registry/tarball/manager/skills/update/recovery code uses Node built-ins only.

## Consumer contract

- `package.json` → `designSystem` schema version is authoritative
  (`CONSUMER_SCHEMA_VERSION`). Both locations hold the identical subtree: the
  `package.json#designSystem` field or `.design-system/config.json` in the extended layout,
  which wraps the same subtree as `{ "designSystem": { ... } }`. `connect` keeps whichever
  location is already active, `config` moves it explicitly, and a legacy root-level
  `.design-system/config.json` is read only to migrate it.
- The shipped manifest export subpath and target (`./manifest` →
  `./design-system.json`) are the public contract. Never import package internals.
- The current schema/contract shape (`schemaVersion: 5`, numeric `contractVersion: 4`)
  is supported; every other shape fails closed. There is one shipped manifest shape, so
  schema-4 readers must be upgraded in lockstep: an older `prism-ds` cannot read a
  schema-5 manifest, and this tooling rejects schema 4 and older. Availability is only
  the presence of a key in `manifest.components`; the generated `capabilities.categories`
  inventory (composition, forms, data-display) is canonical category membership, not a
  second availability list, and category availability is derived by intersecting the two.
  Custom extensions are available only as declared in `manifest.extensions`; their
  entrypoint `requirements` are the only source for selected-entry peer checks.
  Icons are available only through the reserved `./icons` entrypoint: availability is
  exactly the verified `publicApi["./icons"]` list of canonical `${Name}Icon` exports,
  never a top-level field or the shared core vocabulary. A system without that
  entrypoint ships no icons, and that absence is valid.
  `tokens` reads the token catalog of the installed current-contract system.
- Exact version/identity equality fails closed; unknown schema versions fail closed.
- Writes are contained to the real `--cwd` root, atomic, and idempotent. Malformed managed
  markers fail closed. Skill installations live in the selected agent scope, never in the
  consumer contract files; `connect`/`config`/`switch`/`remove` neither read nor write
  them.

## Maintainer commands stay out

`ds:create`, `ds:register`, `ds:check`, `ds:manifest`, `ds:sync-versions`, `ds:release`,
`ds:check-tools`, `ds:check-docs`, and `ds:check-all` are maintainer tooling that operates
on the source repository or validates packed artifacts. They must not move into this
package. The root `scripts/design-system-*.mjs` and
`scripts/*-design-system-*.mjs` files are compatibility wrappers around this package.

## Changing this package

1. Keep the CLI behavior and the exported helper surface backward compatible.
2. Run `pnpm lint`, `pnpm typecheck`, and `pnpm ds:check-tools` before finishing.
   `ds:check-all` runs the full packed acceptance gate.
3. Record user-visible changes with `pnpm changeset`.
4. Never publish from a local command; publishing is a human-controlled step.
