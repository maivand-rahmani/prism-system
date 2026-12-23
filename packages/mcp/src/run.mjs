/**
 * The `prism-mcp` command line. stdout belongs to the protocol, so everything
 * meant for a person goes to stderr, except `--help` and `--version`, which never
 * start a server.
 */

import { parseArgs } from "node:util";

import { serveStdio } from "@modelcontextprotocol/server/stdio";

import { ALLOWABLE_COMMANDS } from "./changes.mjs";
import { SERVER_VERSION, createPrismServer } from "./server.mjs";
import { createWorkspace } from "./workspace.mjs";

const HELP = `prism-mcp ${SERVER_VERSION}: a Model Context Protocol server for Prism design systems

Usage: prism-mcp [--cwd <workspace>] [--allow <command>]...

  --cwd <workspace>   Folder the server may read. Default: CLAUDE_PROJECT_DIR, or the
                      folder the client starts the server in.
  --allow <command>   Let the agent apply one kind of change after you confirm its exact
                      plan. Repeat it, or separate names with commas. Without it the
                      server is read-only.
                      Commands: ${ALLOWABLE_COMMANDS.join(", ")}
  --version           Print the version.
  --help              Print this text.

The server speaks MCP on stdin and stdout: an MCP client starts it, not a person.
`;

/** Split repeated and comma-separated `--allow` values, and refuse unknown ones. */
function readAllowed(values) {
  const names = values
    .flatMap((value) => value.split(","))
    .map((name) => name.trim().replaceAll(/\s+/g, " "))
    .filter(Boolean);
  const unknown = names.filter((name) => !ALLOWABLE_COMMANDS.includes(name));
  if (unknown.length > 0) {
    throw new Error(
      `--allow does not know ${unknown.map((name) => JSON.stringify(name)).join(", ")}. ` +
        `Use: ${ALLOWABLE_COMMANDS.join(", ")}.`,
    );
  }
  return [...new Set(names)];
}

export function readOptions(argv, env = process.env) {
  const { values } = parseArgs({
    args: argv,
    options: {
      cwd: { type: "string" },
      allow: { type: "string", multiple: true, default: [] },
      help: { type: "boolean", short: "h", default: false },
      version: { type: "boolean", short: "v", default: false },
    },
  });
  const { help, version } = values;
  if (help || version) return { help, version };
  return {
    workspace: createWorkspace(values.cwd ?? (env.CLAUDE_PROJECT_DIR || process.cwd())),
    allow: readAllowed(values.allow),
  };
}

export function runServer(argv) {
  let options;
  try {
    options = readOptions(argv);
  } catch (error) {
    console.error(`prism-mcp: ${error.message}`);
    process.exitCode = 2;
    return null;
  }
  if (options.help || options.version) {
    process.stdout.write(options.help ? HELP : `${SERVER_VERSION}\n`);
    return null;
  }
  const { workspace, allow } = options;
  return serveStdio(() => createPrismServer({ workspace, allow }), {
    onerror: (error) => console.error(`prism-mcp: ${error.message}`),
  });
}
