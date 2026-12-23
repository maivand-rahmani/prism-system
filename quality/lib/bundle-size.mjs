/** Bundle-size measurement and budgets for packed design systems. */
import { gzipSync } from "node:zlib";

export function gzipBytes(content) {
  return gzipSync(content, { level: 9 }).length;
}

/**
 * Compare measurements with budgets. Both are `{ [id]: { [metric]: bytes } }`.
 * A measurement with no budget fails too: a new entry must be budgeted on
 * purpose. A budget with no measurement is stale and fails as well.
 */
export function compareBudgets(measured, budgets) {
  const failures = [];
  const rows = [];
  for (const id of new Set([...Object.keys(measured), ...Object.keys(budgets)])) {
    const metrics = new Set([
      ...Object.keys(measured[id] ?? {}),
      ...Object.keys(budgets[id] ?? {}),
    ]);
    for (const metric of metrics) {
      const actual = measured[id]?.[metric];
      const limit = budgets[id]?.[metric];
      rows.push({ id, metric, actual, limit });
      if (limit === undefined) failures.push(`${id} ${metric}: ${actual} B has no budget`);
      else if (actual === undefined) failures.push(`${id} ${metric}: budget is never measured`);
      else if (actual > limit) {
        failures.push(`${id} ${metric}: ${actual} B exceeds the ${limit} B budget`);
      }
    }
  }
  return { failures, rows };
}

/** A budget that allows normal churn: 5 % headroom, rounded up to 256 bytes. */
export function suggestBudget(bytes) {
  return Math.ceil((bytes * 1.05) / 256) * 256;
}

/**
 * Measure one system: the whole root entry, a single-component import (what
 * tree shaking really saves), the token entry, and the stylesheet. React is
 * external because the consumer always owns it.
 */
export async function measureSystem({ esbuild, packages, packageName, resolveDir, nodePaths }) {
  const bundle = async (contents) => {
    const result = await esbuild.build({
      stdin: { contents, resolveDir, loader: "js" },
      bundle: true,
      minify: true,
      write: false,
      format: "esm",
      platform: "browser",
      external: ["react", "react-dom", "react/jsx-runtime"],
      nodePaths,
      logLevel: "silent",
    });
    return gzipBytes(result.outputFiles[0].contents);
  };
  const { dir } = packages.get(packageName);
  const css = await esbuild.build({
    entryPoints: [`${dir}/dist/index.css`],
    bundle: true,
    minify: true,
    write: false,
    outdir: "out",
    loader: { ".woff2": "empty" },
    logLevel: "silent",
  });
  const quoted = JSON.stringify(packageName);
  return {
    "js-all": await bundle(`export * from ${quoted};`),
    "js-button": await bundle(`export { Button } from ${quoted};`),
    "js-tokens": await bundle(`export * from ${JSON.stringify(`${packageName}/tokens`)};`),
    css: gzipBytes(css.outputFiles.find((file) => file.path.endsWith(".css")).contents),
  };
}
