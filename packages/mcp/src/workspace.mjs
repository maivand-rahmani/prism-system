/**
 * The boundary of the server: one workspace folder, and the projects inside it.
 *
 * Every tool names its project by a path relative to the workspace. A path that
 * leaves it, also through a symlink, is refused before anything is read.
 */

import { existsSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { PROJECT_STATES, createPrismOperations, resolveConsumerPath } from "@prism-system/tools";

/** `apps/web` and `packages/group/name` are found; anything deeper is named explicitly. */
const SEARCH_DEPTH = 3;
/** A home folder opened by mistake must not be walked for minutes. */
const SEARCH_LIMIT = 2_000;
const SKIPPED = new Set(["node_modules", "dist", "build", "out", "coverage", "vendor"]);

const isProject = (directory) => existsSync(join(directory, "package.json"));

function childDirectories(directory) {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .filter(({ name }) => !name.startsWith(".") && !SKIPPED.has(name))
      .map(({ name }) => join(directory, name))
      .sort();
  } catch {
    return [];
  }
}

export function createWorkspace(folder) {
  const root = realpathSync(folder);
  if (!statSync(root).isDirectory()) throw new Error(`The workspace is not a folder: ${folder}.`);

  /** A path as the agent should write it: relative, with forward slashes. */
  const nameOf = (path) => relative(root, path).split(sep).join("/") || ".";

  /** Refuse any path outside the workspace, following symlinks. */
  const contain = (path) => resolveConsumerPath(root, nameOf(path));

  function openProject(name = ".") {
    let directory;
    try {
      directory = resolveConsumerPath(root, name);
    } catch {
      throw new Error(`Project ${JSON.stringify(name)} is outside the workspace ${root}.`);
    }
    if (!isProject(directory)) {
      throw new Error(
        `There is no package.json in ${JSON.stringify(name)}. Call project_status to see the ` +
          `projects of the workspace ${root}.`,
      );
    }
    return { name: nameOf(directory), directory, prism: createPrismOperations({ cwd: directory }) };
  }

  /** Projects of the workspace that already use a Prism design system. */
  function findProjects() {
    const found = [];
    let level = [root];
    let visited = 0;
    for (let depth = 0; depth <= SEARCH_DEPTH && visited < SEARCH_LIMIT; depth += 1) {
      const directories = level.slice(0, SEARCH_LIMIT - visited);
      visited += directories.length;
      found.push(...directories.filter(isProject));
      level = directories.flatMap(childDirectories);
    }
    return found.flatMap((directory) => {
      const state = createPrismOperations({ cwd: directory }).getProjectState();
      if (state.status === PROJECT_STATES.EMPTY) return [];
      return [{ project: nameOf(directory), status: state.status, package: state.packageName }];
    });
  }

  return { root, nameOf, contain, openProject, findProjects };
}
