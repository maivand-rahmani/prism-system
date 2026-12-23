#!/usr/bin/env node
/**
 * Render the design-system template for Studio's preview.
 *
 * A new system starts from `templates/design-system`, so Studio previews those
 * components, not another system's. The real generator renders them into the
 * git-ignored `.generated/` directory before every dev, build, and typecheck.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(app, "../..");
const output = join(app, ".generated");

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
const result = spawnSync(
  process.execPath,
  [
    join(root, "scripts/create-design-system.mjs"),
    "starter",
    "--name",
    "New system",
    "--output",
    output,
    "--no-register",
  ],
  { cwd: root, encoding: "utf8" },
);
if (result.status !== 0) {
  process.stderr.write(result.stderr || String(result.error));
  process.exit(1);
}
