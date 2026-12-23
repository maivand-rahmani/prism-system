import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { checkDesignSystemManifest, writeDesignSystemManifest } from "./design-system-manifest.mjs";
import { repoRoot } from "./register-design-system.mjs";

const ID = "system-plr";

/** Copy only the generator's inputs of both platform packages into a temp root. */
function stagePackages(t) {
  const root = mkdtempSync(join(tmpdir(), "prism-native-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "packages"));
  for (const id of [ID, `${ID}-native`]) {
    cpSync(join(repoRoot(), "packages", id), join(root, "packages", id), {
      recursive: true,
      filter: (source) => !/[\\/](?:node_modules|dist|fonts)$/.test(source),
    });
  }
  return {
    web: join(root, "packages", ID),
    native: join(root, "packages", `${ID}-native`),
  };
}

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

test("the repository's native package matches its web token source", () => {
  const packageDir = join(repoRoot(), "packages", ID);
  assert.deepEqual(checkDesignSystemManifest({ id: ID, packageDir }).failures, []);
});

test("one edit in tokens.source.json reaches CSS, TypeScript, and React Native", async (t) => {
  const { web, native } = stagePackages(t);
  const source = readJson(join(web, "tokens.source.json"));
  source.themes.light.color.action.primary = "#123456";
  source.radius.md = "1rem";
  writeJson(join(web, "tokens.source.json"), source);

  const stale = checkDesignSystemManifest({ id: ID, packageDir: web });
  assert.ok(stale.failures.some((failure) => /ui|native/.test(failure)));
  assert.ok(stale.failures.some((failure) => failure.includes("system-plr-native/src/tokens")));

  await writeDesignSystemManifest({ id: ID, packageDir: web });
  assert.match(
    readFileSync(join(web, "src/styles/tokens.css"), "utf8"),
    /--maivand-plr-color-action-primary: #123456;/,
  );
  const nativeTokens = readFileSync(join(native, "src/tokens/index.ts"), "utf8");
  assert.match(nativeTokens, /"primary": "#123456"/);
  assert.match(nativeTokens, /"radius": \{\s+"none": 0,\s+"sm": \d+,\s+"md": 16,/);
  assert.deepEqual(checkDesignSystemManifest({ id: ID, packageDir: web }).failures, []);
});

test("a token without a native form blocks generation and names the token", async (t) => {
  const { web } = stagePackages(t);
  const source = readJson(join(web, "tokens.source.json"));
  source.containers.wide = "90vw";
  writeJson(join(web, "tokens.source.json"), source);
  await assert.rejects(writeDesignSystemManifest({ id: ID, packageDir: web }), /containers\.wide/);
});

test("a native component cannot be declared without an export, or exported silently", (t) => {
  const { web, native } = stagePackages(t);
  const descriptorPath = join(native, "design-system.source.json");
  const descriptor = readJson(descriptorPath);
  const declared = {
    ...descriptor.components,
    Accordion: { variants: [], sizes: [], members: [], verified: [] },
  };
  writeJson(descriptorPath, { ...descriptor, components: declared });
  const check = () => checkDesignSystemManifest({ id: ID, packageDir: web }).failures.join("\n");
  assert.match(check(), /components\.Accordion" is declared but not exported/);

  writeJson(descriptorPath, descriptor);
  const indexPath = join(native, "src/index.ts");
  writeFileSync(
    indexPath,
    `${readFileSync(indexPath, "utf8")}export const Accordion = () => null;\n`,
  );
  assert.match(check(), /exports Accordion without declaring it/);
});

test("the native manifest records the exact web release it was generated from", (t) => {
  const { web } = stagePackages(t);
  const pkg = readJson(join(web, "package.json"));
  writeJson(join(web, "package.json"), { ...pkg, version: "9.9.9" });
  assert.match(
    checkDesignSystemManifest({ id: ID, packageDir: web }).failures.join("\n"),
    /system-plr-native\/design-system\.json/,
  );
});
