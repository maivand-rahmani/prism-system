# AGENTS.md — @prism-system/ui-system-plr-native

Package-local instructions. Read the repository root `AGENTS.md` first.

- `src/tokens/index.ts`, `src/version.ts`, and `design-system.json` are generated. Change
  `packages/system-plr/tokens.source.json` and run `pnpm ds:manifest system-plr --write`.
- A component is declared in `design-system.source.json` and in `src/design-system.ts` only
  when it works. `verified` lists only environments in which it really ran.
- Components implement the contracts of `@prism-system/native-core` and read every value
  from `usePrismTheme()`.
