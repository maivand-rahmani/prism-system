#!/usr/bin/env node
/**
 * Typecheck every recipe and example against every web and native system that has
 * the parts it needs:
 *
 *   node packages/recipes/scripts/typecheck.mjs <root>
 *
 * The placeholder import resolves to one system at a time, exactly as it does
 * after the source is copied. Requires built system packages.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

import { createCatalog } from "@prism-system/contract/catalog";

import { SYSTEM, SYSTEM_ICONS, collectRecipes, readKits } from "./collect.mjs";

const PACKAGE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = resolve(PACKAGE, "..", "..");
const root = resolve(process.argv[2] ?? ".");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

/** Every package of the repository that ships a manifest: the web systems and the native ones. */
const systems = readdirSync(join(REPO, "packages")).flatMap((name) => {
  const directory = join(REPO, "packages", name);
  const path = join(directory, "design-system.json");
  if (!existsSync(path)) return [];
  const manifest = readJson(path);
  return [{ name, directory, manifest, platform: manifest.platform ?? "web" }];
});
const PLATFORM_OPTIONS = {
  web: { types: ["react"] },
  native: { types: [], lib: ["ES2022"], customConditions: ["react-native"] },
};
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
    compatibility.some(
      (entry) => entry.package === system.manifest.package && entry.status === "ready",
    ),
  );
  const files = ready.map(({ id }) => join(root, "recipes", id, system.platform, "example.tsx"));
  const { options } = ts.convertCompilerOptionsFromJson(
    {
      ...config.compilerOptions,
      module: "ESNext",
      moduleResolution: "Bundler",
      declaration: false,
      declarationMap: false,
      noEmit: true,
      ...PLATFORM_OPTIONS[system.platform],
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
    `${system.name}: ${ready.length} recipes, ${diagnostics.length} type errors\n`,
  );
}
process.exitCode = failures === 0 ? 0 : 1;
