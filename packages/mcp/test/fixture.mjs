/**
 * A temporary project with the real packages of this repository installed, and a
 * real MCP client connected to the `prism-mcp` executable over stdio.
 */

import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

export const PACKAGES = fileURLToPath(new URL("../../", import.meta.url));
export const EXECUTABLE = fileURLToPath(new URL("../bin/prism-mcp.mjs", import.meta.url));
const HABIT_KIT = join(PACKAGES, "..", "examples", "habit-kit");

export const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
export const manifestOf = (folder) => readJson(join(PACKAGES, folder, "design-system.json"));

export function write(root, path, content) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof content === "string" ? content : `${JSON.stringify(content)}\n`);
}

export function temporaryFolder(t) {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "prism-mcp-")));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

/** Install workspace packages the way pnpm does: as links to their folders. */
export function installPackages(root, folders) {
  const dependencies = {};
  for (const folder of folders) {
    const { name, version } = readJson(join(PACKAGES, folder, "package.json"));
    const target = join(root, "node_modules", name);
    mkdirSync(dirname(target), { recursive: true });
    symlinkSync(join(PACKAGES, folder), target, "junction");
    dependencies[name] = version;
  }
  write(root, "package.json", {
    name: "test-project",
    version: "1.0.0",
    private: true,
    packageManager: "npm@10.9.0",
    dependencies,
  });
}

export function createProject(t, folders = ["system-plr", "recipes"]) {
  const root = temporaryFolder(t);
  installPackages(root, folders);
  return root;
}

/** The component and the recipe that the example project owns. */
export function addHabitKit(root) {
  for (const name of ["prism.components.json", "recipes.json", "recipes", "src"]) {
    cpSync(join(HABIT_KIT, name), join(root, name), { recursive: true });
  }
}

/** What a tool answered: the JSON object, and the plain blocks after it. */
function readAnswer({ content, isError = false }) {
  const [first, ...rest] = content.map(({ text }) => text);
  let data = null;
  try {
    data = JSON.parse(first);
  } catch {
    // Errors thrown by a tool are plain sentences.
  }
  return { isError, data, message: first, blocks: rest };
}

/**
 * @param {{ allow?: string[], era?: "auto" | "legacy", onQuestion?: Function | null }} [options]
 *   `onQuestion` answers the confirmation; `null` is a client that cannot ask.
 */
export async function connect(
  t,
  workspace,
  { allow = [], era = "legacy", onQuestion = null } = {},
) {
  const client = new Client(
    { name: "prism-mcp-test", version: "1.0.0" },
    {
      capabilities: onQuestion === null ? {} : { elicitation: { form: {} } },
      versionNegotiation: { mode: era },
    },
  );
  if (onQuestion !== null) {
    client.setRequestHandler("elicitation/create", async ({ params }) => onQuestion(params));
  }
  const args = [EXECUTABLE, "--cwd", workspace, ...allow.flatMap((name) => ["--allow", name])];
  await client.connect(new StdioClientTransport({ command: process.execPath, args }));
  t.after(() => client.close());
  return {
    client,
    call: async (name, args = {}) => readAnswer(await client.callTool({ name, arguments: args })),
  };
}

export const confirm = () => ({ action: "accept", content: { confirm: true } });
