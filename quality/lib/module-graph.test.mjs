import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import {
  inspectEntry,
  packageNameOf,
  platformsForEntry,
  resolveExportTarget,
  stripLeadingComments,
  undeclaredTypeImports,
} from "./module-graph.mjs";

const root = mkdtempSync(join(tmpdir(), "prism-graph-"));
after(() => rmSync(root, { recursive: true, force: true }));

let counter = 0;
function fixture(definitions) {
  const packages = new Map();
  for (const [name, { files, ...pkg }] of Object.entries(definitions)) {
    const dir = join(root, String((counter += 1)));
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), content);
    }
    packages.set(name, { dir, pkg: { name, ...pkg } });
  }
  return packages;
}

const inspect = (packages, packageName, platform, entry = ".") =>
  inspectEntry({ packages, packageName, entry, platform });

test("export conditions resolve in declaration order, including nested ones", () => {
  const target = { "react-native": "./n.js", import: { types: "./w.d.ts", default: "./w.js" } };
  assert.equal(resolveExportTarget(target, ["import", "default"]), "./w.js");
  assert.equal(resolveExportTarget(target, ["react-native", "default"]), "./n.js");
  assert.equal(resolveExportTarget({ types: "./w.d.ts" }, ["import"]), null);
});

test("package names keep their scope and drop the subpath", () => {
  assert.equal(packageNameOf("@radix-ui/react-tabs/dist"), "@radix-ui/react-tabs");
  assert.equal(packageNameOf("react/jsx-runtime"), "react");
});

test("imports inside JSDoc examples are not dependencies", () => {
  assert.equal(
    stripLeadingComments('/**\n * from "ghost"\n */\n// from "x"\nlet a;').trim(),
    "let a;",
  );
});

test("a web entry reports its transitive externals through another packed package", () => {
  const packages = fixture({
    "@prism-system/ui-core": {
      exports: { ".": { import: "./index.js" } },
      dependencies: { clsx: "1" },
      files: { "index.js": 'export * from "./cn.js";', "cn.js": 'import "clsx";' },
    },
    "@prism-system/ui-system-x": {
      exports: { ".": "./index.js" },
      dependencies: { "@prism-system/ui-core": "1" },
      files: { "index.js": 'export { cn } from "@prism-system/ui-core";' },
    },
  });
  const result = inspect(packages, "@prism-system/ui-system-x", "web");
  assert.deepEqual(result.failures, []);
  assert.deepEqual(result.externals, ["clsx"]);
  assert.equal(result.files, 3);
});

test("a native entry fails on DOM packages, CSS, and browser globals it reaches", () => {
  const packages = fixture({
    core: {
      exports: { ".": "./index.js" },
      dependencies: { "react-dom": "1", "@radix-ui/react-tabs": "1" },
      files: {
        "index.js": 'import "react-dom"; import "@radix-ui/react-tabs"; import "./a.css";',
        "a.css": "",
      },
    },
    native: {
      exports: { ".": "./index.js" },
      dependencies: { core: "1" },
      files: { "index.js": 'import "core"; export const width = () => window.innerWidth;' },
    },
  });
  const { failures } = inspect(packages, "native", "native");
  assert.equal(failures.length, 4, failures.join("\n"));
  assert.ok(failures.some((failure) => failure.includes("window.")));
  assert.ok(failures.some((failure) => failure.includes("must not load CSS")));
});

test("a local variable named window is not the browser API", () => {
  const packages = fixture({
    native: {
      exports: { ".": "./index.js" },
      files: {
        "index.js":
          "export const height = (read) => { const window = read(); return window.height; };",
      },
    },
  });
  assert.deepEqual(inspect(packages, "native", "native").failures, []);
});

test("a native entry prefers its condition and its .native file", () => {
  const packages = fixture({
    ui: {
      exports: { ".": { "react-native": "./native.js", import: "./web.js" } },
      peerDependencies: { "react-native": "*", "react-dom": "*" },
      files: {
        "native.js": 'import "./press.js";',
        "press.js": 'import "react-dom";',
        "press.native.js": 'import "react-native";',
        "web.js": 'import "react-dom";',
      },
    },
  });
  assert.deepEqual(inspect(packages, "ui", "native").externals, ["react-native"]);
  assert.deepEqual(inspect(packages, "ui", "native").failures, []);
  assert.deepEqual(inspect(packages, "ui", "web").externals, ["react-dom"]);
});

test("a web entry must not require React Native or Expo", () => {
  const packages = fixture({
    ui: {
      exports: { ".": "./index.js" },
      dependencies: { "react-native-svg": "1", "expo-font": "1" },
      files: { "index.js": 'import "react-native-svg"; import "expo-font";' },
    },
  });
  assert.equal(inspect(packages, "ui", "web").failures.length, 2);
});

test("neutral entries stay free of React", () => {
  const packages = fixture({
    ui: {
      exports: { "./tokens": "./t.js" },
      peerDependencies: { react: "1" },
      files: { "t.js": 'import "react";' },
    },
  });
  assert.equal(inspect(packages, "ui", "neutral", "./tokens").failures.length, 1);
});

test("undeclared, unresolved, cross-system, and missing-export imports fail", () => {
  const packages = fixture({
    "@prism-system/ui-system-x": {
      exports: { ".": "./index.js" },
      dependencies: { "@prism-system/ui-system-y": "1" },
      files: {
        "index.js": 'import "ghost"; import "./gone.js"; import "@prism-system/ui-system-y";',
      },
    },
  });
  const { failures } = inspect(packages, "@prism-system/ui-system-x", "web");
  assert.equal(failures.length, 3, failures.join("\n"));
  assert.equal(inspect(packages, "@prism-system/ui-system-x", "web", "./no").failures.length, 1);
});

test("published types may import only declared packages", () => {
  const packages = fixture({
    ui: {
      peerDependencies: { react: "1" },
      files: {
        "dist/index.d.ts":
          'import * as React from "react"; import { A } from "./a"; import * as ghost from "@x/ghost/sub";',
        "dist/a/index.d.ts": 'export type A = import("spirit").Spirit;',
      },
    },
  });
  assert.deepEqual(undeclaredTypeImports(packages.get("ui")), ["@x/ghost", "spirit"]);
});

test("public entries map to the platforms they must satisfy", () => {
  assert.deepEqual(platformsForEntry("ui", ".", { import: "./a.js" }), ["web"]);
  assert.deepEqual(platformsForEntry("ui", ".", { "react-native": "./n.js" }), ["web", "native"]);
  assert.deepEqual(platformsForEntry("ui", "./native", { import: "./n.js" }), ["native"]);
  assert.deepEqual(platformsForEntry("ui-native", ".", { import: "./n.js" }), ["native"]);
  assert.deepEqual(platformsForEntry("ui", "./tokens", { import: "./t.js" }), ["neutral"]);
  assert.deepEqual(platformsForEntry("ui", "./styles.css", "./a.css"), []);
  assert.deepEqual(platformsForEntry("ui", "./manifest", "./m.json"), []);
});
