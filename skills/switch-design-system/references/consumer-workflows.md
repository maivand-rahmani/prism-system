<!-- Generated standalone copy for the `switch-design-system` skill. Canonical source:
     `skills/references/consumer-workflows.md` in the design-systems author
     workspace; edit that file and run
     `node scripts/sync-skill-references.mjs --write`.
     Do not edit this copy. Workspace paths such as `docs/...`, `packages/...`,
     and `schemas/...` are author-workspace files, not installed with this skill. -->

# Consumer workflows reference

Companion to the `use-design-system` skill. Read only the section
that matches the task. Everything here works from the installed package and its public
subpaths; no design-system monorepo, package source, or `tokens.source.json` is required.

- [Next.js App Router client boundaries](#nextjs-app-router-client-boundaries) — when the
  product is a Next.js App Router app rendering design-system components.
- [Tailwind v4 setup](#tailwind-v4-setup) — when the product uses Tailwind v4 and the
  installed system ships a bridge.
- [Install, connect, and upgrade](#install-connect-and-upgrade) — when the selected
  package is missing, unconfigured, or being changed.
- [Switch systems and remove an unused package](#switch-systems-and-remove-an-unused-package)
  — when the product moves to a different released system or drops the previous package.
- [Prism MCP server](#prism-mcp-server) — when your client offers Prism tools such as
  `project_status`.
- [Contract and version rules](#contract-and-version-rules) — the fail-closed invariants
  behind every path above.

## Next.js App Router client boundaries

The published root is a client entry. A Server Component receives each import as an
opaque client reference that exposes the export but not static compound members. A Server
Component may still import and render the named client components themselves, but it
renders Card parts through the flat exports `CardHeader`, `CardTitle`, `CardDescription`,
`CardContent`, and `CardFooter`, never `Card.Header`. Compound statics work inside client
components; when a Server Component wants compound syntax, extract a small `"use client"`
wrapper that composes the parts and render that wrapper from the server tree.

This is a framework-boundary rule, not a styling decision: keep product state, effects,
and event handlers in client components, and import design-system components from the
public entrypoints in both server and client code.

## Tailwind v4 setup

Only a system that ships a Tailwind bridge needs this. The required order is Tailwind,
the selected package bridge, then its ordinary styles (example package name shown;
substitute the installed one):

```css
@import "tailwindcss";
@import "@prism-system/ui-system-a/tailwind.css";
@import "@prism-system/ui-system-a/styles.css";
```

Run setup against the explicitly named CSS file the product builds:

```bash
npx prism-ds setup-tailwind --cwd <consumer-root> --css <file>
```

The command verifies the installed Tailwind v4 and the bridge, edits only that named file,
preserves every other line, fails closed on a second design-system bridge, and is
idempotent. `--check` is a read-only pass/fail gate; `--dry-run` previews without
writing. It never installs Tailwind or the design system and never edits dependencies.
With ordinary CSS, import `<package>/styles.css` and skip Tailwind entirely. Use one
selected system bridge per build; Tailwind can still handle product layout independently.

## Install, connect, and upgrade

Dependency-mutating commands (`install`, `use`, `upgrade`, `switch`, `remove`) run only on
the user's explicit intent; never install, switch, upgrade, or remove a design system
silently. They resolve and validate an exact version from the registry first, detect
npm/pnpm from the consumer (missing or ambiguous managers fail closed, never a silent npm
default), and verify the installed package identity afterward. `install` stops at install
and verification — it does not write `package.json#designSystem`, so run `connect`
explicitly afterward. `use` and `upgrade` reconnect the consumer after verifying (`use`
can also run
the usage check and Tailwind setup). A completed package-manager mutation is not rolled
back automatically.

- **Package installed but no config yet:** `npx prism-ds connect [package] --cwd
<consumer-root>` writes only the consumer configuration and one managed section in the
  consumer root `AGENTS.md`; it never installs packages or edits dependencies. The
  configuration lives in `package.json` → `designSystem` by default, or in
  `.design-system/config.json` when the consumer chose that location with `prism-ds
config design-system`; both hold the identical subtree. `connect` keeps whichever
  location is already active and creates no `.design-system/` directory for a project that
  does not use it. `--check` validates; `--dry-run` previews. Read the active
  configuration and the managed section before implementing UI; never hand-edit the
  managed section, and re-run `connect` when the selected package or version changes.
  The managed section preserves the consumer's own AGENTS content outside it. Discovery
  order is explicit `--package`, then the `package.json` field, then an extended
  `.design-system/config.json`, then a legacy root-level `.design-system/config.json`
  (read-only migration path), then one installed `@prism-system/ui-*` dependency. A legacy
  config and generated
  `.design-system/AGENTS.md` are retired by `connect` in the same run.
- **Choosing where the config lives:** `npx prism-ds config [package-json|design-system]
--cwd <consumer-root>` reports the active location, or moves it with one command. Both
  locations are equivalent and hold the identical subtree; `--check` exits non-zero when a
  move is pending, and `--dry-run` writes nothing. Moving never installs packages, never
  edits dependencies, and never changes the selected package or version.
- **Installing without connecting:** `npx prism-ds install <package> [version] --cwd
<consumer-root>` mutates dependencies and verifies the installed identity, but does not
  write `package.json#designSystem`. Run `connect` separately (or use `use`).
- **Selecting or installing a package:** `npx prism-ds use <package> [version] --cwd
<consumer-root>` resolves, installs, verifies, connects, and optionally checks usage and
  configures Tailwind. The target is always explicit; the package is never discovered
  automatically.
- **Upgrading:** `npx prism-ds upgrade <package> <exact-version> --cwd <consumer-root>`.
  Always preview first with `--dry-run` and review the reported component
  additions/removals, changed variants/sizes/compound members and effects,
  custom-extension and entrypoint-requirement changes, public export targets,
  metadata, and token-name additions/removals. Names are compared as sets; the manifest
  has no token values, so the diff cannot reveal visual value changes — review package
  docs and rendered screens too. Only after the user has explicitly selected the upgrade,
  run the command for real, re-read the installed manifest, types, and docs, repair call
  sites using only the new public API, then run `check` once (with an explicit `--css`
  path for Tailwind import-order validation).
- **Using a declared system extension:** import it only from its entrypoint declared in
  `manifest.extensions`, never from the package root. Its requirements belong to that
  entry: select it explicitly with `--with-entry <name|entrypoint|consumer-file>` on
  `install`/`use`/`upgrade`, pass `--peer name@exact-version` for a missing peer with a
  non-exact declared range, and validate offline with `check --entry <...>` or
  `doctor --entry <...>`. A missing peer of an unused extension is not a product failure.
- **Reading results:** add `--json` to any command for one JSON object. Decide by
  `outcome.code`, not by the text: `ok`, `failed`, `usage`, `confirmation-required` (a valid
  plan, nothing changed), `unavailable` (registry unreachable, retry later), or `partial`
  (a change started and did not finish; run `recover` first). `outcome.nextSteps` are
  suggestions: a step that changes the project still needs the user's explicit intent. Add
  `--diff` to a dry run to show the user the exact file changes. An older `prism-ds` has no
  `outcome`; there, read `ok` and `failures`.
- **Finding a component, icon, or token:** `npx prism-ds components --cwd <consumer-root>
--search "<words>" --available` lists only shipped matches; `icons` accepts the same options
  and `tokens` accepts `--search`. The list also shows the components this project added
  itself. When the web and the React Native package of one system are installed, add
  `--platform native` for the native one.
- **Starting a screen from a recipe:** before building a common screen (sign-in, settings, a
  data table) from zero, look at `npx prism-ds recipes --cwd <consumer-root> --available`,
  then `npx prism-ds recipes <id> --cwd <consumer-root>`. A recipe is source to copy: replace
  its texts, connect the product's data, and keep its loading, empty, and error states.
  Recipes come from `@prism-system/recipes`, when installed, and from the project itself. An
  older `prism-ds` has no such command.
- **React Native:** a system's native package is named `@prism-system/ui-<id>-native` and has
  its own manifest. It has no CSS and no Tailwind bridge: read tokens through
  `usePrismTheme()`, and never import the web package in a native app or the reverse. Setup and
  checks of an Expo app are in the [React Native reference](react-native.md).
- **Adding a component the system does not have:** first check the list above and compose
  existing components if they are enough. When the product needs a component of its own and
  the user asked for it, preview with `npx prism-ds components create <Name> --cwd
<consumer-root> --summary "<what it is for>" --dry-run`, then run it without `--dry-run`. It
  writes a working starter that uses the system's tokens and declares it in
  `prism.components.json`. Replace the placeholder content, keep every color, size, and
  radius on `--prism-*` variables (web) or `usePrismTheme()` (native), and finish with
  `npx prism-ds components check --cwd <consumer-root>`. An older `prism-ds` has no such
  command; there, keep the component in the product and compose it from the system.
- **Discovery:** `search` and `info` are explicit network, read-only. Use them to ground
  options; they never write or install.

## Switch systems and remove an unused package

Changing the selected system is a dependency mutation with the same explicit-intent rule as
install/upgrade, and it works from the installed and target public manifests only — no
source checkout. The `switch-design-system` skill owns the full migration process.

- **Preview:** `npx prism-ds switch <target> [version] --cwd <consumer-root> --dry-run`
  resolves and validates the target release, compares the installed and target public
  manifests, and reports the plan without spawning a package manager or writing anything.
  Review component additions/removals, changed variants/sizes/compound members, extension
  and entrypoint-requirement changes, public export targets, and token-name
  additions/removals. Names are compared as sets; token values are absent from the
  manifest, so the diff cannot reveal visual value changes — review the target's docs and
  rendered screens too. Declared target extensions detected as literally imported are
  automatically included in peer planning (deduplicated by name; compatibility already
  proved the target declares the same name and entrypoint) and reported as auto-selected
  entries; only literally detected usage counts, so installed-but-unused extensions and
  arbitrary entry files are never selected. Scanner coverage is bounded to declared
  manifest metadata, literal import/require specifiers, and the explicit CSS file;
  dynamically composed imports, runtime lookups, and unnamed CSS files are not scanned.
- **Apply:** `npx prism-ds switch <target> [version] --cwd <consumer-root> --yes
[--css <file>] [--with-entry <value>] [--peer <name@version>]` only after the user has
  confirmed the reviewed target and resolved every reported blocker. Missing target
  support for an actively used component, variant, size, compound member, extension, or
  token name blocks the switch; dynamic or unsupported usage stays unverified, never
  compatible. Review the auto-selected entries and the required peer changes before
  approving. `--with-entry` explicitly adds entries beyond detected usage, and
  `--peer name@exact-version` resolves a missing peer with a non-exact declared range (a
  satisfying installed peer is retained, an exact declared range is installed at that
  exact version, and selected peers are verified against the declared ranges).
  `--with-entry`/`--peer` can extend or resolve the plan but never bypass a compatibility
  blocker. `--yes` authorizes the mutation; without it the command must not mutate.
  It performs only exact literal replacements it can determine — import specifiers, the
  explicit CSS file, and `package.json#designSystem` — and never rewrites JSX, props,
  component usage, or product UI. The previous package dependency is preserved; do not
  remove it in the same step. A completed package-manager mutation is not rolled back
  automatically.
- **Repair:** re-read the installed target manifest, declarations, README, shipped
  `AGENTS.md`, and the shipped usage document when the manifest declares `docs.usage`;
  repair call sites using only the target public API, then run `check` once (with an
  explicit `--css` file in a Tailwind project).
- **Remove the previous package once unused:** `npx prism-ds remove [package] --cwd
<consumer-root> --dry-run` previews and `--yes` mutates. Remove only after no import,
  CSS import, `designSystem` entry, or build reference needs the package; `remove` never
  edits product source. Removing the only selected system is a separate explicit dependency
  decision, not part of a switch.

`@prism-system/tools` is optional tooling, not a requirement to consume a released
package. Every command above assumes `prism-ds` is already available in the consumer;
without it, keep building from the installed public manifest, declarations, and docs, and
use the consumer's existing build/tests. Installing `@prism-system/tools` is an explicit
dependency change that needs the user's agreement; do not trigger silent downloads. If
the user declines, report the Prism CLI check as skipped, never as passed.

## Prism MCP server

`@prism-system/mcp` offers the same installed facts and checks as `prism-ds` through your
client's tools. When the tools are there, prefer them for reading; do not run the CLI for the
same answer again. When they are absent, use the CLI or the installed files, and do not add a
server to the user's client unasked.

- Start with `project_status`. It names the project folder that the other tools take.
- Before writing UI: `list_recipes`, `list_components`, then `get_component` for each
  component you use. After it: `check_project`, which replaces `prism-ds check`.
- `preview_change` never changes anything. `apply_change` exists only when the user started
  the server with `--allow`, and the client asks the user to confirm the plan. Show the plan
  first. If the user declines or the client cannot ask, stop and give the terminal command
  from the answer; do not make the same change another way.

## Contract and version rules

- Use the exact installed release only: imports, docs, the `designSystem` field, and
  manifest must describe the same package and exact version.
- Current shipped web manifests are `schemaVersion: 5` with numeric `contractVersion: 4`; a
  native one has `platform: "native"` and its own `schemaVersion: 1`;
  readers built for schema 4 or older must be upgraded in lockstep, and an older
  `prism-ds` cannot read a schema-5 manifest.
- Contract availability is only the presence of a key in `manifest.components`;
  custom extensions are available only as declared in `manifest.extensions`;
  `capabilities.categories` is canonical category membership, not availability.
- Icons are optional and separate from components: availability is the real
  `publicApi["./icons"]` list of canonical `${Name}Icon` exports. A system without the
  `./icons` entrypoint ships no icons; never assume the fifty core names are importable.
  Discover with `prism-ds icons [name]`, import only from the declared icon entrypoint,
  and treat missing icons as a switch compatibility blocker.
- If the installed package, `designSystem` field, manifest, and declarations disagree,
  fail closed, report the inconsistency, and do not patch the package or assume the
  conflicting capability works.
