/**
 * The recipe package as its readers see it: the committed index, the copyable
 * source, and the live examples rendered with every real system.
 */
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { createCatalog } from "@prism-system/contract/catalog";
import { applySystem, getRecipe, loadRecipeSource, recipeIndex } from "@prism-system/recipes";
import { RECIPE_LOCALES, loadRecipeFactory, mountRecipe } from "@prism-system/recipes/live";

import { collectRecipes } from "../scripts/collect.mjs";
import { inspectRecipeCss } from "../scripts/css-rules.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KIT = resolve(ROOT, "..", "..", "examples", "habit-kit");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

/**
 * Load a system with this package's React. Each workspace package has its own
 * copy for development, and elements of two React versions do not mix.
 */
async function loadSystem(name) {
  const packageName = `@prism-system/ui-system-${name}`;
  const manifest = readJson(join(ROOT, "..", `system-${name}`, "design-system.json"));
  const hasIcons = Boolean(manifest.publicApi["./icons"]);
  const outfile = join(ROOT, "node_modules", ".cache", "prism-recipes", `system-${name}.mjs`);
  await esbuild.build({
    stdin: {
      contents: [
        `export { DesignSystem } from "${packageName}";`,
        hasIcons ? `export * as icons from "${packageName}/icons";` : "",
      ].join("\n"),
      resolveDir: ROOT,
    },
    outfile,
    bundle: true,
    format: "esm",
    external: ["react", "react/jsx-runtime", "react-dom"],
    logLevel: "error",
  });
  const { DesignSystem, icons } = await import(outfile);
  return { packageName, manifest, components: DesignSystem.components, icons };
}

const systems = await Promise.all(["a", "b", "plr"].map(loadSystem));
const catalog = createCatalog({
  manifests: systems.map(({ manifest }) => manifest),
  kits: [readJson(join(KIT, "prism.components.json"))],
  recipes: [...recipeIndex.recipes, ...readJson(join(KIT, "recipes.json")).recipes],
});
const statusOf = (id, packageName) =>
  catalog.recipes
    .find((recipe) => recipe.id === id)
    .compatibility.find((entry) => entry.package === packageName);

test("the committed indexes match the sources", () => {
  for (const root of [ROOT, KIT]) {
    assert.deepEqual(readJson(join(root, "recipes.json")), collectRecipes(root), root);
  }
});

test("the set covers every kind of screen", () => {
  const categories = new Set(recipeIndex.recipes.map(({ category }) => category));
  assert.deepEqual(
    [...categories],
    [
      "layout",
      "navigation",
      "dashboard",
      "form",
      "auth",
      "settings",
      "list",
      "table",
      "information",
    ],
  );
});

test("every listed file ships and points at the chosen system", async () => {
  const { files } = readJson(join(ROOT, "package.json"));
  for (const { id, platforms } of recipeIndex.recipes) {
    for (const [platform, target] of Object.entries(platforms)) {
      const copied = await loadRecipeSource(id, { platform, systemPackage: "@acme/ui" });
      assert.deepEqual(
        copied.map(({ path }) => path),
        target.files ?? [target.source],
      );
      for (const { path, code } of copied) {
        assert.ok(files.includes(path.split("/")[1]), `${path} is published`);
        assert.ok(existsSync(join(ROOT, path)), path);
        assert.doesNotMatch(code, /prism:system/, path);
      }
      assert.match(copied[0].code, /from "@acme\/ui"/);
      assert.match(copied[0].code, new RegExp(`export function ${target.export}\\b`));
    }
  }
  await assert.rejects(loadRecipeSource("nope", { systemPackage: "@acme/ui" }), /"nope"/);
});

test("only the placeholder import changes", () => {
  assert.equal(
    applySystem(`import a from "prism:system/icons";\nconst text = "prism:systems";`, "@acme/ui"),
    `import a from "@acme/ui/icons";\nconst text = "prism:systems";`,
  );
});

test("a system without a part is told exactly what is missing", () => {
  const b = "@prism-system/ui-system-b";
  const table = statusOf("data-table", b);
  assert.equal(table.status, "missing-parts");
  assert.deepEqual(table.missingComponents, ["Pagination", "Table", "AlertDialog", "SearchField"]);
  assert.deepEqual(table.missingIcons, ["ArrowUp", "ArrowDown"]);
  assert.equal(statusOf("settings", b).status, "ready");
  // A project recipe needs its component, and says so when the kit is absent.
  assert.equal(statusOf("habit-week", b).status, "ready");
  const alone = createCatalog({
    manifests: [systems[0].manifest],
    recipes: readJson(join(KIT, "recipes.json")).recipes,
  });
  assert.deepEqual(alone.recipes[0].compatibility[0].missingAdditional, ["habit-kit#WeekStreak"]);
});

for (const system of systems) {
  test(`${system.packageName} renders every matching recipe in every state`, async () => {
    let rendered = 0;
    for (const { id, states } of recipeIndex.recipes) {
      if (statusOf(id, system.packageName).status !== "ready") continue;
      const Example = mountRecipe(await loadRecipeFactory(id), system);
      const pages = new Set();
      for (const locale of RECIPE_LOCALES) {
        for (const state of states) {
          pages.add(renderToString(createElement(Example, { state, locale })));
          rendered += 1;
        }
      }
      // A state that looks like another one is not a state.
      assert.equal(pages.size, states.length * RECIPE_LOCALES.length, id);
    }
    assert.ok(rendered > 0);
  });
}

test("a live recipe names the module its host forgot", async () => {
  const factory = await loadRecipeFactory("data-table");
  const [{ components }] = systems;
  assert.throws(() => mountRecipe(factory, { components }), /needs "prism:system\/icons"/);
  await assert.rejects(loadRecipeFactory("nope"), /"nope"/);
});

/** Copy one recipe to an empty project, change it, and collect it. */
function collectChanged(t, id, changes) {
  const root = mkdtempSync(join(tmpdir(), "prism-recipes-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(join(ROOT, "recipes", id), join(root, "recipes", id), { recursive: true });
  writeFileSync(join(root, "package.json"), '{"name":"acme","version":"1.0.0"}');
  for (const [file, change] of Object.entries(changes)) {
    const path = join(root, "recipes", id, file);
    writeFileSync(path, change(readFileSync(path, "utf8")));
  }
  return collectRecipes(root);
}

test("a project can describe its own recipe, and mistakes are refused", (t) => {
  const source = "web/password-reset.tsx";
  const collect = (changes) => collectChanged(t, "password-reset", changes);
  assert.equal(collect({}).recipes[0].platforms.web.export, "PasswordReset");
  assert.throws(
    () => collect({ [source]: (code) => code.replace("  Alert,\n", "  Alert,\n  Carousel,\n") }),
    /"Carousel" is not a contract component/,
  );
  assert.throws(
    () => collect({ [source]: (code) => `import "left-pad";\n${code}` }),
    /declare "left-pad" in package.json/,
  );
  assert.throws(
    () =>
      collect({ "web/example.tsx": (code) => `import { Table } from "prism:system";\n${code}` }),
    /the example uses Table, the source does not/,
  );
  assert.throws(
    () => collect({ "web/password-reset.module.css": (css) => `${css}\n.a { color: red; }` }),
    /color is appearance/,
  );
  assert.throws(
    () => collect({ "recipe.json": (json) => json.replace('"default", ', "") }),
    /must include "default"/,
  );
});

test("a recipe stylesheet may place things, not paint them", () => {
  assert.deepEqual(
    inspectRecipeCss(`.a {
      display: grid;
      gap: var(--prism-spacing-scale-2);
      background: var(--prism-color-surface-raised);
    }`),
    [],
  );
  for (const rule of [
    "font-size: 1rem",
    "box-shadow: none",
    "background: #fff",
    "gap: 12px",
    "padding: var(--maivand-a-spacing-scale-2)",
    "--mine: 1px",
  ]) {
    assert.ok(inspectRecipeCss(`.a { ${rule}; }`).length > 0, rule);
  }
});

test("a known recipe is found by id", () => {
  assert.equal(getRecipe("sign-in")?.title, "Sign-in");
  assert.equal(getRecipe("nope"), undefined);
});
