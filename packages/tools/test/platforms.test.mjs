/** One design system on two platforms: reading, checking, and connecting. */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { NATIVE_CORE_COMPONENTS } from "@prism-system/contract";

import { checkDesignSystem } from "../src/check.mjs";
import { buildComponentCatalog, listDesignSystemComponents } from "../src/components.mjs";
import { planConnect } from "../src/consumer.mjs";
import { removeDesignSystem } from "../src/lifecycle.mjs";
import { collectManifestFailures, detectManifestContract } from "../src/manifest.mjs";
import { collectRecoveryReport } from "../src/recovery.mjs";
import { buildInfoResult } from "../src/registry.mjs";
import { planTailwindSetup } from "../src/tailwind-setup.mjs";
import { listDesignSystemTokens } from "../src/tokens.mjs";
import { checkUsage } from "../src/usage.mjs";
import { runBin, startRegistry } from "./consumer-fixture.mjs";
import { repoRoot } from "./manifest-fixture.mjs";
import { NATIVE, WEB, createPlatformConsumer, writeFile } from "./platform-fixture.mjs";

const statusOf = (report, id) => report.checks.find((check) => check.id === id).status;

test("a native manifest is accepted by its own rules and rejected when they are broken", () => {
  assert.equal(detectManifestContract(NATIVE), 4);
  assert.deepEqual(collectManifestFailures(NATIVE), []);
  assert.match(
    collectManifestFailures(NATIVE, { version: "9.9.9" }).join(" "),
    /version .* does not match "9\.9\.9"/,
  );

  const unexported = structuredClone(NATIVE);
  unexported.publicApi["."] = ["Card", "DesignSystem"];
  assert.match(collectManifestFailures(unexported).join(" "), /Button.*not exported/);

  const unknownSchema = { ...NATIVE, schemaVersion: 5 };
  assert.equal(detectManifestContract(unknownSchema), null, "a native package has its own schema");
  assert.match(collectManifestFailures(unknownSchema).join(" "), /expected \(schemaVersion 1/);
  const unmarked = { ...NATIVE, platform: undefined };
  assert.equal(
    detectManifestContract(unmarked),
    null,
    "native data never passes as a web manifest",
  );
});

test("the native catalog reports the native core set and names without a native form", () => {
  const catalog = buildComponentCatalog({ manifest: NATIVE });
  assert.equal(catalog.platform, "native");
  assert.deepEqual(catalog.available, ["Button", "Card"]);
  assert.equal(catalog.counts.required, NATIVE_CORE_COMPONENTS.length);
  const button = catalog.components.find((entry) => entry.name === "Button");
  assert.deepEqual(button.verified, ["types"]);
  const webOnly = catalog.components.filter((entry) => !entry.required && !entry.optional);
  assert.ok(webOnly.length > 0);
  assert.ok(webOnly.every((entry) => entry.available === false && entry.parity === "none"));
});

test("every native token accessor reads a real value of the shipped tokens", async (t) => {
  const root = createPlatformConsumer(t, [NATIVE]);
  const catalog = listDesignSystemTokens({ cwd: root });
  assert.equal(catalog.prefixes, null);
  const { systemPlrNativeTokens: tokens } = await import(
    join(repoRoot, "packages/system-plr-native/src/tokens/index.ts")
  );
  for (const token of catalog.groups.flatMap((group) => group.tokens)) {
    assert.equal(token.cssVariable, null);
    const colors = tokens.themes[token.theme ?? "light"].color;
    const value = new Function("tokens", "colors", `return ${token.native};`)(tokens, colors);
    assert.notEqual(value, undefined, `${token.path} -> ${token.native}`);
  }
});

test("a native project passes check without any stylesheet", (t) => {
  const root = createPlatformConsumer(t, [NATIVE]);
  const report = checkDesignSystem({ cwd: root });
  assert.equal(
    report.ok,
    true,
    JSON.stringify(report.checks.filter(({ status }) => status === "failed")),
  );
  assert.equal(report.platform, "native");
  for (const id of ["styles-export", "tailwind-bridge", "tailwind-prerequisite", "css-imports"]) {
    assert.equal(statusOf(report, id), "not_applicable", id);
  }
  assert.match(
    report.checks.find(({ id }) => id === "components").detail,
    /not implemented yet: Input/,
  );
  assert.equal(collectRecoveryReport({ cwd: root }).ok, true, "nothing to recover");
  assert.throws(() => {
    writeFile(root, "app.css", "");
    planTailwindSetup({ cwd: root, cssPath: "app.css" });
  }, /React Native package and has no stylesheet/);
});

test("native source is checked for literal design values, not for dynamic styles", (t) => {
  const root = createPlatformConsumer(t, [NATIVE]);
  writeFile(
    root,
    "src/good.tsx",
    `import { StyleSheet, View } from "react-native";
import { usePrismTheme } from "@prism-system/native-core";
export function Good({ style, on }) {
  const { colors, tokens } = usePrismTheme();
  return <View style={[styles.row, { padding: 12, opacity: on ? 1 : 0.5, borderRadius: tokens.radius.lg - 2, backgroundColor: on ? colors.surface.raised : "transparent" }, style]} />;
}
const styles = StyleSheet.create({ row: { flexDirection: "row", marginTop: 8 } });
`,
  );
  assert.deepEqual(checkUsage({ cwd: root }).findings, []);

  writeFile(
    root,
    "src/bad.tsx",
    `import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
export function Button() {
  return <Pressable style={({ pressed }) => [{ backgroundColor: pressed ? "#fff" : theme.x }]}>
    <Text style={{ fontSize: 15 }}>x</Text><ActivityIndicator color="#123456" />
  </Pressable>;
}
const styles = StyleSheet.create({ card: { borderRadius: 12, elevation: 4 } });
`,
  );
  const { ok, findings } = checkUsage({ cwd: root });
  assert.equal(ok, false);
  assert.deepEqual(findings.map(({ token }) => token).sort(), [
    "Button",
    "backgroundColor: #fff",
    "borderRadius: 12",
    "color: #123456",
    "elevation: 4",
    "fontSize: 15",
  ]);
});

test("a project with both packages uses one system and checks each file by its platform", (t) => {
  const root = createPlatformConsumer(t, [WEB, NATIVE]);
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  delete pkg.designSystem;
  writeFile(root, "package.json", JSON.stringify(pkg));
  assert.equal(listDesignSystemComponents({ cwd: root }).package, WEB.package);
  assert.equal(
    listDesignSystemComponents({ cwd: root, platform: "native" }).package,
    NATIVE.package,
  );
  assert.equal(
    collectRecoveryReport({ cwd: root }).diagnosis.selection.packageName,
    WEB.package,
    "recover sees the same single system",
  );

  const layout = `<View style={[{ padding: tokens.spacing.scale[2] }]} />;`;
  writeFile(root, "src/row.native.tsx", `export const row = ${layout}`);
  writeFile(root, "src/row.web.tsx", `export const row = <div style={style} />;`);
  const { findings } = checkUsage({ cwd: root });
  assert.deepEqual(
    findings.map(({ file, ruleId }) => [file, ruleId]),
    [["src/row.web.tsx", "no-style-expression"]],
  );
});

test("check compares the token source of both packages", (t) => {
  const root = createPlatformConsumer(t, [WEB, NATIVE]);
  assert.equal(statusOf(checkDesignSystem({ cwd: root }), "platforms"), "passed");

  const older = structuredClone(NATIVE);
  older.tokens.source.version = "0.0.1";
  const differs = createPlatformConsumer(t, [WEB, older]);
  const report = checkDesignSystem({ cwd: differs });
  assert.equal(statusOf(report, "platforms"), "not_checked");
  assert.equal(report.ok, true, "an unproven match is reported, not failed");

  const broken = createPlatformConsumer(t, [WEB, { ...NATIVE, schemaVersion: 9 }]);
  const failed = checkDesignSystem({ cwd: broken });
  assert.equal(statusOf(failed, "platforms"), "failed");
  assert.equal(failed.ok, false);
});

test("the agent instructions name every installed platform and are still removable", async (t) => {
  const root = createPlatformConsumer(t, [WEB, NATIVE]);
  const agents = planConnect({ cwd: root }).files.find(({ kind }) => kind === "root-agents");
  assert.match(agents.after, new RegExp(`React Native package: \`${NATIVE.package}\``));
  writeFile(root, "AGENTS.md", agents.after);
  const plan = await removeDesignSystem({ cwd: root, dryRun: true });
  assert.ok(
    plan.plannedChanges.some(({ path }) => path?.endsWith("AGENTS.md")),
    JSON.stringify(plan.preserved ?? plan.failures),
  );

  const nativeOnly = createPlatformConsumer(t, [NATIVE]);
  const block = planConnect({ cwd: nativeOnly }).files.find(
    ({ kind }) => kind === "root-agents",
  ).after;
  assert.match(block, /usePrismTheme\(\)/);
  assert.doesNotMatch(block, /styles\.css|tailwind/);
});

test("the CLI selects a platform, explains a missing one, and marks native packages", async (t) => {
  const both = createPlatformConsumer(t, [WEB, NATIVE]);
  const native = await runBin(["tokens", "spacing", "--platform", "native", "--cwd", both]);
  assert.equal(native.exitCode, 0, native.stderr);
  assert.match(native.stdout, /tokens\.spacing\.scale\[2\]/);
  assert.doesNotMatch(native.stdout, /css prefix/);

  const web = createPlatformConsumer(t, [WEB]);
  const missing = await runBin(["components", "--platform", "native", "--cwd", web, "--json"]);
  assert.equal(missing.exitCode, 1);
  const result = JSON.parse(missing.stdout);
  assert.equal(result.errorCode, "platform-not-installed");
  assert.equal(result.outcome.nextSteps[0].command, "prism-ds search");

  const unknown = await runBin(["icons", "--platform", "ios", "--cwd", web]);
  assert.equal(unknown.exitCode, 2);
});

test("switch stays on the platform of the project", async (t) => {
  const registry = await startRegistry(t, WEB);
  const root = createPlatformConsumer(t, [NATIVE]);
  writeFile(root, "App.tsx", `import { Button } from "${NATIVE.package}";\nexport { Button };\n`);
  const run = await runBin([
    ...["switch", WEB.package, "--cwd", root, "--registry", registry, "--dry-run", "--json"],
  ]);
  assert.equal(run.exitCode, 1, run.stdout);
  const { blockers } = JSON.parse(run.stdout).compatibility;
  assert.deepEqual(
    blockers.map(({ code }) => code),
    ["platform-mismatch"],
  );
  assert.match(blockers[0].message, /"-native" package/);
});

test("info reads a published native package", async (t) => {
  const registry = await startRegistry(t, NATIVE);
  const info = await runBin(["info", NATIVE.package, "--registry", registry, "--json"]);
  const result = JSON.parse(info.stdout);
  assert.equal(result.ok, true, info.stdout);
  assert.equal(result.platform, "native");
  assert.deepEqual(result.availableComponents, ["Button", "Card"]);
  assert.equal(result.showcase.route, "/showcase/system-plr");
  assert.equal(buildInfoResult({ package: WEB.package, manifest: WEB }).platform, "web");
});
