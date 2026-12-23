/**
 * The Prism MCP server: tools over one workspace, without a transport.
 *
 * The list of tools depends on how the server was started. Without `allow` there
 * is no tool that changes a project, so a client never has to decide about one.
 */

import { readFileSync } from "node:fs";

import { CLIENT_CAPABILITIES_META_KEY, McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

import { APPLY_TOOL, PREVIEW_TOOL, createChanges } from "./changes.mjs";
import { READING_TOOLS } from "./reading.mjs";

export const SERVER_VERSION = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
).version;

const INSTRUCTIONS = [
  "Prism design systems, read from the packages this project has installed.",
  "Call project_status first. Use only components, icons, and tokens that these tools report",
  "as available: another version or another system may differ. Before building a screen, look",
  "at list_recipes. After changing the interface, call check_project.",
  "Colors, type, spacing, and shadows belong to the design system: never write literal ones.",
].join(" ");

/**
 * Whether the client can put a form in front of a person. Clients of the 2026
 * protocol say so with every request, older ones once at the start.
 */
function canAsk(server, { mcpReq }) {
  const capabilities =
    mcpReq.envelope?.[CLIENT_CAPABILITIES_META_KEY] ?? server.server.getClientCapabilities();
  const elicitation = capabilities?.elicitation;
  // An empty object is how clients of the first elicitation revision declare forms.
  return elicitation !== undefined && (elicitation.form !== undefined || !elicitation.url);
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true };

/**
 * @param {{ workspace: ReturnType<typeof import("./workspace.mjs").createWorkspace>,
 *   allow?: readonly string[] }} options `allow` names the commands that
 *   `apply_change` may run; none of them by default.
 */
export function createPrismServer({ workspace, allow = [] }) {
  const server = new McpServer(
    { name: "prism", title: "Prism design systems", version: SERVER_VERSION },
    { instructions: INSTRUCTIONS },
  );
  const context = { workspace, allow, version: SERVER_VERSION };
  const changes = createChanges({ workspace, allow });

  const register = ({ name, title, description, input }, annotations, run) =>
    server.registerTool(
      name,
      { title, description, inputSchema: z.strictObject(input), annotations },
      run,
    );
  const inProject = (run) => (args) =>
    run(args, { ...context, ...workspace.openProject(args.project) });

  for (const tool of READING_TOOLS) {
    register(
      tool,
      { ...READ_ONLY, openWorldHint: tool.online === true },
      tool.anyFolder ? (args) => tool.run(args, context) : inProject(tool.run),
    );
  }
  register(
    { ...PREVIEW_TOOL, input: { project: READING_TOOLS[0].input.project, ...PREVIEW_TOOL.input } },
    { ...READ_ONLY, openWorldHint: true },
    inProject(changes.previewChange),
  );
  if (allow.length > 0) {
    register(
      APPLY_TOOL,
      { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
      (args, call) =>
        changes.applyChange(args, {
          canAsk: canAsk(server, call),
          inputResponses: call.mcpReq.inputResponses,
        }),
    );
  }
  return server;
}
