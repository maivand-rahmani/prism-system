#!/usr/bin/env node
/**
 * Keep the behavior in `templates/design-system-native` equal to the reference
 * native package.
 *
 * A new native package starts with the components of `packages/system-plr-native`
 * in a neutral look. Files that decide the look or name the system belong to the
 * template ({@link TEMPLATE_OWNED_FILES}); every other file is a copy, so a fix of a
 * gesture, a focus ring, or a line height reaches the next system too.
 *
 *   node scripts/sync-native-template.mjs [--write]
 *
 * Without `--write` it reports drift and exits non-zero. A copy that must look
 * different in a new system moves to the list below instead of being edited.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { repoRoot } from "./register-design-system.mjs";

export const REFERENCE_PACKAGE = "packages/system-plr-native";
export const NATIVE_TEMPLATE = "templates/design-system-native";

/** The look and the identity of a new system. */
export const TEMPLATE_OWNED_FILES = Object.freeze([
  "AGENTS.md",
  "README.md",
  "design-system.source.json",
  "package.json",
  "src/components/badge.tsx",
  "src/components/button.tsx",
  "src/components/card.tsx",
  "src/components/tabs.tsx",
  "src/components/text.tsx",
  "src/design-system.ts",
  "src/index.ts",
  "src/internal/color.ts",
  "test/actions.test.tsx",
  "test/render.tsx",
]);
/** Written for every package by the generator, so no template has them. */
const GENERATED_FILES = [
  "CHANGELOG.md",
  "design-system.json",
  "src/tokens/index.ts",
  "src/version.ts",
];

/** Every copied file with its reference content and its place in the template. */
export function copiedFiles(root = repoRoot()) {
  const listed = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "--", REFERENCE_PACKAGE],
    { cwd: root, encoding: "utf8" },
  );
  return listed
    .split("\n")
    .filter((path) => path && existsSync(join(root, path)))
    .map((path) => path.slice(REFERENCE_PACKAGE.length + 1))
    .filter((file) => !TEMPLATE_OWNED_FILES.includes(file) && !GENERATED_FILES.includes(file))
    .map((file) => ({
      file,
      path: join(root, NATIVE_TEMPLATE, `${file}.template`),
      content: readFileSync(join(root, REFERENCE_PACKAGE, file), "utf8"),
    }));
}

/** Copies that are missing or old, and template files whose reference is gone (`content: null`). */
export function findDrift(root = repoRoot()) {
  const copies = copiedFiles(root);
  const known = new Set([...TEMPLATE_OWNED_FILES, ...copies.map(({ file }) => file)]);
  const template = join(root, NATIVE_TEMPLATE);
  const orphans = readdirSync(template, { recursive: true })
    .map((path) => String(path).split(sep).join("/"))
    .filter((path) => path.endsWith(".template") && !known.has(path.slice(0, -".template".length)))
    .map((path) => ({
      file: path.slice(0, -".template".length),
      path: join(template, path),
      content: null,
    }));
  const outdated = copies.filter(
    ({ path, content }) => !existsSync(path) || readFileSync(path, "utf8") !== content,
  );
  return [...outdated, ...orphans];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const drift = findDrift();
  const names = drift.map(({ file }) => `  ${file}\n`).join("");
  if (drift.length === 0) {
    process.stdout.write("The native template matches the reference package.\n");
  } else if (process.argv.includes("--write")) {
    for (const { path, content } of drift) {
      if (content === null) {
        rmSync(path);
        continue;
      }
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
    process.stdout.write(`Synced ${drift.length} file(s) in ${NATIVE_TEMPLATE}:\n${names}`);
  } else {
    process.stderr.write(
      `${NATIVE_TEMPLATE} differs from ${REFERENCE_PACKAGE}:\n${names}` +
        "Run node scripts/sync-native-template.mjs --write.\n",
    );
    process.exitCode = 1;
  }
}
