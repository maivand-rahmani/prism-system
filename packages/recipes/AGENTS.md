# AGENTS.md — @prism-system/recipes

Package-local instructions. Read the repository root `AGENTS.md` first.

## A recipe

```text
recipes/<id>/
├── recipe.json          # title, category, states, promises, and checks that really ran
├── example-data.ts      # optional: sample data shared by both platforms, without platform imports
├── web/<id>.tsx         # the source people copy; exports a component named after the id
├── web/<id>.module.css  # layout only, when the components are not enough
└── web/example.tsx      # sample data for every state in English and Dari
```

`native/` holds the React Native form of the same files. A platform folder exists only when
the recipe works there.

## Rules

- Import the design system only as `prism:system` and `prism:system/icons`, by name.
- Components, icons, packages, and files in the index come from the imports. Never write them
  by hand: run `pnpm --filter @prism-system/recipes build` and commit `recipes.json`.
- The stylesheet places things. `scripts/css-rules.mjs` refuses fonts, shadows, radii, literal
  colors, literal spacing, and variables of one system.
- The source owns no data, route, or request. Take data and callbacks through props.
- Every visible word is in the `labels` object.
- Prefer required components. An optional component or an icon makes the recipe unavailable in
  systems without it, so use one only when the screen needs it.
- Native layout uses `usePrismTheme()` for spacing and never sets a color or a type style.
- `example.tsx` may use only what the source already uses.
- Add a scenario to `quality/tests/recipes-behavior.spec.ts` for every promise in
  `accessibility`, and list a check in `verified` only after it ran.

## Checks

```bash
pnpm --filter @prism-system/recipes build       # index, source modules, live examples
pnpm --filter @prism-system/recipes typecheck   # every recipe with every matching system
node --test packages/recipes/test/*.test.mjs    # index, source, server render, refusals
pnpm --filter @prism-system/recipes test:native # native recipes on React Native's JavaScript
pnpm quality:recipes                            # built Showcase in a real browser
```
