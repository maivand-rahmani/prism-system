import assert from "node:assert/strict";
import { test } from "node:test";

import { inDependencyOrder, publishPackages, readPackages } from "./publish-packages.mjs";

const entry = (name, dependsOn = []) => ({ dir: name, name, version: "1.1.0", dependsOn });
const packages = [entry("system", ["core", "contract", "react"]), entry("core", ["contract"])];
packages.push(entry("contract"), entry("tools", ["contract"]));

/** A registry in memory; `fails` names the packages whose publish is refused. */
function registry({ versions = {}, fails = [] } = {}) {
  const known = Object.fromEntries(packages.map(({ name }) => [name, ["1.0.0"]]));
  Object.assign(known, versions);
  const calls = [];
  return {
    known,
    calls,
    options: {
      packages,
      log: () => {},
      versionsOf: async (name) => known[name] ?? null,
      publish: async ({ name, version }) => {
        calls.push(name);
        if (fails.includes(name)) return false;
        known[name] = [...known[name], version];
        return true;
      },
    },
  };
}

test("every real package follows the packages it depends on", () => {
  const ordered = inDependencyOrder(readPackages());
  const names = ordered.map(({ name }) => name);
  assert.equal(names[0], "@prism-system/contract");
  ordered.forEach(({ name, dependsOn }, index) => {
    const later = dependsOn.filter((dependency) => names.indexOf(dependency) > index);
    assert.deepEqual(later, [], `${name} is published before ${later.join(", ")}`);
  });
  assert.throws(() => inDependencyOrder([entry("a", ["b"]), entry("b", ["a"])]), /a -> b -> a/);
});

test("one unknown name stops the release before anything is published", async () => {
  const { calls, options } = registry({ versions: { contract: null } });
  const result = await publishPackages(options);
  assert.equal(result.ok, false);
  assert.match(result.message, /Nothing was published: npm does not know contract/);
  assert.deepEqual(calls, []);
});

test("a failure leaves its dependents unpublished, and the next run continues", async () => {
  const broken = registry({ fails: ["core"] });
  const first = await publishPackages(broken.options);
  assert.equal(first.ok, false);
  assert.deepEqual(broken.calls, ["contract", "core"]);
  assert.deepEqual(first.pending, ["core@1.1.0", "system@1.1.0", "tools@1.1.0"]);

  const fixed = registry({ versions: broken.known });
  assert.equal((await publishPackages(fixed.options)).ok, true);
  assert.deepEqual(fixed.calls, ["core", "system", "tools"]);
  assert.equal((await publishPackages(fixed.options)).message, "Nothing to publish.");
});

test("a refused publish of a version that npm has is not a failure", async () => {
  const { known, options } = registry();
  options.publish = async ({ name, version }) => {
    known[name] = [...known[name], version];
    return false;
  };
  assert.equal((await publishPackages(options)).ok, true);
});

test("the check asks npm and publishes nothing", async () => {
  const { calls, options } = registry();
  const result = await publishPackages({ ...options, check: true });
  assert.equal(result.message.startsWith("To publish: contract@1.1.0, core@1.1.0"), true);
  assert.deepEqual(calls, []);
});
