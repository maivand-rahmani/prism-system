import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ROOT, readJson } from "./packed.mjs";

const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("the CI browser image matches the installed Playwright version", () => {
  const { devDependencies } = readJson(join(ROOT, "quality", "package.json"));
  for (const workflow of ["quality.yml", "visual-baselines.yml"]) {
    const tag = /playwright:v([\d.]+)-noble/.exec(read(`.github/workflows/${workflow}`))?.[1];
    assert.equal(tag, devDependencies["@playwright/test"], workflow);
  }
});

test("only the job that commits screenshots can write, and only to the integration branch", () => {
  const [record, save] = read(".github/workflows/visual-baselines.yml").split(/^ {2}save:$/m);
  assert.ok(!record.includes("contents: write"));
  assert.ok(!/pnpm|npm |node /.test(save), "the writing job runs no project code");
  const pushes = save.match(/git push .*/g);
  assert.equal(pushes.length, 1);
  assert.match(pushes[0], /^git push origin HEAD:refs\/heads\/feat\/prism-universal-platform /);
});

test("release and publish do not depend on a browser run", () => {
  for (const workflow of ["release.yml", "publish.yml", "verify.yml"]) {
    assert.ok(!read(`.github/workflows/${workflow}`).includes("quality.yml"), workflow);
  }
});
