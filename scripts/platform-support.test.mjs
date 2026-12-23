import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { coveredComponents } from "../quality/native/coverage.mjs";
import { SUPPORT_DOCUMENT, buildSupportDocument, loadCatalog } from "./platform-support.mjs";
import { repoRoot } from "./register-design-system.mjs";

const DEVICES = ["ios-simulator", "android-emulator", "ios-device", "android-device"];

test("the support table matches the shipped manifests", async () => {
  assert.equal(
    readFileSync(join(repoRoot(), SUPPORT_DOCUMENT), "utf8"),
    await buildSupportDocument(),
    "run pnpm ds:platforms --write",
  );
});

test("a component claims a device only when a device check covers it", () => {
  const covered = coveredComponents();
  const claims = loadCatalog().components.flatMap(({ name, origin, availability }) =>
    origin === "contract"
      ? availability
          .filter(({ platform }) => platform === "native")
          .filter(({ declaration }) => declaration.verified.some((by) => DEVICES.includes(by)))
          .map(() => name)
      : [],
  );
  assert.deepEqual(
    claims.filter((name) => !covered.has(name)),
    [],
  );
});
