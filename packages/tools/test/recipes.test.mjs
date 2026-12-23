/**
 * Recipes of installed packages and of the project itself: the shipped index of
 * `@prism-system/recipes`, the example project, and small indexes for the edges.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { filterRecipeCatalog, listProjectRecipes } from "../src/index.mjs";
import { runBin } from "./consumer-fixture.mjs";
import {
  NATIVE,
  SHIPPED_RECIPES,
  WEB,
  createPlatformConsumer,
  installRecipePackage,
  installRecipes,
  writeFile,
} from "./platform-fixture.mjs";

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
  installRecipePackage(root, index);
  return root;
}

test("a project without a recipe package has an empty catalog, not an error", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  const result = listProjectRecipes({ cwd: root });
  assert.equal(result.ok, true);
  assert.deepEqual([result.sources, result.recipes], [[], []]);
  const run = await runBin(["recipes", "--cwd", root]);
  assert.equal(run.exitCode, 0);
  assert.match(run.stdout, /This project has no recipes/);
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

test("every shipped recipe is ready with the real web system", (t) => {
  const result = listProjectRecipes({ cwd: projectWithRecipes(t, [WEB], SHIPPED_RECIPES) });
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.counts, {
    total: SHIPPED_RECIPES.recipes.length,
    available: SHIPPED_RECIPES.recipes.length,
  });
  assert.ok(result.recipes.every(({ source }) => source === "@prism-system/recipes"));
  assert.equal(result.recipes[0].directory, "node_modules/@prism-system/recipes");
});

test("a project's own recipes stand beside the shipped ones", async (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  installRecipes(root);
  const result = listProjectRecipes({ cwd: root });
  assert.deepEqual(result.problems, []);
  assert.equal(result.counts.total, SHIPPED_RECIPES.recipes.length + 1);
  const [own] = result.recipes;
  assert.deepEqual(
    [own.id, own.source, own.directory, own.available],
    ["habit-week", null, ".", true],
  );
  assert.deepEqual(
    result.sources.map((source) => source.package),
    [null, "@prism-system/recipes"],
  );
  const found = filterRecipeCatalog(result, { search: "this project WeekStreak" });
  assert.deepEqual(
    found.recipes.map(({ id }) => id),
    ["habit-week"],
  );

  const shown = await runBin(["recipes", "habit-week", "--cwd", root]);
  assert.match(shown.stdout, /from: +this project/);
  assert.match(shown.stdout, /web: recipes\/habit-week\/web\/habit-week\.tsx \(HabitWeek\)/);

  // Without its own component the recipe stays listed and says what it misses.
  writeFile(root, "prism.components.json", "{}");
  const [broken] = listProjectRecipes({ cwd: root }).recipes;
  assert.equal(broken.available, false);
  assert.deepEqual(broken.compatibility[0].missingAdditional, ["habit-kit#WeekStreak"]);
});

test("an own recipe with the id of a shipped one is the one that is shown", (t) => {
  const root = projectWithRecipes(t, [WEB]);
  const own = { ...INDEX, recipes: [{ ...INDEX.recipes[0], title: "Our sign in" }] };
  writeFile(root, "recipes.json", JSON.stringify(own));
  const result = listProjectRecipes({ cwd: root, id: "sign-in" });
  assert.equal(result.requested.title, "Our sign in");
  assert.equal(result.counts.total, 3);
  assert.match(
    result.problems.join(" "),
    /"sign-in" names \.\/src\/sign-in\.tsx, which does not exist/,
  );
});

test("a recipes.json that is not a Prism index is left alone; a broken one is explained", (t) => {
  const root = createPlatformConsumer(t, [WEB]);
  writeFile(root, "recipes.json", '[{ "name": "Pancakes" }]');
  const cooking = listProjectRecipes({ cwd: root });
  assert.deepEqual([cooking.recipes, cooking.problems], [[], []]);

  writeFile(root, "recipes.json", JSON.stringify({ ...INDEX, recipes: [{ id: "Bad Id" }] }));
  const broken = listProjectRecipes({ cwd: root });
  assert.deepEqual(broken.recipes, []);
  assert.match(broken.problems.join(" "), /lower-kebab-case/);
});
