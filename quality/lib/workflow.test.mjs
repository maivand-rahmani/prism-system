import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ROOT, readJson } from "./packed.mjs";

const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("the CI browser image matches the installed Playwright version", () => {
  const { devDependencies } = readJson(join(ROOT, "quality", "package.json"));
  const tag = /playwright:v([\d.]+)-noble/.exec(read(".github/workflows/quality.yml"))?.[1];
  assert.equal(tag, devDependencies["@playwright/test"]);
});

test("release and publish do not depend on a browser run", () => {
  for (const workflow of ["release.yml", "publish.yml", "verify.yml"]) {
    assert.ok(!read(`.github/workflows/${workflow}`).includes("quality.yml"), workflow);
  }
});
