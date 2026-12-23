/** Components a project adds beside its design system: create, check, and catalog. */

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  checkDesignSystem,
  checkProjectComponents,
  checkUsage,
  createPrismOperations,
  createProjectComponent,
  filterComponentCatalog,
  listDesignSystemComponents,
  planConnect,
  readProjectCatalog,
} from "../src/index.mjs";
import { createConsumer, runBin, snapshot, temporaryDirectory } from "./consumer-fixture.mjs";
import { NATIVE, WEB, createPlatformConsumer, writeFile } from "./platform-fixture.mjs";

const SUMMARY = "Shows the progress of a habit as a ring.";
const RING = "src/components/habit-ring/habit-ring";

const readKit = (root) => JSON.parse(readFileSync(join(root, "prism.components.json"), "utf8"));

const editKit = (root, edit) => {
  const kit = readKit(root);
  edit(kit);
  writeFile(root, "prism.components.json", JSON.stringify(kit, null, 2));
};

async function projectWithRing(t, manifests = [WEB, NATIVE]) {
  const root = createPlatformConsumer(t, manifests);
  mkdirSync(join(root, "src"));
  const result = await createProjectComponent({ cwd: root, name: "HabitRing", summary: SUMMARY });
  assert.equal(result.ok, true, result.failures.join(" "));
  return root;
}

test("a new component works at once on every installed platform", async (t) => {
  const root = await projectWithRing(t);
  const kit = readKit(root);
  assert.equal(kit.id, "habit-app", "the id comes from the package name");
  assert.deepEqual(Object.keys(kit.components.HabitRing.platforms), ["web", "native"]);
  assert.ok(existsSync(join(root, `${RING}.native.tsx`)));

  const report = checkProjectComponents({ cwd: root });
  assert.deepEqual(report.failures, []);
  assert.deepEqual(
    report.components[0].compatibility.map(({ status }) => status),
    ["ready", "ready"],
  );
  assert.deepEqual(checkUsage({ cwd: root }).findings, [], "the new source follows strict rules");
  assert.equal(checkDesignSystem({ cwd: root }).ok, true);
});

test("the platforms, folder, and import follow the project", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  mkdirSync(join(root, "components"));
  writeFile(
    root,
    "tsconfig.json",
    `{ // comments are allowed here\n  "compilerOptions": { "paths": { "~/*": ["./components/*"], "@/*": ["./*"] } },\n}`,
  );
  const { plan } = await createProjectComponent({
    cwd: root,
    name: "HabitRing",
    summary: SUMMARY,
    dryRun: true,
  });
  assert.deepEqual(plan.platforms, ["web"]);
  assert.equal(plan.component.docs, "./components/habit-ring/habit-ring.md");
  assert.equal(plan.component.platforms.web.import, "~/habit-ring/habit-ring");
  assert.equal(existsSync(join(root, "prism.components.json")), false, "a dry run writes nothing");

  const chosen = await createProjectComponent({
    cwd: root,
    name: "HabitRing",
    summary: SUMMARY,
    directory: "features/habits/ring/",
    importPath: "@acme/habits",
    dryRun: true,
  });
  assert.equal(chosen.plan.component.docs, "./features/habits/ring/habit-ring.md");
  assert.equal(chosen.plan.component.platforms.web.import, "@acme/habits");
});

test("a request that cannot work is refused before anything is written", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  const before = snapshot(root);
  const create = (request) =>
    createProjectComponent({ cwd: root, name: "HabitRing", summary: SUMMARY, ...request });
  for (const [request, reason] of [
    [{ name: "Button" }, /contract component/],
    [{ name: "habit-ring" }, /PascalCase/],
    [{ name: "SearchIcon" }, /canonical icon/],
    [{ name: undefined }, /is required/],
    [{ summary: " " }, /one-sentence summary/],
    [{ platforms: ["ios"] }, /web, native, or both/],
    [{ category: "Data Display" }, /lower-kebab-case/],
    [{ directory: "../outside" }, /inside the project/],
    [{ directory: "/tmp/outside" }, /inside the project/],
  ]) {
    const result = await create(request);
    assert.equal(result.boundary, "arguments", JSON.stringify(request));
    assert.match(result.failures.join(" "), reason);
  }
  assert.deepEqual(snapshot(root), before);
});

test("existing work is never overwritten and a link cannot lead outside", async (t) => {
  const root = await projectWithRing(t, [WEB]);
  const before = snapshot(root);
  const again = await createProjectComponent({ cwd: root, name: "HabitRing", summary: SUMMARY });
  assert.match(again.failures.join(" "), /already exists/);

  writeFile(root, "src/components/streak/streak.tsx", "export const mine = 1;\n");
  const inTheWay = await createProjectComponent({ cwd: root, name: "Streak", summary: SUMMARY });
  assert.match(inTheWay.failures.join(" "), /Refusing to overwrite .*streak\.tsx/);
  rmSync(join(root, "src/components/streak"), { recursive: true });

  const outside = temporaryDirectory(t);
  symlinkSync(outside, join(root, "linked"), "dir");
  const linked = await createProjectComponent({
    cwd: root,
    name: "Streak",
    summary: SUMMARY,
    directory: "linked/streak",
  });
  assert.equal(linked.ok, false);
  assert.deepEqual(snapshot(outside), []);
  rmSync(join(root, "linked"));
  assert.deepEqual(snapshot(root), before);
});

test("a broken document stops a new component and is explained", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  writeFile(root, "prism.components.json", "{ broken");
  const unreadable = await createProjectComponent({ cwd: root, name: "Ring", summary: SUMMARY });
  assert.match(unreadable.failures.join(" "), /not valid JSON/);
  assert.equal(checkProjectComponents({ cwd: root }).ok, false);
  const listed = listDesignSystemComponents({ cwd: root });
  assert.equal(listed.ok, true, "the system catalog still answers");
  assert.match(listed.project.problems.join(" "), /not valid JSON/);

  writeFile(root, "prism.components.json", JSON.stringify({ schemaVersion: 1 }));
  const invalid = await createProjectComponent({ cwd: root, name: "Ring", summary: SUMMARY });
  assert.match(invalid.failures.join(" "), /problems that must be fixed first/);
});

test("check finds what makes a component unusable", async (t) => {
  const failuresOf = (root) => checkProjectComponents({ cwd: root }).failures.join("\n");

  const root = await projectWithRing(t);
  const css = readFileSync(join(root, `${RING}.css`), "utf8");
  writeFile(root, `${RING}.css`, css.replace("var(--prism-color-surface-raised)", "#fffaf0"));
  assert.match(failuresOf(root), /literal colors in .*habit-ring\.css/);
  writeFile(root, `${RING}.css`, css.replace("--prism-color-surface-raised", "--plr-paper"));
  assert.match(failuresOf(root), /ties it to one system/);
  writeFile(root, `${RING}.css`, css);

  rmSync(join(root, `${RING}.native.tsx`));
  assert.match(failuresOf(root), /missing file: .*habit-ring\.native\.tsx/);
  const report = checkDesignSystem({ cwd: root });
  assert.equal(report.ok, false, "the project health report fails too");
});

test("a component that needs more than a package ships is not ready there", async (t) => {
  const root = await projectWithRing(t);
  editKit(root, (kit) => {
    kit.components.HabitRing.platforms.native.components = ["Button", "Input"];
  });
  const report = checkProjectComponents({ cwd: root });
  assert.deepEqual(report.failures, [`HabitRing: ${NATIVE.package} has no components Input.`]);
  const native = listDesignSystemComponents({ cwd: root, platform: "native" });
  assert.equal(native.project.components[0].available, false);
  assert.equal(filterComponentCatalog(native, { available: true }).project.components.length, 0);
  assert.equal(listDesignSystemComponents({ cwd: root }).project.components[0].available, true);
});

test("a shared package can ship components for every project that installs it", async (t) => {
  const owner = await projectWithRing(t);
  const kit = readKit(owner);
  const root = createPlatformConsumer(t, [WEB]);
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  pkg.dependencies["@acme/kit"] = "1.0.0";
  writeFile(root, "package.json", JSON.stringify(pkg));
  writeFile(root, "node_modules/@acme/kit/package.json", '{"name":"@acme/kit","version":"1.0.0"}');
  writeFile(
    root,
    "node_modules/@acme/kit/prism.components.json",
    JSON.stringify({ ...kit, id: "acme-kit" }),
  );

  const report = checkProjectComponents({ cwd: root });
  assert.deepEqual(report.failures, [], "the source of an installed kit is its owner's concern");
  const { requested } = listDesignSystemComponents({ cwd: root, name: "HabitRing" });
  assert.equal(requested.source, "@acme/kit");
  assert.equal(requested.id, "acme-kit#HabitRing");

  await createProjectComponent({ cwd: root, name: "Streak", summary: SUMMARY });
  editKit(root, (own) => {
    own.id = "acme-kit";
  });
  assert.match(checkProjectComponents({ cwd: root }).failures.join(" "), /kit id "acme-kit"/);
  assert.equal(readProjectCatalog({ cwd: root }).kits.length, 2);
});

test("a kit without a design system is checked and can be extended by naming platforms", async (t) => {
  const root = createConsumer(t, { declared: false, installed: false });
  const unknown = await createProjectComponent({ cwd: root, name: "Ring", summary: SUMMARY });
  assert.equal(unknown.errorCode, "no-design-system");

  const created = await createProjectComponent({
    cwd: root,
    name: "Ring",
    summary: SUMMARY,
    platforms: ["native"],
  });
  assert.equal(created.ok, true);
  assert.match(created.warnings.join(" "), /@prism-system\/native-core/);
  const report = checkProjectComponents({ cwd: root });
  assert.equal(report.ok, true);
  assert.match(report.systemError, /No supported/);
});

test("the facade writes exactly the accepted preview or nothing", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  const prism = createPrismOperations({ cwd: root });
  const request = { name: "HabitRing", summary: SUMMARY };
  assert.equal((await prism.createComponent(undefined)).boundary, "preview");

  const preview = await prism.previewComponent(request);
  assert.equal(preview.ok, true);
  await prism.createComponent(await prism.previewComponent({ name: "Streak", summary: SUMMARY }));
  const before = snapshot(root);
  const stale = await prism.createComponent(preview);
  assert.equal(stale.boundary, "precondition");
  assert.match(prism.describeOutcome("components create", stale).nextSteps[0].label, /preview/);
  assert.deepEqual(snapshot(root), before);

  const applied = await prism.createComponent(await prism.previewComponent(request));
  assert.equal(applied.changed, true);
  const { catalog } = prism.readCatalog();
  assert.deepEqual(
    catalog.components.filter(({ origin }) => origin === "kit").map(({ name }) => name),
    ["HabitRing", "Streak"],
  );
  assert.equal(prism.checkComponents().ok, true);
});

test("coding agents learn about project components after the next connect", async (t) => {
  const root = await projectWithRing(t);
  const block = planConnect({ cwd: root }).files.find(({ kind }) => kind === "root-agents").after;
  assert.match(block, /prism\.components\.json/);
});

test("the commands report one result, the exact files, and what to do next", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  const none = await runBin(["components", "check", "--cwd", root]);
  assert.equal(none.exitCode, 0);
  assert.match(none.stdout, /adds no components of its own/);

  const usage = await runBin(["components", "create", "Button", "--cwd", root, "--json"]);
  assert.equal(usage.exitCode, 2);
  assert.equal(JSON.parse(usage.stdout).outcome.code, "usage");

  const args = ["components", "create", "HabitRing", "--cwd", root, "--summary", SUMMARY];
  const preview = JSON.parse((await runBin([...args, "--dry-run", "--diff", "--json"])).stdout);
  assert.equal(preview.outcome.code, "ok");
  assert.equal(preview.diffs.length, preview.plan.files.length);
  assert.equal(existsSync(join(root, "prism.components.json")), false);

  const created = await runBin(args);
  assert.equal(created.exitCode, 0, created.stdout);
  assert.match(created.stdout, /prism-ds components check/);
  const shown = await runBin(["components", "habitring", "--cwd", root]);
  assert.match(shown.stdout, /added by this project \(habit-app#HabitRing\), experimental, ready/);

  rmSync(join(root, "components/habit-ring/habit-ring.css"));
  const broken = await runBin(["components", "check", "--cwd", root, "--json"]);
  assert.equal(broken.exitCode, 1);
  const { outcome } = JSON.parse(broken.stdout);
  assert.equal(outcome.code, "failed");
  assert.match(outcome.message, /missing file/);
});
