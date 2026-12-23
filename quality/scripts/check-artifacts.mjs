#!/usr/bin/env node
/**
 * Static quality checks over packed artifacts: dependency boundaries per
 * platform, CSS containment, and bundle size. No browser and no network.
 *
 *   node quality/scripts/check-artifacts.mjs [--write-budgets]
 *
 * `--write-budgets` replaces budgets.json with the current sizes plus headroom.
 * Review that diff like any other change: it is the size decision.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as esbuild from "esbuild";

import { compareBudgets, measureSystem, suggestBudget } from "../lib/bundle-size.mjs";
import { collectCssLeaks } from "../lib/css-scope.mjs";
import { inspectEntry, platformsForEntry, undeclaredTypeImports } from "../lib/module-graph.mjs";
import {
  ROOT,
  createRunDirectory,
  dependencyPaths,
  packWorkspace,
  readJson,
  registeredSystems,
  removeRunDirectory,
} from "../lib/packed.mjs";

const BUDGETS = join(ROOT, "quality", "budgets.json");
const REPORT_DIR = join(ROOT, "quality", "report");
const writeBudgets = process.argv.includes("--write-budgets");

const failures = [];
const lines = ["# Packed artifacts", ""];
const checked = { web: 0, native: 0, neutral: 0 };
const runDirectory = createRunDirectory("artifacts");

try {
  const packages = packWorkspace(runDirectory);

  lines.push("## Dependency boundaries", "", "| Entry | Platform | Files | External packages |");
  lines.push("| --- | --- | --- | --- |");
  for (const [packageName, { dir, pkg }] of packages) {
    failures.push(
      ...undeclaredTypeImports({ dir, pkg }).map(
        (name) => `${packageName}: its types import ${name}, which package.json does not declare`,
      ),
    );
    for (const [entry, target] of Object.entries(pkg.exports ?? {})) {
      for (const platform of platformsForEntry(packageName, entry, target)) {
        const result = inspectEntry({ packages, packageName, entry, platform });
        checked[platform] += 1;
        failures.push(...result.failures);
        const name = entry === "." ? packageName : packageName + entry.slice(1);
        lines.push(
          `| ${name} | ${platform} | ${result.files} | ${result.externals.join(", ") || "none"} |`,
        );
      }
    }
  }
  if (checked.native === 0) {
    lines.push("", "NOT CHECKED: no packed package publishes a native entry.");
  }

  const systems = registeredSystems();
  lines.push("", "## CSS containment", "");
  for (const system of systems) {
    const css = readFileSync(join(packages.get(system.packageName).dir, "dist/index.css"), "utf8");
    const leaks = collectCssLeaks(css, { uiClass: system.uiClass });
    failures.push(...leaks.map((leak) => `${system.id} CSS: ${leak}`));
    lines.push(`- ${system.id}: ${leaks.length === 0 ? "contained" : `${leaks.length} leaks`}`);
  }

  const measured = {};
  for (const system of systems) {
    measured[system.id] = await measureSystem({
      esbuild,
      packages,
      packageName: system.packageName,
      resolveDir: runDirectory,
      nodePaths: dependencyPaths(packages),
    });
  }
  if (writeBudgets) {
    const budgets = Object.fromEntries(
      Object.entries(measured).map(([id, metrics]) => [
        id,
        Object.fromEntries(
          Object.entries(metrics).map(([metric, bytes]) => [metric, suggestBudget(bytes)]),
        ),
      ]),
    );
    writeFileSync(BUDGETS, `${JSON.stringify(budgets, null, 2)}\n`);
  }
  const comparison = compareBudgets(measured, readJson(BUDGETS));
  failures.push(...comparison.failures);
  lines.push("", "## Size, gzip bytes", "", "| System | Metric | Actual | Budget |");
  lines.push("| --- | --- | --- | --- |");
  for (const row of comparison.rows) {
    lines.push(`| ${row.id} | ${row.metric} | ${row.actual ?? "—"} | ${row.limit ?? "—"} |`);
  }
} finally {
  removeRunDirectory(runDirectory);
}

lines.push("", failures.length === 0 ? "Result: PASS" : `Result: FAIL (${failures.length})`);
lines.push(...failures.map((failure) => `- ${failure}`));
mkdirSync(REPORT_DIR, { recursive: true });
writeFileSync(join(REPORT_DIR, "artifacts.md"), `${lines.join("\n")}\n`);
process.stdout.write(`${lines.join("\n")}\n`);
process.exitCode = failures.length === 0 ? 0 : 1;
