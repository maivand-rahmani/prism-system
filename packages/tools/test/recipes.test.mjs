/**
 * Recipes read from an installed package. No recipe package exists yet, so these
 * tests use an index written to the published `recipes.schema.json` shape.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { filterRecipeCatalog, listProjectRecipes } from "../src/index.mjs";
import { runBin } from "./consumer-fixture.mjs";
import { NATIVE, WEB, createPlatformConsumer, writeFile } from "./platform-fixture.mjs";

const target = (components, icons = []) => ({
  source: "./src/sign-in.tsx",
  export: "SignIn",
  components,
  icons,
  dependencies: [],
  verified: ["types"],
});

const recipe = (id, platforms) => ({
  id,
  title: "Sign in",
  summary: "Asks for an email and a password.",
  category: "auth",
  states: ["default", "error"],
  supports: { darkTheme: true, rtl: true, responsive: true },
  accessibility: ["Every field has a visible label."],
  platforms,
});

const INDEX = {
  $schema: "https://github.com/maivand-rahmani/prism-system/schemas/recipes.schema.json",
  schemaVersion: 1,
  generated: "prism-system/recipes",
  contractVersion: 4,
  package: "@prism-system/recipes",
  version: "0.1.0",
  recipes: [
    recipe("sign-in", { web: target(["Button", "Input"]), native: target(["Button", "Input"]) }),
    recipe("stat-card", { web: target(["Card"]) }),
  ],
};

function projectWithRecipes(t, manifests, index = INDEX) {
  const root = createPlatformConsumer(t, manifests);
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  pkg.devDependencies = { "@prism-system/recipes": "0.1.0" };
  writeFile(root, "package.json", JSON.stringify(pkg));
  const directory = "node_modules/@prism-system/recipes";
  writeFile(root, `${directory}/package.json`, '{"name":"@prism-system/recipes"}');
  writeFile(root, `${directory}/recipes.json`, JSON.stringify(index));
  return root;
}

test("a project without a recipe package has an empty catalog, not an error", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  const result = listProjectRecipes({ cwd: root });
  assert.equal(result.ok, true);
  assert.deepEqual([result.sources, result.recipes], [[], []]);
  const run = await runBin(["recipes", "--cwd", root]);
  assert.equal(run.exitCode, 0);
  assert.match(run.stdout, /No recipe package is installed/);
});

test("each recipe is ready only where everything it uses exists", (t) => {
  const root = projectWithRecipes(t, [WEB, NATIVE]);
  const web = listProjectRecipes({ cwd: root });
  assert.deepEqual(web.counts, { total: 2, available: 2 });
  const [signIn, statCard] = web.recipes;
  const native = signIn.compatibility.find(({ platform }) => platform === "native");
  assert.deepEqual([native.status, native.missingComponents], ["missing-parts", ["Input"]]);
  assert.equal(statCard.compatibility[1].status, "no-implementation");
  assert.equal(listProjectRecipes({ cwd: root, platform: "native" }).counts.available, 0);

  const filtered = filterRecipeCatalog(web, { search: "auth card" });
  assert.deepEqual(
    filtered.recipes.map(({ id }) => id),
    ["stat-card"],
  );
});

test("one recipe is shown in detail and a mistyped id gets a suggestion", async (t) => {
  const root = projectWithRecipes(t, [WEB]);
  const shown = await runBin(["recipes", "sign-in", "--cwd", root]);
  assert.match(shown.stdout, /components: Button, Input/);
  const wrong = await runBin(["recipes", "sign-on", "--cwd", root, "--json"]);
  assert.equal(wrong.exitCode, 1);
  const { outcome } = JSON.parse(wrong.stdout);
  assert.match(outcome.message, /Did you mean "sign-in"/);
});

test("an invalid index is explained and never half used", (t) => {
  const root = projectWithRecipes(t, [WEB], { ...INDEX, contractVersion: 3 });
  const result = listProjectRecipes({ cwd: root });
  assert.deepEqual(result.recipes, []);
  assert.match(result.problems.join(" "), /contractVersion/);
});
