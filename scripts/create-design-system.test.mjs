/** `ds:create --tokens`: a Studio export becomes the package's own token source. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { repoRoot } from "./register-design-system.mjs";

const root = repoRoot();
const output = mkdtempSync(join(tmpdir(), "prism-create-"));
after(() => rmSync(output, { recursive: true, force: true }));

function create(id, tokens) {
  const file = join(output, `${id}.json`);
  writeFileSync(file, JSON.stringify(tokens));
  return spawnSync(
    process.execPath,
    [
      join(root, "scripts/create-design-system.mjs"),
      id,
      "--tokens",
      file,
      "--output",
      output,
      "--no-register",
    ],
    { encoding: "utf8" },
  );
}

test("the generated package is built from the given tokens", () => {
  const tokens = JSON.parse(
    readFileSync(join(root, "packages/system-a/tokens.source.json"), "utf8"),
  );
  tokens.themes.light.color.action.primary = "#123456";
  tokens.themes.light.color.border.focus = { $ref: "themes.light.color.action.primary" };
  const result = create("from-tokens", tokens);
  assert.equal(result.status, 0, result.stderr);
  const packageFile = (path) => readFileSync(join(output, "packages/from-tokens", path), "utf8");
  assert.deepEqual(JSON.parse(packageFile("tokens.source.json")), tokens);
  assert.match(packageFile("src/styles/tokens.css"), /-from-tokens-color-border-focus: #123456;/);
  assert.match(packageFile("src/tokens/index.ts"), /"primary": "#123456"/);

  // `ds:check` reads each folder's barrel, so `export *` there fails a new system.
  const { components } = JSON.parse(packageFile("design-system.json"));
  for (const name of Object.keys(components)) {
    const folder = name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    const barrel = packageFile(`src/components/${folder}/index.ts`);
    assert.match(barrel, new RegExp(`export \\{[^}]*\\b${name}\\b`), name);
  }
});

test("an invalid token source stops the command before anything is written", () => {
  const result = create("broken-tokens", { schemaVersion: 1 });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /missing required group/);
  assert.equal(existsSync(join(output, "packages/broken-tokens")), false);
});
