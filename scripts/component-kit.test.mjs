import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  KIT_LOADERS_PATH,
  checkKitDirectory,
  createKitComponent,
  findExampleKits,
  renderKitLoaders,
} from "./component-kit.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("every example kit matches its sources", () => {
  const kits = findExampleKits();
  assert.ok(kits.length > 0);
  for (const directory of kits) assert.deepEqual(checkKitDirectory(directory), [], directory);
});

test("Showcase loaders match the declared kits", async () => {
  assert.equal(readFileSync(join(ROOT, KIT_LOADERS_PATH), "utf8"), await renderKitLoaders());
});

test("create writes a component that passes the check and never overwrites", async () => {
  const directory = mkdtempSync(join(tmpdir(), "prism-kit-"));
  try {
    const options = { directory, name: "FocusTimer", summary: "Shows the time left." };
    await createKitComponent({ ...options, platforms: ["web", "native"] });
    assert.deepEqual(checkKitDirectory(directory), []);
    await createKitComponent({ ...options, name: "FocusGoal" });
    assert.deepEqual(checkKitDirectory(directory), []);
    await assert.rejects(createKitComponent(options), /already exists/);

    rmSync(join(directory, "prism.components.json"));
    await assert.rejects(createKitComponent(options), /Refusing to overwrite/);
    assert.ok(!existsSync(join(directory, "prism.components.json")));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
