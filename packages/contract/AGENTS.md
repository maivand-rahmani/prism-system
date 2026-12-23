# AGENTS.md — @prism-system/contract

Package-local instructions. Read the repository root `AGENTS.md` first.

## Ownership

This package is the single source for: component names and order, icon names, platform
expectations, shared semantic props, the token source shape and its validation, token
rendering for every platform, the shipped manifest shape and its rules for both platforms, the component-kit and recipe
metadata shapes, and the joined catalog. Do not copy any of these lists or checks into another package.

It must never contain a component (text templates in `src/kit/scaffold.js` are not one), a token value, a hook, or an import of `react-dom`,
`react-native`, CSS, or a Node built-in. Studio runs this code in the browser and Metro
bundles it for phones. `import type` from `react` is allowed in `src/props.ts` only.

## Why the runtime modules are JavaScript

Maintainer scripts under `scripts/` import `packages/contract/src/**/*.js` directly, so
`pnpm ds:manifest` works before any build. Runtime modules are therefore plain JavaScript
checked by TypeScript through JSDoc; type-only modules and barrels are `.ts`. A `.js` module
must not import a `.ts` module at runtime.

## Changing it

- A prop belongs in `src/props.ts` only when it means the same on every platform. The web
  contract proves conformance in `packages/core/src/contracts/shared-props.test.ts`.
- A new component name needs an entry in `components.js` (name, order, summary) and in
  `platforms.js` (native level, with a note when the behavior is adapted).
- A new token needs `src/tokens/source.js` and `schemas/tokens.source.schema.json`; a test
  compares the two.
- The rendered web artifacts are compared byte for byte with the files in each system.

Run `node --test packages/contract/test/*.test.mjs` and `pnpm --filter @prism-system/contract typecheck`.
