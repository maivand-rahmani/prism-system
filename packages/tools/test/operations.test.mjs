/** The public facade a second front end (MCP, scripts) builds on. */

import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  collectFileDiffs,
  createPrismOperations,
  filterComponentCatalog,
  plannedFileEffects,
} from "../src/index.mjs";
import { createConsumer, snapshot, startRegistry, writeFile } from "./consumer-fixture.mjs";

test("preview, diff, and execute work without the CLI and refuse a stale plan", async (t) => {
  const root = createConsumer(t);
  const before = snapshot(root);
  const prism = createPrismOperations({ cwd: root });
  const action = { kind: "connect", packageName: "@prism-system/ui-system-a" };

  const preview = await prism.previewMutation(action);
  assert.equal(preview.ok, true);
  assert.equal(collectFileDiffs(plannedFileEffects(preview)).length, 2);
  assert.deepEqual(snapshot(root), before);

  const stale = structuredClone(preview);
  stale.material.effects[0].after = "{}\n";
  const refused = await prism.executeMutation(action, stale);
  assert.equal(refused.ok, false);
  assert.equal(prism.describeOutcome("connect", refused).code, "failed");
  assert.deepEqual(snapshot(root), before, "a stale plan is never applied");

  const applied = await prism.executeMutation(action, preview);
  assert.equal(applied.ok, true);
  assert.equal(prism.getProjectState().status, "connected");
});

test("a read-only session finds components by word and explains failures", async (t) => {
  const prism = createPrismOperations({ cwd: createConsumer(t) });
  const catalog = prism.listComponents();
  const names = filterComponentCatalog(catalog, { search: "forms" }).components.map(
    (component) => component.name,
  );
  assert.ok(names.length > 0 && names.length < catalog.components.length);

  const empty = createPrismOperations({
    cwd: createConsumer(t, { declared: false, installed: false }),
  });
  const outcome = empty.describeOutcome("components", empty.listComponents());
  assert.equal(outcome.nextSteps[0].command, "prism-ds search");
});

test("package-manager output is captured for the caller", async (t) => {
  const root = createConsumer(t, { declared: false, installed: false });
  const registry = await startRegistry(t);
  const calls = [];
  const prism = createPrismOperations({
    cwd: root,
    spawnImpl: (command, args, options) => {
      calls.push(options.stdio);
      return { status: 1, stderr: "npm error code E403\n", stdout: "" };
    },
  });
  const action = {
    kind: "install",
    packageName: "@prism-system/ui-system-a",
    exact: true,
    registry,
  };
  const preview = await prism.previewMutation(action);
  assert.equal(preview.ok, true, preview.failures.join(" "));
  const result = await prism.executeMutation(action, preview);
  assert.deepEqual(calls, [["ignore", "pipe", "pipe"]]);
  assert.match(result.failures.join("\n"), /E403/);
  assert.equal(prism.describeOutcome("install", result).code, "partial");
});

test("recovery names the real cause and a command that fixes it", (t) => {
  const missingFile = createConsumer(t, { connected: true });
  rmSync(join(missingFile, "node_modules/@prism-system/ui-system-a/dist/index.css"));
  const [reinstall, ...others] = createPrismOperations({ cwd: missingFile }).runRecovery()
    .suggestions;
  assert.equal(reinstall.id, "styles-export");
  assert.deepEqual(reinstall.command.args.slice(0, 2), ["install", "@prism-system/ui-system-a"]);
  assert.match(reinstall.command.args[2], /^\d+\.\d+\.\d+/);
  assert.deepEqual(others, []);

  const unreadable = createConsumer(t, { connected: true });
  writeFile(unreadable, "package.json", "{");
  const ids = createPrismOperations({ cwd: unreadable })
    .runRecovery()
    .suggestions.map((suggestion) => suggestion.id);
  assert.deepEqual(ids, ["repair-config"], "an unreadable file is not a missing system");
});
