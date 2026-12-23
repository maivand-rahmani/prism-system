#!/usr/bin/env node
/**
 * Make a new design system on both platforms, the way a person would, and check it.
 *
 *   node quality/scripts/check-new-system.mjs [--no-browser] [--keep]
 *
 * Works on a copy of the sources outside the repository, so nothing is left behind:
 * `ds:create`, `pnpm install`, `ds:check`, formatting, a production build of Showcase,
 * and the browser checks of components for the new system alone.
 *
 * The registered systems are checked by their own jobs; this one guards the templates.
 */
import { cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";

import { runCommand } from "../../scripts/check-custom-components.mjs";
import { assertSucceeded, createReport } from "../lib/consumer.mjs";
import { ROOT, createRunDirectory, removeRunDirectory } from "../lib/packed.mjs";

/** Sorts before every registered system, so applications open with it. */
const ID = "a-new-system";
/** Installed and built files: the copy makes its own. */
const SKIPPED = new Set([".git", ".generated", ".next", ".turbo", "TEMP", "dist", "node_modules"]);

const { values: options } = parseArgs({
  options: {
    "no-browser": { type: "boolean", default: false },
    keep: { type: "boolean", default: false },
  },
});
const report = createReport("New design system", "new-system.md");
const tempRoot = join(tmpdir(), "prism-quality");
const runDirectory = createRunDirectory("new-system", tempRoot);
const copy = join(runDirectory, "prism");

const STEPS = [
  ["pnpm install", ["install", "--frozen-lockfile"]],
  ["ds:create for the web and React Native", ["ds:create", ID, "--platforms", "web,native"]],
  ["pnpm install with the new packages", ["install", "--no-frozen-lockfile"]],
  ["ds:check of both packages", ["ds:check", ID]],
  ["formatting", ["exec", "prettier", "--check", `packages/${ID}`, `packages/${ID}-native`]],
  [
    "production build of the packages and Showcase",
    ["build", "--filter", "./packages/*", "--filter", "@prism-system/showcase"],
  ],
];
if (!options["no-browser"]) {
  STEPS.push([
    "accessibility, focus, layout, and touch in Chromium",
    ["quality:components", "--grep", ID],
  ]);
}

try {
  cpSync(ROOT, copy, { recursive: true, filter: (path) => !SKIPPED.has(basename(path)) });
  for (const [name, args] of STEPS) {
    const result = runCommand("pnpm", args, { cwd: copy, timeout: 900_000 });
    await report.check(name, () => assertSucceeded(result));
    // The next steps build on this one.
    if (result.status !== 0) break;
  }
} finally {
  if (options.keep) process.stdout.write(`Kept ${runDirectory}\n`);
  else removeRunDirectory(runDirectory, tempRoot);
}

if (options["no-browser"]) report.notChecked("appearance and touch in a browser");
report.notChecked("the new system on a phone or a simulator");
report.finish();
