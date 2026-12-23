#!/usr/bin/env node
/**
 * Typecheck every recipe and example against every registered system that has
 * the parts it needs:
 *
 *   node packages/recipes/scripts/typecheck.mjs <root>
 *
 * The placeholder import resolves to one system at a time, exactly as it does
 * after the source is copied. Requires built system packages.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

import { createCatalog } from "@prism-system/contract/catalog";

import { SYSTEM, SYSTEM_ICONS, collectRecipes, readKits } from "./collect.mjs";

const PACKAGE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = resolve(PACKAGE, "..", "..");
const root = resolve(process.argv[2] ?? ".");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

const systems = readJson(join(REPO, "config", "design-systems.json")).designSystems.map(
  ({ id, packageName, packagePath }) => ({
    id,
    packageName,
    directory: join(REPO, packagePath),
    manifest: readJson(join(REPO, packagePath, "design-system.json")),
  }),
);
const { recipes } = createCatalog({
  manifests: systems.map(({ manifest }) => manifest),
  kits: readKits(root),
  recipes: collectRecipes(root).recipes,
});

const { config } = ts.readConfigFile(join(REPO, "tsconfig.base.json"), (path) =>
  readFileSync(path, "utf8"),
);
let failures = 0;
for (const system of systems) {
  const ready = recipes.filter(({ compatibility }) =>
    compatibility.some((entry) => entry.package === system.packageName && entry.status === "ready"),
  );
  const files = ready.map(({ id }) => join(root, "recipes", id, "web", "example.tsx"));
  const { options } = ts.convertCompilerOptionsFromJson(
    {
      ...config.compilerOptions,
      module: "ESNext",
      moduleResolution: "Bundler",
      declaration: false,
      declarationMap: false,
      noEmit: true,
      types: ["react"],
      typeRoots: [join(PACKAGE, "node_modules", "@types")],
      paths: {
        [SYSTEM]: [join(system.directory, "dist", "index.d.ts")],
        [SYSTEM_ICONS]: [join(system.directory, "dist", "icons", "index.d.ts")],
      },
    },
    root,
  );
  const program = ts.createProgram([...files, join(PACKAGE, "css-modules.d.ts")], options);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length > 0) {
    process.stdout.write(
      ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCanonicalFileName: (name) => name,
        getCurrentDirectory: () => root,
        getNewLine: () => "\n",
      }),
    );
  }
  failures += diagnostics.length;
  process.stdout.write(
    `${system.id}: ${ready.length} recipes, ${diagnostics.length} type errors\n`,
  );
}
process.exitCode = failures === 0 ? 0 : 1;
