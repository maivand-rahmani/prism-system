/**
 * `@prism-system/mcp` public entry point: the server without a transport, for a
 * host that brings its own. The `prism-mcp` executable serves it over stdio.
 */

export { ALLOWABLE_COMMANDS } from "./changes.mjs";
export { createPrismServer } from "./server.mjs";
export { createWorkspace } from "./workspace.mjs";
