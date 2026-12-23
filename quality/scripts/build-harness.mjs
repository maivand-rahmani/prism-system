#!/usr/bin/env node
/**
 * Build the browser test page of every registered system from packed tarballs.
 *
 *   node quality/scripts/build-harness.mjs [--serve <port>]
 *
 * Output: `quality/.harness/<system-id>/{index.html,app.js,app.css}`, plus
 * `host.html` and `system.css` (the shipped stylesheet alone) for the leakage
 * test. Each
 * system gets its own page, so one system's CSS can never hide another's bug.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

import {
  createRunDirectory,
  dependencyPaths,
  packWorkspace,
  registeredSystems,
  removeRunDirectory,
} from "../lib/packed.mjs";

const QUALITY = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = join(QUALITY, ".harness");
const require = createRequire(import.meta.url);

function entrySource(system, manifest) {
  const name = system.packageName;
  const hasProduct = Boolean(manifest.entrypoints?.["./product"]);
  return [
    'import { REQUIRED_COMPONENTS } from "@prism-system/ui-core";',
    `import { DesignSystem, ${system.tokensExport} as tokens } from ${JSON.stringify(name)};`,
    `import manifest from ${JSON.stringify(`${name}/manifest`)};`,
    `import ${JSON.stringify(`${name}/styles.css`)};`,
    `import ${JSON.stringify(join(QUALITY, "harness", "harness.css"))};`,
    `import { mountHarness } from ${JSON.stringify(join(QUALITY, "harness", "main.tsx"))};`,
    hasProduct
      ? `import * as product from ${JSON.stringify(`${name}/product`)};`
      : "const product = undefined;",
    `const uiClass = ${JSON.stringify(system.uiClass)};`,
    "mountHarness({ ...DesignSystem, uiClass, tokens, manifest }, REQUIRED_COMPONENTS, product);",
  ].join("\n");
}

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Prism quality</title>
    <link rel="stylesheet" href="./app.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./app.js"></script>
  </body>
</html>
`;

/** Plain product markup. The leakage test adds system.css to this page. */
const HOST_PAGE = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Host page</title></head>
  <body>
    <main>
      <h1>Host</h1><h2>Second</h2><p>Text with <a href="#x">a link</a> and <code>code</code>.</p>
      <ul><li>Item</li></ul>
      <button type="button">Button</button>
      <label for="i">Label</label><input id="i" value="text" />
      <select aria-label="s"><option>One</option></select>
      <textarea aria-label="t">Text</textarea>
      <table><thead><tr><th>Head</th></tr></thead><tbody><tr><td>Cell</td></tr></tbody></table>
      <dialog open>Dialog</dialog>
      <div class="card button input ui">Generic class names</div>
    </main>
  </body>
</html>
`;

export async function buildHarness() {
  rmSync(OUTPUT, { recursive: true, force: true });
  const runDirectory = createRunDirectory("harness");
  try {
    const packages = packWorkspace(runDirectory);
    for (const system of registeredSystems()) {
      const outdir = join(OUTPUT, system.id);
      const { dir } = packages.get(system.packageName);
      const manifest = JSON.parse(readFileSync(join(dir, "design-system.json"), "utf8"));
      await esbuild.build({
        stdin: { contents: entrySource(system, manifest), resolveDir: runDirectory, loader: "tsx" },
        bundle: true,
        outdir,
        entryNames: "app",
        assetNames: "[name]-[hash]",
        format: "esm",
        platform: "browser",
        jsx: "automatic",
        define: { "process.env.NODE_ENV": '"development"' },
        loader: { ".woff2": "file" },
        nodePaths: dependencyPaths(packages),
        // One React for the page and the packed components, as in a real product.
        alias: {
          react: dirname(require.resolve("react/package.json")),
          "react-dom": dirname(require.resolve("react-dom/package.json")),
        },
        logLevel: "warning",
      });
      await esbuild.build({
        entryPoints: { system: join(dir, "dist", "index.css") },
        bundle: true,
        outdir,
        assetNames: "[name]-[hash]",
        loader: { ".woff2": "file" },
        logLevel: "warning",
      });
      writeFileSync(join(outdir, "index.html"), PAGE);
      writeFileSync(join(outdir, "host.html"), HOST_PAGE);
    }
    mkdirSync(OUTPUT, { recursive: true });
    writeFileSync(join(OUTPUT, "ready.txt"), "ready\n");
  } finally {
    removeRunDirectory(runDirectory);
  }
}

await buildHarness();
const serveIndex = process.argv.indexOf("--serve");
if (serveIndex !== -1) {
  const context = await esbuild.context({});
  const port = Number(process.argv[serveIndex + 1]);
  await context.serve({ servedir: OUTPUT, host: "127.0.0.1", port });
  process.stdout.write(`Harness: http://127.0.0.1:${port}/\n`);
}
