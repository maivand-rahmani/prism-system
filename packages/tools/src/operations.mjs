/**
 * The reusable operations behind every `prism-ds` front end.
 *
 * `createPrismOperations({ cwd })` is the facade the TUI already runs on, under a
 * neutral name: read methods, and `preview*`/`execute*` pairs in which execution
 * re-plans, compares the plan with the accepted preview, and refuses on any
 * drift. A front end adds presentation and consent, never business logic:
 *
 *   const prism = createPrismOperations({ cwd });
 *   const preview = await prism.previewMutation({ kind: "connect" });
 *   collectFileDiffs(preview.plannedChanges);            // what would change
 *   const result = await prism.executeMutation({ kind: "connect" }, preview);
 *   prism.describeOutcome("connect", result);            // code and next steps
 *
 * Reading what a project can build with, and adding to it, works the same way:
 *
 *   prism.readCatalog();                       // systems, components, recipes
 *   const preview = await prism.previewComponent({ name: "HabitRing", summary });
 *   await prism.createComponent(preview);      // the previewed files, or nothing
 *
 * Package-manager output is captured, never printed, so a caller may own stdout
 * (a JSON or MCP stdio stream). `COMMANDS` says which operations are read-only.
 */

export {
  PROJECT_STATES,
  TUI_ACTION_KINDS as PRISM_ACTION_KINDS,
  createTuiOperations as createPrismOperations,
} from "./tui-operations.mjs";
