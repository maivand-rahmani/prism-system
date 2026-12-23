/** Release preparation for a system on two platforms. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { inspectTarball, renderChangeset } from "./prepare-release.mjs";
import { repoRoot } from "./register-design-system.mjs";

test("one changeset can release both platforms of a system", () => {
  assert.equal(
    renderChangeset(["@prism-system/ui-pulse", "@prism-system/ui-pulse-native"], "minor", "New."),
    [
      "---",
      '"@prism-system/ui-pulse": minor',
      '"@prism-system/ui-pulse-native": minor',
      "---",
      "",
      "New.",
      "",
    ].join("\n"),
  );
  assert.match(renderChangeset("@prism-system/ui-pulse", "patch", "Fix."), /^---\n"@prism/);
});

test("a packed native package is inspected by the native rules", (t) => {
  const packageDir = join(repoRoot(), "packages", "system-plr-native");
  if (!existsSync(join(packageDir, "dist"))) {
    t.skip("packages/system-plr-native/dist is not built; run pnpm build first");
    return;
  }
  const directory = mkdtempSync(join(tmpdir(), "prism-release-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const pack = spawnSync("pnpm", ["pack", "--pack-destination", directory], {
    cwd: packageDir,
    encoding: "utf8",
    shell: true,
  });
  assert.equal(pack.status, 0, pack.stderr);
  const tarball = join(directory, readdirSync(directory)[0]);
  assert.deepEqual(inspectTarball(tarball, { platform: "native" }).ok, true);
  assert.equal(inspectTarball(tarball).ok, false, "it has no web files");
});
