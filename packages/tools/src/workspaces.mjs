/**
 * The packages of a monorepo, from `pnpm-workspace.yaml` or the `workspaces`
 * field of `package.json`.
 *
 * A project configures its design system once, at the root, while each app
 * declares only the package it uses: the web app the web one, the mobile app the
 * native one. Read-only; a project that is not a monorepo has no workspaces.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { readJsonFile } from "./constants.mjs";
import { globToRegExp } from "./glob.mjs";
import { PNPM_WORKSPACE_MANIFEST } from "./package-manager.mjs";

const SKIPPED_DIRECTORY = /^(?:node_modules$|\.)/;

const isPlainObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function readPackageJson(directory) {
  try {
    const json = readJsonFile(join(directory, "package.json"));
    return isPlainObject(json) ? json : null;
  } catch {
    return null;
  }
}

/** Declared dependency names of one `package.json`. */
export function dependencyNamesOf(packageJson) {
  return ["dependencies", "devDependencies"].flatMap((field) =>
    isPlainObject(packageJson?.[field]) ? Object.keys(packageJson[field]) : [],
  );
}

const unquote = (text) => text.trim().replace(/^(["'])(.*)\1$/, "$2");
const withoutComment = (line) => line.replace(/(^|\s)#.*$/, "");

/** The `packages` list of a `pnpm-workspace.yaml`, in block or `[a, b]` form. */
function readPnpmPatterns(text) {
  const lines = text.split(/\r?\n/).map(withoutComment);
  const start = lines.findIndex((line) => /^packages\s*:/.test(line));
  if (start === -1) return [];
  const inline = /^packages\s*:\s*\[(.*)\]\s*$/.exec(lines[start]);
  if (inline !== null) return inline[1].split(",").map(unquote).filter(Boolean);
  const patterns = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim() === "") continue;
    const item = /^\s*-\s+(.+)$/.exec(line);
    if (item === null) break;
    patterns.push(unquote(item[1]));
  }
  return patterns;
}

function readPatterns(consumerRoot) {
  const manifest = join(consumerRoot, PNPM_WORKSPACE_MANIFEST);
  if (existsSync(manifest)) return readPnpmPatterns(readFileSync(manifest, "utf8"));
  const field = readPackageJson(consumerRoot)?.workspaces;
  const patterns = isPlainObject(field) ? field.packages : field;
  return Array.isArray(patterns) ? patterns.filter((entry) => typeof entry === "string") : [];
}

/** Folders below the root, no deeper than the patterns can reach. */
function* foldersBelow(root, depth, directory = root) {
  if (depth === 0) return;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || SKIPPED_DIRECTORY.test(entry.name)) continue;
    const folder = join(directory, entry.name);
    yield folder;
    yield* foldersBelow(root, depth - 1, folder);
  }
}

/**
 * @param {string} consumerRoot
 * @returns {{ name: string, path: string, directory: string, dependencyNames: string[] }[]}
 *   Sorted by `path`, which is relative to the root with forward slashes.
 */
export function listWorkspaces(consumerRoot) {
  const patterns = readPatterns(consumerRoot).map((pattern) =>
    pattern.replace(/^(!?)\.\//, "$1").replace(/\/+$/, ""),
  );
  const included = patterns.filter((pattern) => !pattern.startsWith("!"));
  if (included.length === 0) return [];
  const excluded = patterns.filter((pattern) => pattern.startsWith("!"));
  const depth = Math.max(
    ...included.map((pattern) => (pattern.includes("**") ? Infinity : pattern.split("/").length)),
  );
  const matchers = included.map(globToRegExp);
  const exceptions = excluded.map((pattern) => globToRegExp(pattern.slice(1)));
  return [...foldersBelow(consumerRoot, depth)]
    .map((directory) => ({
      directory,
      path: relative(consumerRoot, directory).split(sep).join("/"),
    }))
    .filter(
      ({ path }) =>
        matchers.some((matcher) => matcher.test(path)) &&
        !exceptions.some((matcher) => matcher.test(path)),
    )
    .flatMap(({ directory, path }) => {
      const packageJson = readPackageJson(directory);
      if (packageJson === null) return [];
      const name = typeof packageJson.name === "string" ? packageJson.name : path;
      return [{ name, path, directory, dependencyNames: dependencyNamesOf(packageJson) }];
    })
    .sort((left, right) => (left.path < right.path ? -1 : 1));
}

/** The workspace a root-relative file belongs to, or `undefined` for a root file. */
export function workspaceOfFile(workspaces, fileName) {
  return workspaces
    .filter(({ path }) => fileName.startsWith(`${path}/`))
    .sort((left, right) => right.path.length - left.path.length)[0];
}
