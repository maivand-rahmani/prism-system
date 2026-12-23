/**
 * Pack the real workspace packages once per run and stage them the way a
 * registry install would lay them out. Every quality check reads these files,
 * never the workspace sources.
 */
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { runCommand } from "../../scripts/check-custom-components.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const TEMP_ROOT = join(ROOT, "TEMP", "quality");

export function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Registered systems, in registry order; the registry is the only list. */
export function registeredSystems(root = ROOT) {
  return readJson(join(root, "config", "design-systems.json")).designSystems;
}

/** Node programs, not UI: they have packed checks of their own. */
const TOOLING = ["@prism-system/tools", "@prism-system/mcp"];
const isTooling = ({ pkg }) => TOOLING.includes(pkg.name);

function publicPackages(root) {
  return readdirSync(join(root, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(root, "packages", entry.name))
    .filter((dir) => existsSync(join(dir, "package.json")))
    .map((dir) => ({ dir, pkg: readJson(join(dir, "package.json")) }))
    .filter(({ pkg }) => pkg.private !== true)
    .sort((a, b) => a.pkg.name.localeCompare(b.pkg.name));
}

/**
 * Publishable UI packages: every non-private `packages/*` entry except the CLI
 * (`ds:check-tools`) and the MCP server (`quality:mcp`).
 */
export const publishablePackages = (root = ROOT) =>
  publicPackages(root).filter((entry) => !isTooling(entry));

function mustRun(command, args, options, label) {
  const result = runCommand(command, args, options);
  if (result.status !== 0) {
    const detail = [result.error?.message, result.stdout, result.stderr].filter(Boolean).join("\n");
    throw new Error(`${label} failed:\n${detail}`);
  }
  return result;
}

/** Create a fresh `TEMP/quality/<name>-<uuid>` directory; never reuses one. */
export function createRunDirectory(name, tempRoot = TEMP_ROOT) {
  mkdirSync(tempRoot, { recursive: true });
  const directory = join(tempRoot, `${name}-${randomUUID()}`);
  mkdirSync(directory);
  return directory;
}

export function removeRunDirectory(directory, tempRoot = TEMP_ROOT) {
  const inside = relative(tempRoot, directory);
  if (inside === "" || inside.startsWith("..")) {
    throw new Error(`Refusing to delete ${directory}: it is outside ${tempRoot}`);
  }
  rmSync(directory, { recursive: true, force: true });
}

/** Pack every publishable UI package. See {@link packPackages}. */
export const packWorkspace = (runDirectory, root = ROOT) =>
  packPackages(runDirectory, publishablePackages(root));

/** Pack the CLI and the MCP server. See {@link packPackages}. */
export const packTooling = (runDirectory, root = ROOT) =>
  packPackages(runDirectory, publicPackages(root).filter(isTooling));

/**
 * Pack packages into `<runDirectory>/pack` and unpack each tarball into
 * `<runDirectory>/node_modules/<name>`.
 *
 * Returns a map of package name to `{ dir, pkg, tarball, sourceDir }`.
 */
function packPackages(runDirectory, entries) {
  const packDir = join(runDirectory, "pack");
  mkdirSync(packDir, { recursive: true });
  const packages = new Map();
  for (const { dir: sourceDir, pkg } of entries) {
    if (pkg.scripts?.build && !existsSync(join(sourceDir, "dist"))) {
      throw new Error(`${pkg.name} has no dist/; run pnpm build first`);
    }
    const before = new Set(readdirSync(packDir));
    mustRun(
      "pnpm",
      ["pack", "--pack-destination", packDir],
      { cwd: sourceDir },
      `pnpm pack ${pkg.name}`,
    );
    const created = readdirSync(packDir).filter((file) => !before.has(file));
    if (created.length !== 1) {
      throw new Error(`pnpm pack ${pkg.name} produced ${created.length} files`);
    }
    const tarball = join(packDir, created[0]);
    const extractDir = join(runDirectory, "extract", created[0]);
    mkdirSync(extractDir, { recursive: true });
    mustRun("tar", ["-xzf", tarball, "-C", extractDir], {}, `tar ${created[0]}`);
    const dir = join(runDirectory, "node_modules", ...pkg.name.split("/"));
    mkdirSync(dirname(dir), { recursive: true });
    renameSync(join(extractDir, "package"), dir);
    packages.set(pkg.name, {
      dir,
      pkg: readJson(join(dir, "package.json")),
      tarball,
      sourceDir,
    });
  }
  return packages;
}

/**
 * Third-party packages stay in the workspace install, so the staged tarballs
 * resolve them through these fallback directories (esbuild `nodePaths`).
 */
export function dependencyPaths(packages) {
  return [...packages.values()]
    .map(({ sourceDir }) => join(sourceDir, "node_modules"))
    .filter((dir) => existsSync(dir));
}
