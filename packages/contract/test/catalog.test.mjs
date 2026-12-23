import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { createCatalog } from "../src/catalog/catalog.js";
import { collectManifestFailures } from "../src/catalog/manifest.js";
import { inspectNativeManifest, parseNativeManifest } from "../src/catalog/native-manifest.js";
import { inspectRecipeIndex } from "../src/catalog/recipes.js";
import { COMPONENT_NAMES, REQUIRED_COMPONENTS } from "../src/components.js";
import { NATIVE_CORE_COMPONENTS, NATIVE_EXPECTATIONS } from "../src/platforms.js";
import { TOKEN_GROUP_KEYS } from "../src/tokens/source.js";

const readManifest = (id) =>
  JSON.parse(readFileSync(new URL(`../../${id}/design-system.json`, import.meta.url), "utf8"));

const nativeManifest = () => ({
  $schema: "https://example.invalid/native.json",
  schemaVersion: 1,
  generated: "prism-system/design-system-manifest",
  platform: "native",
  contractVersion: 4,
  id: "system-plr-native",
  system: "system-plr",
  name: "Plan Like Rahmani",
  package: "@prism-system/ui-system-plr-native",
  version: "0.1.0",
  exports: { ".": {}, "./tokens": {}, "./icons": {}, "./manifest": "./design-system.json" },
  publicApi: {
    ".": ["Button", "Text", "Screen", "PlrProvider"],
    "./tokens": ["systemPlrNativeTokens"],
    "./icons": ["CheckIcon"],
  },
  entrypoints: {
    ".": {
      requirements: [{ name: "react-native", kind: "peer", range: ">=0.79", optional: false }],
    },
    "./tokens": { requirements: [] },
    "./icons": { requirements: [] },
  },
  components: {
    Button: { variants: ["primary"], sizes: ["md"], members: [], verified: ["types", "render"] },
    Text: { variants: [], sizes: [], members: [], verified: [] },
  },
  extensions: {
    Screen: {
      apiVersion: 1,
      entrypoint: ".",
      description: "Safe-area page",
      docs: "./docs/screen.md",
      example: "./examples/screen.md",
    },
  },
  tokens: {
    groups: Object.fromEntries(TOKEN_GROUP_KEYS.map((key) => [key, []])),
    artifacts: { typescript: "./tokens" },
    source: {
      package: "@prism-system/ui-system-plr",
      version: "0.4.0",
      fingerprint: "fnv1a64-0123456789abcdef",
    },
  },
  docs: { readme: "./README.md", agents: "./AGENTS.md" },
});

const recipe = (overrides = {}) => ({
  id: "settings-list",
  title: "Settings list",
  summary: "Grouped preferences.",
  category: "settings",
  states: ["default", "loading"],
  supports: { darkTheme: true, rtl: true, responsive: true },
  accessibility: ["Every switch is named by its row label."],
  platforms: {
    web: {
      source: "./src/web/settings-list.tsx",
      export: "SettingsList",
      components: ["Card", "Switch", "Table"],
      icons: ["Check"],
      dependencies: [],
      verified: ["types"],
    },
  },
  ...overrides,
});

const recipeIndex = (recipes) => ({
  $schema: "https://example.invalid/recipes.json",
  schemaVersion: 1,
  generated: "prism-system/recipes",
  contractVersion: 4,
  package: "@prism-system/recipes",
  version: "0.1.0",
  recipes,
});

test("every component has one native expectation, and adapted ones explain why", () => {
  assert.deepEqual(Object.keys(NATIVE_EXPECTATIONS), [...COMPONENT_NAMES]);
  for (const [name, { level, parity, note }] of Object.entries(NATIVE_EXPECTATIONS)) {
    assert.equal(level === "none", parity === "none", name);
    assert.equal(Boolean(note), parity !== "shared", name);
  }
});

test("one check covers the shipped manifests of both platforms", () => {
  for (const manifest of [readManifest("system-a"), readManifest("system-b"), nativeManifest()]) {
    assert.deepEqual(collectManifestFailures(manifest), []);
  }
  const web = readManifest("system-a");
  delete web.exports["./tokens"];
  web.rules.allowAnything = true;
  assert.deepEqual(collectManifestFailures(web), [
    'exports["./tokens"] is required for the declared entrypoint.',
    "rules.allowAnything is not allowed.",
  ]);
  assert.match(collectManifestFailures({ ...web, schemaVersion: 4 })[0], /Unsupported manifest/);
});

test("a complete native manifest is accepted", () => {
  assert.deepEqual(inspectNativeManifest(nativeManifest()), []);
});

test("a native manifest cannot claim what the package does not export or run", () => {
  const manifest = nativeManifest();
  manifest.components.Card = { variants: [], sizes: [], members: [], verified: ["looks-fine"] };
  manifest.components.FileDropzone = { variants: [], sizes: [], members: [], verified: [] };
  delete manifest.components.Text.verified;
  manifest.tokens.source.package = "@prism-system/ui-system-a";
  manifest.package = "@prism-system/ui-system-plr";
  const paths = inspectNativeManifest(manifest).map((issue) => issue.path);
  for (const expected of [
    "components",
    "components.Card",
    "components.Card.verified",
    "components.Text.verified",
    "tokens.source.package",
    "package",
  ]) {
    assert.ok(paths.includes(expected), `${expected} in ${paths.join(", ")}`);
  }
  assert.throws(() => parseNativeManifest(manifest), /Invalid native manifest/);
  assert.equal(inspectNativeManifest(null).length, 1);
  assert.ok(inspectNativeManifest(readManifest("system-a")).length > 0);
});

test("the catalog joins the real web manifests with a native package of the same system", () => {
  const manifests = [
    ...["system-a", "system-b", "system-plr"].map(readManifest),
    parseNativeManifest(nativeManifest()),
  ];
  const catalog = createCatalog({ manifests, recipes: [recipe()] });
  assert.deepEqual(
    catalog.systems.map((system) => [system.id, Object.keys(system.packages)]),
    [
      ["system-a", ["web"]],
      ["system-b", ["web"]],
      ["system-plr", ["web", "native"]],
    ],
  );
  const plr = catalog.systems[2].packages;
  assert.deepEqual(plr.web.missingBase, []);
  assert.equal(plr.web.icons.length, 50);
  assert.deepEqual(plr.native.icons, ["Check"]);
  assert.equal(plr.native.missingBase.length, NATIVE_CORE_COMPONENTS.length - 2);

  const button = catalog.components.find((component) => component.name === "Button");
  assert.equal(button.web, "required");
  assert.deepEqual(
    button.availability.map((item) => `${item.system}/${item.platform}`),
    ["system-a/web", "system-b/web", "system-plr/web", "system-plr/native"],
  );
  const table = catalog.components.find((component) => component.name === "Table");
  assert.ok(table.availability.every((item) => item.platform === "web"));
  assert.deepEqual(table.categories, ["data-display"]);

  const status = Object.fromEntries(
    catalog.recipes[0].compatibility.map((item) => [`${item.system}/${item.platform}`, item]),
  );
  assert.equal(status["system-a/web"].status, "ready");
  assert.equal(status["system-b/web"].status, "missing-parts");
  assert.deepEqual(status["system-b/web"].missingIcons, ["Check"]);
  assert.equal(status["system-plr/native"].status, "no-implementation");
});

test("two packages for the same system and platform are ambiguous", () => {
  const manifest = readManifest("system-a");
  assert.throws(() => createCatalog({ manifests: [manifest, manifest] }), /Both/);
  assert.throws(
    () => createCatalog({ manifests: [{ ...manifest, contractVersion: 3 }] }),
    /contractVersion/,
  );
  assert.equal(REQUIRED_COMPONENTS.length, 29);
});

test("recipe metadata fails closed", () => {
  assert.deepEqual(inspectRecipeIndex(recipeIndex([recipe()])), []);
  const { web } = recipe().platforms;
  const withFiles = (files) =>
    inspectRecipeIndex(recipeIndex([recipe({ platforms: { web: { ...web, files } } })]));
  assert.deepEqual(withFiles([web.source, "./recipes/form.module.css"]), []);
  assert.equal(withFiles(["./recipes/form.module.css", web.source]).length, 1);
  assert.equal(withFiles([web.source, "../escape.css"]).length, 1);
  const broken = recipe({
    states: ["loading"],
    platforms: {
      web: { ...recipe().platforms.web, components: ["Table", "Card"], source: "../escape.tsx" },
      native: { ...recipe().platforms.web, components: ["FileDropzone"], verified: ["visual"] },
    },
  });
  const paths = inspectRecipeIndex(recipeIndex([broken, broken])).map((issue) => issue.path);
  for (const expected of [
    "recipes",
    "recipes[0].states",
    "recipes[0].platforms.web.components",
    "recipes[0].platforms.web.source",
    "recipes[0].platforms.native.components",
    "recipes[0].platforms.native.verified",
  ]) {
    assert.ok(paths.includes(expected), `${expected} in ${paths.join(", ")}`);
  }
  assert.ok(inspectRecipeIndex(recipeIndex([recipe({ platforms: {} })])).length > 0);
});
