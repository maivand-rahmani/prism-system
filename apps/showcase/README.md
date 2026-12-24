# Showcase

The Showcase is the component laboratory for the registered Maivand design systems. It
renders one active system at a time and switches between registered systems while the
interface composition stays fixed, so visual differences are attributable to the design
system.

- **Routes:** `/` opens the first registered system; `/showcase/<id>` opens a specific
  one (for example `/showcase/system-a`) and is the live catalog route referenced by the
  shared consumer documentation. `/showcase/<id>/icons` opens the same system with the
  Icons tab active.
- **Component pages:** `/showcase/<id>/components/<Name>` shows one component with its
  states, platforms, import, tokens it reads, and the recipes that use it. A project component
  uses `<kit>.<Name>`. The pages come from the shared catalog, so a new contract or kit
  component needs no page code.
- **Studio:** `/studio` edits a draft of a system's `tokens.source.json`. See below.
- **Recipes:** `/recipes` lists the screens from `@prism-system/recipes` and from example kits;
  `/recipes/<id>` shows one live in any system, state, width, and language, with its code and
  exact requirements. When a system lacks a part, the page names it instead of guessing.
- **Foundations:** rendered from the active package's exported tokens
  (`<package>/tokens`), not from app-hardcoded values.
- **Components:** every specimen is resolved from the active package's public API. The
  app owns only layout, placement, and reference scenarios; it never restyles, copies, or
  reimplements package components.
- **Frame:** components, recipes, and Studio share one frame: a slim top bar, a rail, and the
  work beside it (`app/showcase-ui/header.tsx`). The frame is always System A; the chosen
  system colors only the specimens, the framed canvas, and the recipe screens.
- **Icons:** the Icons tab reads real availability from the active manifest's
  `publicApi["./icons"]` and loads the declared `./icons` entrypoint lazily through the
  generated `app/icon-loaders.ts`. A system without an icon entrypoint shows a neutral
  empty state. Icon drawing, color, stroke, and motion remain package-owned.
- **Generated wiring:** `app/registry.ts`, the stylesheet import block in
  `app/layout.tsx`, `package.json` dependencies, the `transpilePackages` block in
  `next.config.mjs`, and `app/extension-loaders.ts`/`app/icon-loaders.ts` are tool-owned.
  `pnpm ds:register <id>` regenerates them from `config/design-systems.json`; do not edit
  those parts by hand. `app/showcase.tsx`, `app/showcase.css`, `app/showcase-ui/`,
  `app/studio/`, and the page routes are app-owned.
- **Navigation:** `app/app-nav.tsx` holds the one list of sections that every header renders.

## Studio

Studio changes the look of a system without a second format: a draft is a
`tokens.source.json`, and `@prism-system/contract/tokens` validates, resolves, and renders it
in the browser exactly as the repository scripts do.

- **Drafts stay in this browser** (`localStorage`). Studio never writes to the repository;
  Export downloads the file, and applying it is a separate step.
- **Preview** is `/studio/preview` in a frame. It loads the real packages and writes the draft
  into the rules that `tokens.css` occupies, so everything else in a package's stylesheet still
  applies. A token that the package overrides in its own CSS is marked **Limited**.
- **Reach** of a token is read from the loaded CSS by following `var()`, project components
  included. Nothing lists it by hand.
- **Density, roundness, and pace** scale existing tokens. They add no token.
- **A new system** starts from `templates/design-system`. `scripts/prepare-starter.mjs`
  generates that package into the git-ignored `.generated/` before `dev`, `build`, and
  `typecheck`, so the preview uses the current template.
- **React Native:** Studio shows the converted native tokens and names what a native package
  lacks. The preview itself is web only. Export offers the native package of a system that has
  none.

Apply an exported file from the repository root:

```bash
# an existing system: replace packages/<id>/tokens.source.json, then
pnpm ds:manifest <id> --write       # rewrites the web and React Native tokens
pnpm build && pnpm ds:check <id>

# a new system; leave out --platforms for a web package alone
pnpm ds:create <id> --name "<Name>" --platforms web,native --tokens <file>

# React Native for a system that has only a web package
pnpm ds:create <id> --platforms native
```

The Showcase is not a product: it has no business logic, data, or routing beyond the
system catalog.

Run it from the workspace with `pnpm --filter @prism-system/showcase dev`.
