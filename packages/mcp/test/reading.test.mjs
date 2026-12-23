/** The read-only tools, asked over stdio about real installed packages. */

import assert from "node:assert/strict";
import { cpSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  PACKAGES,
  addHabitKit,
  connect,
  createProject,
  installPackages,
  manifestOf,
  readJson,
  temporaryFolder,
  write,
} from "./fixture.mjs";

const names = (entries) => entries.map(({ name }) => name);

for (const era of ["legacy", "auto"]) {
  test(`a server without --allow offers only read-only tools (${era})`, async (t) => {
    const { client } = await connect(t, createProject(t), { era });
    assert.equal(client.getProtocolEra(), era === "auto" ? "modern" : "legacy");
    const { tools } = await client.listTools();
    assert.ok(tools.length >= 11);
    assert.deepEqual(
      tools.filter(({ annotations }) => annotations.readOnlyHint !== true),
      [],
    );
    assert.ok(tools.every(({ title, description }) => title && description));
  });
}

test("components are the ones in the installed manifest, and absent ones say so", async (t) => {
  const { call } = await connect(t, createProject(t, ["system-b"]));
  const manifest = manifestOf("system-b");
  const { data } = await call("list_components", { available: true });
  assert.deepEqual(names(data.components), Object.keys(manifest.components));
  assert.deepEqual(names(data.extensions).sort(), Object.keys(manifest.extensions).sort());

  const missing = await call("get_component", { name: "Grid" });
  assert.equal(missing.data.component.available, false);
  assert.deepEqual(missing.data.contract.installedIn, []);

  const native = await call("list_components", { platform: "native" });
  assert.equal(native.isError, true);
  assert.match(native.data.failures[0], /has no native package of the same system/);
});

test("one component comes with the prop types of the installed contract", async (t) => {
  const { call } = await connect(t, createProject(t, ["system-plr", "system-plr-native"]));
  const web = await call("get_component", { name: "Button" });
  assert.match(web.blocks[0], /@prism-system\/ui-core[\s\S]*interface ButtonSharedProps/);
  assert.match(web.blocks[0], /loading\?: boolean/);
  const native = await call("get_component", { name: "Button", platform: "native" });
  assert.match(native.blocks[0], /@prism-system\/native-core[\s\S]*type NativeButtonProps/);

  const document = await call("read_docs", { document: web.data.documents[0] });
  assert.match(document.blocks[0], /# Plan Like Rahmani components/);

  const typo = await call("get_component", { name: "Buton" });
  assert.equal(typo.isError, true);
  assert.match(typo.data.failures[0], /Did you mean "Button"/);
});

test("components and recipes of the project itself stand beside the shipped ones", async (t) => {
  const root = createProject(t);
  addHabitKit(root);
  const { call } = await connect(t, root);
  const status = await call("project_status");
  assert.deepEqual(status.data.projectComponents, ["WeekStreak"]);

  const { data } = await call("get_component", { name: "WeekStreak" });
  assert.equal(data.component.from, "this project");
  assert.deepEqual(data.compatibility[0].status, "ready");
  const docs = await call("read_docs", { document: data.documents[0] });
  assert.match(docs.blocks[0], /WeekStreak/);

  const recipe = await call("get_recipe", { id: "habit-week" });
  assert.equal(recipe.data.from, "this project");
});

test("a recipe arrives with imports of the installed system", async (t) => {
  const { call } = await connect(t, createProject(t));
  const { data, blocks } = await call("get_recipe", { id: "sign-in" });
  assert.equal(blocks.length, data.target.files.length);
  assert.match(blocks[0], /from "@prism-system\/ui-system-plr"/);
  assert.ok(blocks.every((text) => !text.includes("prism:system")));

  const native = await call("get_recipe", { id: "sign-in", platform: "native" });
  assert.equal(native.isError, true);
});

test("a recipe names the parts that another system does not have", async (t) => {
  const { call } = await connect(t, createProject(t, ["system-b", "recipes"]));
  const { data } = await call("list_recipes");
  const unavailable = data.recipes.filter(({ available }) => !available);
  assert.ok(unavailable.length > 0);
  for (const { compatibility } of unavailable) assert.ok(compatibility[0].missing.length > 0);
});

test("icons and tokens are filtered by the same words as in the CLI", async (t) => {
  const { call } = await connect(t, createProject(t));
  const icons = await call("list_icons", { search: "arrow left" });
  assert.deepEqual(
    icons.data.icons.map((icon) => icon.export),
    ["ArrowLeftIcon"],
  );
  const overview = await call("list_tokens");
  assert.equal(typeof overview.data.groups[0].tokens[0], "string");
  const radius = await call("list_tokens", { group: "radius" });
  assert.ok(radius.data.groups[0].tokens.every(({ cssVariable }) => cssVariable.startsWith("--")));
});

test("a check reports literal styles with their place", async (t) => {
  const root = createProject(t);
  write(root, "src/bad.tsx", 'export const Bad = () => <p style={{ color: "#ff0000" }}>x</p>;\n');
  const { call } = await connect(t, root);
  const { data } = await call("check_project");
  assert.equal(data.healthy, false);
  assert.ok(data.findings.some(({ file }) => file.endsWith("bad.tsx")));
  assert.ok(data.repairs.some(({ id }) => id === "connect"));
});

test("a workspace shows its projects, and every tool can work in one of them", async (t) => {
  const workspace = temporaryFolder(t);
  write(workspace, "package.json", { name: "workspace", private: true });
  installPackages(join(workspace, "apps", "web"), ["system-a"]);
  installPackages(join(workspace, "apps", "admin"), ["system-b"]);
  write(workspace, "apps/api/package.json", { name: "api" });
  const { call } = await connect(t, workspace);
  const { data } = await call("project_status");
  assert.equal(data.status, "empty");
  assert.deepEqual(
    data.projects.map(({ project }) => project),
    ["apps/admin", "apps/web"],
  );
  const inside = await call("list_components", { project: "apps/web" });
  assert.equal(inside.data.package, "@prism-system/ui-system-a");
});

test("from the root of a monorepo each app's own package answers for its platform", async (t) => {
  const root = temporaryFolder(t);
  installPackages(join(root, "apps/web"), ["system-plr"]);
  installPackages(join(root, "apps/mobile"), ["system-plr-native"]);
  const { package: name, version } = manifestOf("system-plr");
  write(root, "pnpm-workspace.yaml", 'packages:\n  - "apps/*"\n');
  write(root, "package.json", {
    name: "acme",
    private: true,
    designSystem: { schemaVersion: 1, package: name, version, strict: true },
  });
  write(root, "apps/web/src/hero.tsx", "export { Hero };\nconst Hero = () => null;\n");
  write(
    root,
    "apps/mobile/src/row.tsx",
    "export const row = <View style={[{ padding: 12 }]} />;\n",
  );
  const { call } = await connect(t, root);

  assert.equal((await call("list_components")).data.package, name);
  const native = await call("list_components", { platform: "native" });
  assert.equal(native.data.package, `${name}-native`);
  const { data } = await call("check_project");
  assert.equal(data.healthy, true, JSON.stringify(data));
  const platforms = data.checks.find(({ id }) => id === "platforms");
  assert.equal(platforms.status, "passed");
});

test("nothing outside the workspace can be named", async (t) => {
  const workspace = temporaryFolder(t);
  installPackages(join(workspace, "inside"), ["system-a"]);
  installPackages(join(workspace, "outside"), ["system-a"]);
  symlinkSync(join(workspace, "outside"), join(workspace, "inside", "link"), "junction");
  const { call } = await connect(t, join(workspace, "inside"));
  for (const project of ["..", "../outside", "link"]) {
    const answer = await call("list_components", { project });
    assert.equal(answer.isError, true, project);
    assert.match(answer.message, /outside the workspace/);
  }
  const document = await call("read_docs", {
    document: "@prism-system/ui-system-a/../../../package.json",
  });
  assert.equal(document.isError, true);
  assert.match(document.message, /Unknown document/);
});

test("a package replaced while the server runs is read again, and refused when too old", async (t) => {
  const root = createProject(t, ["system-a"]);
  const { call } = await connect(t, root);
  assert.equal((await call("list_components")).isError, false);

  const installed = join(root, "node_modules", "@prism-system", "ui-system-a");
  rmSync(installed);
  for (const file of ["package.json", "design-system.json"]) {
    cpSync(join(PACKAGES, "system-a", file), join(installed, file));
  }
  const manifest = readJson(join(installed, "design-system.json"));
  write(installed, "design-system.json", { ...manifest, schemaVersion: 4 });
  const answer = await call("list_components");
  assert.equal(answer.isError, true);
  assert.match(answer.data.failures[0], /schemaVersion 4 must be 5/);

  const status = await call("project_status");
  assert.equal(status.isError, false);
  assert.equal(status.data.status, "error");
});

test("a project without a design system gets directions instead of a catalog", async (t) => {
  const root = temporaryFolder(t);
  write(root, "package.json", { name: "empty", packageManager: "npm@10.9.0" });
  const { call } = await connect(t, root);
  const { data } = await call("project_status");
  assert.equal(data.status, "empty");
  const answer = await call("list_components");
  assert.equal(answer.isError, true);
  assert.ok(answer.data.nextSteps.some(({ command }) => command?.startsWith("prism-ds")));
});
