import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { createCatalog } from "../src/catalog/catalog.js";
import { inspectRecipeIndex } from "../src/catalog/recipes.js";
import { inspectComponentKit, parseComponentKit } from "../src/kit/manifest.js";
import { addComponentToKit, createComponentKit, scaffoldComponent } from "../src/kit/scaffold.js";
import { inspectKitSources } from "../src/kit/sources.js";
import { neutralTokenVariable, renderTokensCss } from "../src/tokens/render.js";
import { SEMANTIC_TOKENS, resolveTokenSource } from "../src/tokens/source.js";

const readJson = (path) =>
  JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));
const webManifests = ["system-a", "system-b", "system-plr"].map((id) =>
  readJson(`packages/${id}/design-system.json`),
);
const nativePlr = readJson("packages/system-plr-native/design-system.json");

/** A freshly scaffolded kit with its files, ready to be broken in one way. */
function createExample(options = {}) {
  const { files, component } = scaffoldComponent({
    name: "FocusTimer",
    summary: "Shows the time left in a focus session.",
    platforms: ["web", "native"],
    ...options,
  });
  const kit = addComponentToKit(
    createComponentKit({ id: "focus-kit", name: "Focus kit" }),
    "FocusTimer",
    component,
  );
  const contents = new Map(files.map(({ path, content }) => [path, content]));
  const edit = (path, change) => contents.set(path, change(contents.get(path)));
  const issues = () =>
    inspectKitSources(kit, (path) => contents.get(path) ?? null).map((issue) => issue.message);
  return { kit, component, contents, edit, issues };
}

const WEB = "./src/focus-timer/focus-timer.tsx";
const CSS = "./src/focus-timer/focus-timer.css";
const NATIVE = "./src/focus-timer/focus-timer.native.tsx";

test("a scaffolded component is valid and complete on both platforms", () => {
  const { kit, issues } = createExample();
  assert.deepEqual(inspectComponentKit(kit), []);
  assert.deepEqual(issues(), []);
});

test("names that belong to the contract, icons, or the runtime are refused", () => {
  for (const name of ["Button", "SearchIcon", "DesignSystem", "focusTimer"]) {
    assert.throws(() => scaffoldComponent({ name, summary: "x" }), new RegExp(name));
  }
  const { kit, component } = createExample();
  assert.throws(() => addComponentToKit(kit, "FocusTimer", component), /already exists/);
});

test("stable needs tests and a recorded verification on every platform", () => {
  const { kit, component } = createExample();
  component.status = "stable";
  const paths = inspectComponentKit(kit).map((issue) => issue.path);
  for (const platform of ["web", "native"]) {
    for (const field of ["tests", "verified"]) {
      assert.ok(paths.includes(`components.FocusTimer.platforms.${platform}.${field}`));
    }
  }
  assert.throws(() => parseComponentKit(kit), /must not be empty/);
});

test("source checks find what would break a component elsewhere", () => {
  const cases = [
    [CSS, (text) => `${text}\n.a { color: #ff0000; }`, /literal colors/],
    [CSS, (text) => `${text}\n.a { color: var(--maivand-plr-color-text-primary); }`, /one system/],
    [CSS, (text) => `${text}\n.a { color: var(--prism-color-text-loud); }`, /unknown token/],
    [CSS, (text) => `${text}\n.a { color: var(--prism-color-accent-sky); }`, /color\.accent\.sky/],
    [WEB, (text) => `import { View } from "react-native";\n${text}`, /does not exist on web/],
    [WEB, (text) => `import clsx from "clsx";\n${text}`, /must list "clsx"/],
    [WEB, (text) => `import "./gone";\n${text}`, /missing file/],
    [WEB, (text) => text.replaceAll("export const FocusTimer", "const FocusTimer"), /export/],
    [NATIVE, (text) => `import "react-dom";\n${text}`, /does not exist on native/],
    [
      NATIVE,
      (text) => `import { Button } from "@prism-system/ui-system-plr";\n${text}`,
      /does not exist on native/,
    ],
  ];
  for (const [path, change, expected] of cases) {
    const example = createExample();
    example.edit(path, change);
    const found = example.issues();
    assert.ok(
      found.some((message) => expected.test(message)),
      `${expected} in ${JSON.stringify(found)}`,
    );
  }
});

test("comments, local variables, and application aliases are not findings", () => {
  const example = createExample();
  example.edit(CSS, (text) => `/* #ff0000 */\n.a { --gap: 1px; gap: var(--gap); }\n${text}`);
  example.edit(WEB, (text) => `// import "react-native"\nimport "@/styles/base";\n${text}`);
  assert.deepEqual(example.issues(), []);
});

test("every system aliases its whole token tree under the neutral names", () => {
  for (const id of ["system-a", "system-b", "system-plr"]) {
    const { uiClass } = readJson(`packages/${id}/package.json`).prismSystem;
    const resolvedTokens = resolveTokenSource(readJson(`packages/${id}/tokens.source.json`));
    const css = renderTokensCss({ uiClass, resolvedTokens });
    assert.ok(css.includes(`:root,\n.${uiClass} {`));
    for (const { path, optional } of SEMANTIC_TOKENS) {
      if (!optional) assert.ok(css.includes(`  ${neutralTokenVariable(path)}: var(--`), path);
    }
  }
});

test("the catalog lists contract, system, and project components in one shape", () => {
  const { kit } = createExample();
  const { components } = createCatalog({ manifests: [...webManifests, nativePlr], kits: [kit] });
  const timer = components.find(({ id }) => id === "focus-kit#FocusTimer");
  assert.equal(timer.origin, "kit");
  assert.deepEqual(timer.categories, ["general"]);
  assert.equal(timer.availability.length, 4);
  const scene = components.find(({ name }) => name === "KeyboardScene");
  assert.equal(scene.origin, "system");
  assert.equal(scene.owner, "@prism-system/ui-system-b");
  const fields = ["id", "origin", "name", "summary", "categories", "availability"];
  for (const component of components) {
    for (const field of fields) assert.ok(field in component, `${component.id} ${field}`);
  }
  assert.throws(() => createCatalog({ manifests: [], kits: [kit, kit] }), /focus-kit/);
});

test("a component is available only where the system has its parts", () => {
  const { kit, component } = createExample({ platforms: ["web"] });
  component.platforms.web.components = ["Button", "TreeView"];
  component.platforms.web.tokens = ["color.accent.sky"];
  const catalog = createCatalog({ manifests: [...webManifests, nativePlr], kits: [kit] });
  const timer = catalog.components.find(({ owner }) => owner === "focus-kit");
  // Only Plan Like Rahmani has both the component and the optional accent colors.
  assert.deepEqual(
    timer.compatibility.map(({ system, platform, status }) => [system, platform, status]),
    [
      ["system-a", "web", "missing-parts"],
      ["system-b", "web", "missing-parts"],
      ["system-plr", "web", "ready"],
      ["system-plr", "native", "no-implementation"],
    ],
  );
  assert.deepEqual(
    timer.availability.map(({ package: name }) => name),
    ["@prism-system/ui-system-plr"],
  );
  assert.ok(timer.compatibility[0].missingTokens.includes("color.accent.sky"));
});

test("a recipe can use an additional component and says when it is missing", () => {
  const { kit } = createExample({ platforms: ["web"] });
  const recipe = {
    id: "focus-screen",
    title: "Focus screen",
    summary: "A session with its timer.",
    category: "dashboard",
    states: ["default"],
    supports: { darkTheme: true, rtl: true, responsive: true },
    accessibility: ["One main heading."],
    platforms: {
      web: {
        source: "./src/focus-screen.tsx",
        export: "FocusScreen",
        components: ["Button"],
        icons: [],
        additional: ["focus-kit#FocusTimer"],
        dependencies: [],
        verified: ["types"],
      },
    },
  };
  const index = {
    $schema: "s",
    schemaVersion: 1,
    generated: "g",
    contractVersion: 4,
    package: "p",
    version: "0.0.0",
    recipes: [recipe],
  };
  assert.deepEqual(inspectRecipeIndex(index), []);
  recipe.platforms.web.additional = ["FocusTimer"];
  assert.equal(inspectRecipeIndex(index).length, 1);
  recipe.platforms.web.additional = ["focus-kit#FocusTimer"];

  const compatibility = (kits) =>
    createCatalog({ manifests: webManifests, kits, recipes: [recipe] }).recipes[0].compatibility[0];
  assert.equal(compatibility([kit]).status, "ready");
  assert.deepEqual(compatibility([]).missingAdditional, ["focus-kit#FocusTimer"]);
});

test("the editor schema names the same fields as the validator", () => {
  const { $defs } = readJson("schemas/component-kit.schema.json");
  const { kit, component } = createExample();
  const record = kit.components.FocusTimer;
  assert.deepEqual(new Set($defs.component.required), new Set(Object.keys(record)));
  for (const platform of ["web", "native"]) {
    assert.deepEqual(
      new Set($defs[`${platform}Target`].required),
      new Set(Object.keys(component.platforms[platform])),
    );
  }
});
