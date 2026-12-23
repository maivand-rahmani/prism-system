import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import {
  createRunDirectory,
  publishablePackages,
  registeredSystems,
  removeRunDirectory,
} from "./packed.mjs";

const temp = mkdtempSync(join(tmpdir(), "prism-packed-"));
after(() => rmSync(temp, { recursive: true, force: true }));

test("every registered system is one of the packed packages", () => {
  const packed = new Set(publishablePackages().map(({ pkg }) => pkg.name));
  for (const system of registeredSystems()) {
    assert.ok(packed.has(system.packageName), `${system.packageName} would never be checked`);
  }
  assert.ok(packed.has("@prism-system/ui-core"));
  assert.ok(!packed.has("@prism-system/tools"));
});

test("private packages are left out", () => {
  mkdirSync(join(temp, "packages", "secret"), { recursive: true });
  writeFileSync(
    join(temp, "packages", "secret", "package.json"),
    JSON.stringify({ name: "secret", private: true }),
  );
  assert.deepEqual(publishablePackages(temp), []);
});

test("run directories are unique and only their own files can be deleted", () => {
  const base = join(temp, "runs");
  const first = createRunDirectory("x", base);
  assert.notEqual(first, createRunDirectory("x", base));
  assert.throws(() => removeRunDirectory(temp, base), /Refusing/);
  assert.throws(() => removeRunDirectory(base, base), /Refusing/);
  removeRunDirectory(first, base);
  assert.ok(!existsSync(first));
});
