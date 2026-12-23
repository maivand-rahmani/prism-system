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
- `components`, `icons`, and `tokens` accept `--search`; `components` and `icons` accept
  `--available`. Typos in commands, options, and names get a suggestion.
- `help <command>` and `help --json` describe one command or the whole command catalog.
- A failed package-manager run reports that dependencies may have changed, with the
  manager's own error.
- `check` reports one missing package once instead of failing every dependent check.
- `createPrismOperations`, `describeOutcome`, `COMMANDS`, the catalog filters, and the
  diff helpers are exported, so other front ends reuse the same logic.
