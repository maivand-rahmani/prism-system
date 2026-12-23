/**
 * A monorepo configures its design system at the root, while the web app and the
 * mobile app each declare and install only the package of their own platform.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  checkDesignSystem,
  checkUsage,
  collectDoctorReport,
  collectRecoveryReport,
  connectDesignSystem,
  listDesignSystemComponents,
  listDesignSystemIcons,
  listDesignSystemTokens,
  listProjectRecipes,
  readProjectCatalog,
} from "../src/index.mjs";
import { listWorkspaces } from "../src/workspaces.mjs";
import { installSystem, runBin, temporaryDirectory } from "./consumer-fixture.mjs";
import { NATIVE, SHIPPED_RECIPES, SYSTEM_A, WEB, writeFile } from "./platform-fixture.mjs";

const PNPM = 'packages:\n  - "apps/*" # the products\n  - packages/**\n  - "!packages/old"\n';
const configuration = {
  schemaVersion: 1,
  package: WEB.package,
  version: WEB.version,
  strict: true,
};

function writePackage(root, folder, fields) {
  writeFile(root, join(folder, "package.json"), JSON.stringify({ version: "0.0.0", ...fields }));
}

/** `hoisted` also links the web package at the root, as `publicHoistPattern` does. */
function createMonorepo(t, { hoisted = true, npm = false, configured = true } = {}) {
  const root = temporaryDirectory(t);
  writePackage(root, ".", {
    name: "acme",
    private: true,
    packageManager: npm ? "npm@10.0.0" : "pnpm@10.0.0",
    ...(npm ? { workspaces: { packages: ["./apps/*"] } } : {}),
    ...(configured ? { designSystem: configuration } : {}),
  });
  if (!npm) writeFile(root, "pnpm-workspace.yaml", PNPM);
  writePackage(root, "apps/web", {
    name: "web",
    dependencies: { [WEB.package]: WEB.version },
  });
  writePackage(root, "apps/mobile", {
    name: "mobile",
    dependencies: { [NATIVE.package]: NATIVE.version, "react-native": "0.88.2" },
  });
  installSystem(join(root, "apps/web"), WEB);
  installSystem(join(root, "apps/mobile"), NATIVE);
  if (hoisted) installSystem(root, WEB);
  return root;
}

const statusOf = (report, id) => report.checks.find((check) => check.id === id);

test("the workspaces of pnpm, npm, and a plain project", (t) => {
  const root = createMonorepo(t);
  writePackage(root, "packages/kit/core", { name: "kit-core" });
  writePackage(root, "packages/old", { name: "old" });
  writePackage(root, "apps/web/node_modules/x", { name: "x" });
  writePackage(root, "tools/cli", { name: "not-a-member" });
  assert.deepEqual(
    listWorkspaces(root).map(({ path }) => path),
    ["apps/mobile", "apps/web", "packages/kit/core"],
  );
  writeFile(root, "pnpm-workspace.yaml", "packages: ['apps/web', \"tools/*\"]\ncatalog: {}\n");
  assert.deepEqual(
    listWorkspaces(root).map(({ name }) => name),
    ["web", "not-a-member"],
  );
  assert.equal(listWorkspaces(createMonorepo(t, { npm: true })).length, 2);
  assert.deepEqual(listWorkspaces(join(root, "apps/web")), []);
});

for (const options of [{}, { hoisted: false }, { npm: true }, { configured: false }]) {
  test(`check finds the package of each app ${JSON.stringify(options)}`, (t) => {
    const root = createMonorepo(t, options);
    if (options.configured === false) {
      assert.equal(
        collectRecoveryReport({ cwd: root }).diagnosis.selection.packageName,
        WEB.package,
      );
    } else {
      const report = checkDesignSystem({ cwd: root });
      assert.deepEqual(
        report.checks.filter(({ status }) => status === "failed"),
        [],
      );
      const { status, detail } = statusOf(report, "platforms");
      assert.equal(status, "passed");
      assert.ok(detail.includes(WEB.package) && detail.includes(NATIVE.package), detail);
      assert.equal(collectDoctorReport({ cwd: root }).ok, true);
    }
    assert.equal(listDesignSystemComponents({ cwd: root }).package, WEB.package);
    for (const list of [
      listDesignSystemComponents,
      listDesignSystemIcons,
      listDesignSystemTokens,
    ]) {
      assert.equal(list({ cwd: root, platform: "native" }).package, NATIVE.package);
    }
    const [system] = readProjectCatalog({ cwd: root }).catalog.systems;
    assert.deepEqual(Object.keys(system.packages).sort(), ["native", "web"]);
  });
}

test("apps with different systems leave the root without one", (t) => {
  const root = createMonorepo(t, { configured: false, hoisted: false });
  writePackage(root, "apps/admin", {
    name: "admin",
    dependencies: { [SYSTEM_A.package]: "1.0.0" },
  });
  assert.throws(() => listDesignSystemComponents({ cwd: root }), /No supported @prism-system/);
  assert.equal(listDesignSystemComponents({ cwd: join(root, "apps/web") }).package, WEB.package);
});

test("each file is judged by the platform of its workspace", (t) => {
  const root = createMonorepo(t);
  const row = "export const row = <View style={[{ padding: 12 }]} />;\n";
  writeFile(root, "apps/web/src/row.tsx", row);
  // No React Native import and no suffix: only the workspace says that it is native.
  writeFile(root, "apps/mobile/src/row.tsx", row);
  writeFile(root, "apps/mobile/src/card.tsx", "export const card = { borderRadius: 12 };\n");
  writeFile(root, "packages/shared/src/row.native.tsx", row);
  const { findings } = checkUsage({ cwd: root });
  assert.deepEqual(
    findings.map(({ file, ruleId }) => [file, ruleId]),
    [["apps/web/src/row.tsx", "no-style-expression"]],
  );

  writeFile(
    root,
    "apps/mobile/src/bad.tsx",
    'const s = StyleSheet.create({ a: { color: "#fff" } });\n',
  );
  assert.deepEqual(
    checkUsage({ cwd: root }).findings.map(({ file, ruleId }) => [file, ruleId]),
    [
      ["apps/mobile/src/bad.tsx", "no-arbitrary-color"],
      ["apps/web/src/row.tsx", "no-style-expression"],
    ],
  );
});

test("a native package that an app declares and did not install is named", (t) => {
  const root = createMonorepo(t);
  writePackage(root, "apps/tablet", {
    name: "tablet",
    dependencies: { [NATIVE.package]: NATIVE.version },
  });
  writePackage(root, "apps/mobile", { name: "mobile" });
  const { status, detail } = statusOf(checkDesignSystem({ cwd: root }), "platforms");
  assert.equal(status, "failed");
  assert.match(detail, /is not installed at .*apps.tablet/);
});

test("recipes that one app declares are found from the root", async (t) => {
  const root = createMonorepo(t);
  writePackage(root, "apps/web", {
    name: "web",
    dependencies: { [WEB.package]: WEB.version, "@prism-system/recipes": "0.0.0" },
  });
  const folder = "apps/web/node_modules/@prism-system/recipes";
  writePackage(root, folder, { name: "@prism-system/recipes" });
  writeFile(root, `${folder}/recipes.json`, JSON.stringify(SHIPPED_RECIPES));
  const result = listProjectRecipes({ cwd: root });
  assert.equal(result.counts.available, SHIPPED_RECIPES.recipes.length);
  assert.equal(result.recipes[0].directory, folder);
  const run = await runBin(["components", "--platform", "native", "--cwd", root, "--json"]);
  assert.equal(JSON.parse(run.stdout).package, NATIVE.package);
});

test("connect at the root writes the rules of both platforms", (t) => {
  const root = createMonorepo(t);
  assert.equal(connectDesignSystem({ cwd: root }).ok, true);
  assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), new RegExp(NATIVE.package));
});
