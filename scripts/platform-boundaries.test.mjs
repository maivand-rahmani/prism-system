/**
 * Platform boundaries, checked on source.
 *
 * A native import must never reach the DOM, CSS, Radix, or a web package, and a
 * web import must never reach React Native or Expo. The rule is checked twice:
 * on every import in the package's own source, and on the published
 * dependencies of every workspace package it can reach. The packed artifacts
 * are bundled for real by the consumer checks; this test is the fast half.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";

import ts from "typescript";

import { repoRoot } from "./register-design-system.mjs";

const ROOT = repoRoot();

const WEB_ONLY = [
  /^react-dom(?:\/|$)/,
  /^@radix-ui\//,
  /^lucide-react(?:\/|$)/,
  /^(?:clsx|class-variance-authority|tailwindcss|next)(?:\/|$)/,
  /^@prism-system\/ui-core(?:\/|$)/,
  /\.css$/,
];
const NATIVE_ONLY = [
  /^react-native(?:-|\/|$)/,
  /^@react-native(?:-community)?\//,
  /^expo(?:-|\/|$)/,
  /^@prism-system\/native-core(?:\/|$)/,
  /^@prism-system\/ui-.*-native(?:\/|$)/,
];
const packages = readdirSync(join(ROOT, "packages")).flatMap((directory) => {
  const dir = join(ROOT, "packages", directory);
  try {
    return [{ dir, pkg: JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) }];
  } catch {
    return [];
  }
});
const byName = new Map(packages.map((entry) => [entry.pkg.name, entry]));

function platformOf({ pkg }) {
  if (pkg.name === "@prism-system/contract") return "neutral";
  if (["@prism-system/tools", "@prism-system/mcp"].includes(pkg.name)) return "tooling";
  if (pkg.name === "@prism-system/native-core" || pkg.prismSystem?.platform === "native") {
    return "native";
  }
  return pkg.name.startsWith("@prism-system/ui-") ? "web" : "other";
}

function sourceFiles(dir) {
  return readdirSync(join(dir, "src"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:tsx?|m?js)$/.test(entry.name))
    .filter((entry) => !/\.test\.\w+$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

function importsOf(file) {
  const { importedFiles } = ts.preProcessFile(readFileSync(file, "utf8"), true, true);
  return importedFiles.map((entry) => entry.fileName);
}

const matchesAny = (patterns, specifier) => patterns.some((pattern) => pattern.test(specifier));

function forbiddenFor(platform) {
  if (platform === "native") return WEB_ONLY;
  if (platform === "web") return NATIVE_ONLY;
  return [...WEB_ONLY, ...NATIVE_ONLY];
}

const checked = packages.filter((entry) =>
  ["neutral", "native", "web"].includes(platformOf(entry)),
);

test("every platform is represented, so the rules below are not vacuous", () => {
  const platforms = checked.map(platformOf);
  for (const platform of ["neutral", "native", "web"]) assert.ok(platforms.includes(platform));
});

for (const entry of checked) {
  const platform = platformOf(entry);
  const forbidden = forbiddenFor(platform);

  test(`${entry.pkg.name} (${platform}) imports nothing from the other platform`, () => {
    const violations = sourceFiles(entry.dir).flatMap((file) => {
      const name = relative(entry.dir, file);
      return importsOf(file)
        .filter((specifier) => matchesAny(forbidden, specifier))
        .map((specifier) => `${name} imports ${specifier}`);
    });
    assert.deepEqual(violations, []);
    // DOM globals fail the package typecheck because its `lib` has no DOM.
    if (platform !== "web") {
      const config = JSON.parse(readFileSync(join(entry.dir, "tsconfig.json"), "utf8"));
      assert.deepEqual(config.compilerOptions.lib, ["ES2022"]);
    }
  });

  test(`${entry.pkg.name} (${platform}) declares every package it imports`, () => {
    const { dependencies, peerDependencies, optionalDependencies } = entry.pkg;
    const declared = Object.keys({ ...dependencies, ...peerDependencies, ...optionalDependencies });
    const external = new Set(
      sourceFiles(entry.dir)
        .flatMap(importsOf)
        .filter((specifier) => !specifier.startsWith("."))
        .map((specifier) =>
          specifier
            .split("/")
            .slice(0, specifier.startsWith("@") ? 2 : 1)
            .join("/"),
        ),
    );
    assert.deepEqual(
      [...external].filter((name) => !declared.includes(name)),
      [],
    );
  });

  test(`${entry.pkg.name} (${platform}) installs nothing from the other platform`, () => {
    const violations = [];
    const visit = ({ pkg }, trail) => {
      for (const name of Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies })) {
        if (matchesAny(forbidden, name)) violations.push([...trail, name].join(" -> "));
        const next = byName.get(name);
        if (next && !trail.includes(name)) visit(next, [...trail, name]);
      }
    };
    visit(entry, [entry.pkg.name]);
    assert.deepEqual(violations, []);
  });
}

test("the contract's JavaScript modules load without a build", async () => {
  const { dir } = byName.get("@prism-system/contract");
  const modules = sourceFiles(dir).filter((file) => file.endsWith(".js"));
  assert.ok(modules.length > 0);
  for (const file of modules) {
    const relativeImports = importsOf(file).filter((specifier) => specifier.startsWith("."));
    for (const specifier of relativeImports) {
      const target = join(dirname(file), specifier);
      const typeOnly = !readFileSync(file, "utf8").match(
        new RegExp(`^import (?!type)[^;]*from "${specifier.replaceAll(".", "\\.")}"`, "m"),
      );
      if (typeOnly) continue;
      assert.ok(modules.includes(target), `${relative(dir, file)} imports ${specifier}`);
    }
    await import(file);
  }
});
