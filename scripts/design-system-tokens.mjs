#!/usr/bin/env node
/**
 * Token artifacts on disk.
 *
 * A design system owns its visual language in `tokens.source.json`. Validation,
 * reference resolution, and rendering live in the platform-neutral token engine
 * (`@prism-system/contract/tokens`), which Studio and the CLI use too. This
 * module re-exports the rendering half for the factory scripts and compares the
 * rendered artifacts with the files a package has checked in:
 *
 *   src/tokens/index.ts      the public TypeScript token export (refs resolved)
 *   src/styles/tokens.css    system-prefixed CSS custom properties (light/dark)
 *   src/styles/tailwind.css  a standalone Tailwind v4 `@theme` bridge
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { TOKENS_SOURCE_FILENAME } from "../packages/contract/src/tokens/source.js";

export * from "../packages/contract/src/tokens/render.js";

/**
 * Compare freshly rendered artifact descriptors against the on-disk files.
 * Reports a missing or drifted artifact for each mismatch.
 *
 * @returns {{ ok: boolean, failures: string[], artifacts: Record<string, { relativePath: string, ok: boolean, actual: string | null }> }}
 */
export function checkTokenArtifactFiles({ id, packageDir, files }) {
  const failures = [];
  const artifacts = {};
  for (const file of files) {
    const absolutePath = join(packageDir, file.relativePath);
    if (!existsSync(absolutePath)) {
      failures.push(
        `Missing generated token artifact ${file.relativePath}; regenerate it with ` +
          `"pnpm ds:manifest ${id} --write".`,
      );
      artifacts[file.key] = { relativePath: file.relativePath, ok: false, actual: null };
      continue;
    }
    const actual = readFileSync(absolutePath, "utf8");
    if (actual !== file.content) {
      failures.push(
        `Generated token artifact ${file.relativePath} is out of date with ` +
          `${TOKENS_SOURCE_FILENAME}; regenerate it with "pnpm ds:manifest ${id} --write".`,
      );
      artifacts[file.key] = { relativePath: file.relativePath, ok: false, actual };
      continue;
    }
    artifacts[file.key] = { relativePath: file.relativePath, ok: true, actual };
  }
  return { ok: failures.length === 0, failures, artifacts };
}
