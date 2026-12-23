---
"@prism-system/tools": minor
---

Predictable results for people, CI, and agents.

- Every command accepts `--json` and prints exactly one JSON object, on failure too.
  npm/pnpm output is captured, so it no longer corrupts JSON or draws over the TUI.
- Each result carries an `outcome` with a stable code, the exit code, and the next steps
  to run. **Exit codes are now specific:** `2` wrong usage, `3` confirmation required,
  `4` registry unavailable, `5` a change started and did not finish; `1` stays for every
  other failure. Scripts that compare with exactly `1` should test for non-zero.
- `--diff` shows a unified diff of every file a dry run or a change touches.
- **Your own components:** `components create <Name>` adds a component that takes its values
  from the installed system and declares it in `prism.components.json`; `components check`
  verifies the document, the sources, and the compatibility with the installed packages.
  `components`, `check`, and the managed `AGENTS.md` section include them. In the TUI,
  `a` on the Components tab lists them and `n` creates one after a review of its files.
- **React Native:** native packages (`@prism-system/ui-<id>-native`) work with every command.
  `--platform web|native` chooses one when both are installed, which now counts as one
  system; `check` compares the pair, and `check-usage` reports literal colors, type sizes,
  radii, and shadows in native source instead of web style rules. `switch` refuses a package
  of the other platform.
- **Monorepos:** the packages of a pnpm, npm, or Yarn workspace count as parts of the project.
  The root finds a native package that only the mobile app declares, and `check-usage` judges
  each app by the package it uses.
- `check-usage` no longer fails on `export { X };`, an export that names no module.
- `recipes`, and a Recipes tab in the TUI, list the recipes of `@prism-system/recipes` and
  the project's own ones from its `recipes.json`, with what each one needs and whether the
  installed system has it.
- Shared names and the manifest rules come from `@prism-system/contract`, a new runtime
  dependency. An extension whose `docs` or `example` is not a `./` path is now refused, as
  the manifest schema already said.
- `components`, `icons`, and `tokens` accept `--search`; `components` and `icons` accept
  `--available`. Typos in commands, options, and names get a suggestion.
- `help <command>` and `help --json` describe one command or the whole command catalog.
- TUI: `?` lists the keys of a screen, `m` opens Manage on every tab, catalog filters
  search the whole catalog and preview matches while typing, file previews show changed
  lines, an empty project names what would block an install, and a failed check opens its
  repairs with `f`.
- TUI fixes: Esc now works on Manage, details, and catalog screens (it was swallowed there),
  pasted text reaches inputs, a check shows its failures first and above the fold, and the
  connected home fits an 80x24 terminal.
- Closing a pipe early, as in `prism-ds recipes | head`, no longer crashes the command.
- `recover` names a missing package file as the cause and suggests the exact reinstall.
- A failed package-manager run reports that dependencies may have changed, with the
  manager's own error.
- `check` reports one missing package once instead of failing every dependent check.
- `createPrismOperations`, `describeOutcome`, `COMMANDS`, the catalog filters, and the
  diff helpers are exported, so other front ends reuse the same logic.
