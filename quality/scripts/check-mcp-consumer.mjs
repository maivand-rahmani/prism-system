#!/usr/bin/env node
/**
 * Install the packed MCP server into a clean project and use it the way an agent
 * does: a real MCP client starts the installed `prism-mcp` and talks to it.
 *
 *   node quality/scripts/check-mcp-consumer.mjs [--keep]
 *
 * Both protocol generations are used, because clients still speak both. Changes
 * are confirmed by this script in place of a person. No agent and no model takes
 * part: how one client shows the question is checked by hand.
 *
 * Network: one `npm install --ignore-scripts`, the npm registry for a published
 * design system, and one `npm install` that the server runs itself.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

import { runCommand } from "../../scripts/check-custom-components.mjs";
import { assert, assertSucceeded, createReport, npmInstall, write } from "../lib/consumer.mjs";
import {
  ROOT,
  createRunDirectory,
  packTooling,
  packWorkspace,
  readJson,
  removeRunDirectory,
} from "../lib/packed.mjs";

const SYSTEM = "@prism-system/ui-system-plr";
/** A published system without `Grid`, for a switch that must be refused. */
const OTHER_SYSTEM = { package: "system-b", version: "4.0.3" };
const PACKAGES = [
  "@prism-system/contract",
  "@prism-system/ui-core",
  SYSTEM,
  "@prism-system/recipes",
  "@prism-system/tools",
  "@prism-system/mcp",
];
const PAGE = `import { Grid, Text } from "${SYSTEM}";

export const Page = () => (
  <Grid>
    <Text>One</Text>
  </Grid>
);
`;

const keep = process.argv.includes("--keep");
const report = createReport("Clean MCP consumer", "mcp-consumer.md");

function writeConsumer(directory, packages) {
  const { devDependencies } = readJson(join(ROOT, "packages", "recipes", "package.json"));
  const tarballs = Object.fromEntries(
    PACKAGES.map((name) => [name, `file:${packages.get(name).tarball}`]),
  );
  write(join(directory, "package.json"), {
    name: "prism-mcp-consumer",
    version: "1.0.0",
    private: true,
    packageManager: "npm@10.9.0",
    dependencies: {
      ...tarballs,
      react: devDependencies.react,
      "react-dom": devDependencies["react-dom"],
    },
    overrides: Object.fromEntries(PACKAGES.map((name) => [name, `$${name}`])),
  });
  write(join(directory, "src", "page.tsx"), PAGE);
}

async function connect(directory, { mode = "auto", allow = [] } = {}) {
  const client = new Client(
    { name: "prism-quality", version: "1.0.0" },
    { capabilities: { elicitation: { form: {} } }, versionNegotiation: { mode } },
  );
  client.setRequestHandler("elicitation/create", async () => ({
    action: "accept",
    content: { confirm: true },
  }));
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [
        join(directory, "node_modules", "@prism-system", "mcp", "bin", "prism-mcp.mjs"),
        ...allow.flatMap((name) => ["--allow", name]),
      ],
      cwd: directory,
      env: process.env,
    }),
  );
  const ask = async (name, args = {}) => {
    // The server may run npm, so a call can take longer than the usual minute.
    const answer = await client.callTool({ name, arguments: args }, { timeout: 300_000 });
    const text = answer.content.map((block) => block.text).join("\n");
    return { isError: answer.isError === true, text, data: answer.content[0].text };
  };
  /** Ask, require success, and read the JSON object of the answer. */
  const call = async (name, args) => {
    const { isError, text, data } = await ask(name, args);
    assert(!isError, `${name}: ${text}`);
    return JSON.parse(data);
  };
  const change = async (args) => {
    const { plan } = await call("preview_change", args);
    assert(plan, `preview_change returned no plan for ${args.command}`);
    return call("apply_change", { plan });
  };
  return { client, ask, call, change };
}

async function readEverything(directory, mode) {
  const { client, call } = await connect(directory, { mode });
  const manifest = readJson(join(directory, "node_modules", SYSTEM, "design-system.json"));
  const status = await call("project_status");
  assert(status.package === SYSTEM, "project_status names another package");
  assert(status.server.changes === "read-only", "the server must be read-only by default");
  const { components } = await call("list_components", { available: true });
  assert(
    components.length === Object.keys(manifest.components).length,
    "list_components differs from the installed manifest",
  );
  for (const { name } of components) await call("get_component", { name });
  assert((await call("list_icons")).icons.length > 0, "no icons");
  assert((await call("list_tokens")).groups.length > 0, "no tokens");
  const { recipes } = await call("list_recipes", { available: true });
  assert(recipes.length > 0, "no recipes");
  for (const { id } of recipes) await call("get_recipe", { id });
  const { documents } = await call("read_docs");
  for (const document of documents) await call("read_docs", { document });
  await call("check_project");
  await client.close();
}

async function changeProject(directory) {
  const allow = ["connect", "components create", "use"];
  const { client, ask, call, change } = await connect(directory, { allow });
  await change({ command: "connect" });
  await change({
    command: "components create",
    name: "HabitRing",
    summary: "Shows the progress of one habit.",
  });
  assert(existsSync(join(directory, "prism.components.json")), "no component document");
  const cli = join(directory, "node_modules", "@prism-system", "tools", "bin", "prism-ds.mjs");
  assertSucceeded(
    runCommand(process.execPath, [cli, "components", "check", "--cwd", directory], {}),
  );

  const refused = await ask("preview_change", { command: "switch", ...OTHER_SYSTEM });
  assert(refused.isError && refused.text.includes("Grid"), `not refused: ${refused.text}`);

  await change({ command: "use", ...OTHER_SYSTEM });
  const status = await call("project_status");
  assert(status.package === "@prism-system/ui-system-b", `still ${status.package}`);
  await client.close();
}

const run = createRunDirectory("mcp");
try {
  const packages = new Map([...packWorkspace(run), ...packTooling(run)]);
  const directory = join(run, "consumer");
  writeConsumer(directory, packages);
  assertSucceeded(npmInstall(directory));
  await report.check("every read-only tool answers (2026 protocol)", () =>
    readEverything(directory, "auto"),
  );
  await report.check("every read-only tool answers (2025 protocol)", () =>
    readEverything(directory, "legacy"),
  );
  await report.check("changes: applied after a yes, refused when a component is missing", () =>
    changeProject(directory),
  );
  report.notChecked("how a real agent client shows the confirmation");
} finally {
  report.finish();
  if (!keep) removeRunDirectory(run);
}
