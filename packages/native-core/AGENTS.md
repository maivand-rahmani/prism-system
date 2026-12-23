# AGENTS.md — @prism-system/native-core

Package-local instructions. Read the repository root `AGENTS.md` first.

- This package owns the native component contracts and the theme runtime. It never contains
  a styled component, a token value, or an import of `react-dom`, CSS, Radix, or a web package.
- Shared semantic props come from `@prism-system/contract`. A native contract adds only
  React Native props and may accept layout keys through `LayoutStyle`; colors and typography
  come from tokens.
- Component names and their native expectations live in `@prism-system/contract`
  (`platforms.js`). `src/contract/components.test.ts` proves that the two agree.
- `src/behavior` holds unstyled behavior that more than one component or a project-owned
  component needs. It never decides a color, a size, or a text.
- Every value a component draws with comes from `usePrismTheme()`.
