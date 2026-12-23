#!/usr/bin/env node
/**
 * Build the recipes of one folder:
 *
 *   node packages/recipes/scripts/build.mjs <root>
 *
 * Writes `<root>/recipes.json`, the validated index that the CLI and MCP read, and
 * `dist/` with loaders for the copyable source and the live examples.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import prettier from "prettier";

import { collectRecipes, hostModules, readKits } from "./collect.mjs";

const PACKAGE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(process.argv[2] ?? ".");
const dist = join(root, "dist");

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/** Compile an example to a function of its imports; see `src/live.ts`. */
async function compileExample(id, platform, target, kits) {
  const result = await esbuild.build({
    entryPoints: [join(root, "recipes", id, platform, "example.tsx")],
    outdir: join(dist, "live"),
    bundle: true,
    write: false,
    format: "cjs",
    platform: "neutral",
    target: "es2022",
    jsx: "automatic",
    charset: "utf8",
    external: hostModules(target, kits, platform),
    // The class name says where a layout rule comes from.
    entryNames: `${id}-${platform}`,
    logLevel: "warning",
  });
  const read = (suffix) => result.outputFiles.find(({ path }) => path.endsWith(suffix))?.text ?? "";
  const code = read(".js")
    .replace(/^"use client";\n/, "")
    .replaceAll("require(", "load(");
  write(
    join(dist, "live", `${id}.${platform}.js`),
    `export default function create(load) {\nconst module = { exports: {} };\n${code}\nreturn module.exports;\n}\n`,
  );
  return read(".css");
}

for (const path of ["live", "sources", "live.css"]) {
  rmSync(join(dist, path), { recursive: true, force: true });
}
const index = collectRecipes(root);
const kits = readKits(root);
const indexFile = join(root, "recipes.json");
write(
  indexFile,
  await prettier.format(JSON.stringify(index), {
    ...(await prettier.resolveConfig(indexFile)),
    filepath: indexFile,
  }),
);

const keys = [];
let css = "";
for (const { id, platforms } of index.recipes) {
  for (const [platform, target] of Object.entries(platforms)) {
    keys.push(`${id}/${platform}`);
    const files = Object.fromEntries(
      (target.files ?? [target.source]).map((path) => [
        path,
        readFileSync(join(root, path), "utf8"),
      ]),
    );
    write(
      join(dist, "sources", `${id}.${platform}.js`),
      `export default ${JSON.stringify(files, null, 2)};\n`,
    );
    css += await compileExample(id, platform, target, kits);
  }
}
write(join(dist, "live.css"), css);

const loaders = (directory) =>
  keys
    .map(
      (key) =>
        `  ${JSON.stringify(key)}: () => import("./${directory}/${key.replace("/", ".")}.js"),`,
    )
    .join("\n");
write(
  join(dist, "generated.js"),
  `export const index = ${JSON.stringify(index)};
export const sourceLoaders = {\n${loaders("sources")}\n};
export const factoryLoaders = {\n${loaders("live")}\n};
`,
);
const types = readFileSync(join(PACKAGE, "src", "generated.d.ts"), "utf8");
write(join(dist, "generated.d.ts"), types.replace("./live.js", "@prism-system/recipes/live"));
process.stdout.write(`${index.package}: ${index.recipes.length} recipes\n`);
