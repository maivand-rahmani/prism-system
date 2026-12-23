/**
 * Components a project adds to its design system: creating one and checking all.
 *
 * What a component record means, what a new component contains, and which source
 * mistakes make it unusable are decided by `@prism-system/contract/kit`. This
 * module connects those rules to a consumer project: where the files go, which
 * platforms the project has, and how a write is previewed, refused, or undone.
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, posix, relative, sep } from "node:path";

import { PLATFORMS } from "@prism-system/contract";
import {
  COMPONENT_KIT_FILENAME,
  addComponentToKit,
  additionalNameProblem,
  componentSlug,
  createComponentKit,
  inspectComponentKit,
  inspectKitSources,
  scaffoldComponent,
} from "@prism-system/contract/kit";

import { SYSTEM_ID_PATTERN, assertWithin, stripBom } from "./constants.mjs";
import { readConsumerPackageJson } from "./consumer.mjs";
import { errorCodeOf } from "./outcome.mjs";
import {
  compatibilityProblems,
  listProjectComponents,
  readProjectCatalog,
  readProjectKits,
} from "./project-catalog.mjs";
import { listWorkspaces } from "./workspaces.mjs";

/** The theme runtime every native component reads its values from. */
const NATIVE_RUNTIME_PACKAGE = "@prism-system/native-core";

/* -------------------------------------------------------------------------- */
/* Checking                                                                   */
/* -------------------------------------------------------------------------- */

/** Read a file named by a kit, or `null` when it is missing or outside the kit. */
function kitFileReader(directory) {
  return (path) => {
    try {
      const file = assertWithin(directory, join(directory, path), "Kit file");
      return statSync(file).isFile() ? readFileSync(file, "utf8") : null;
    } catch {
      return null;
    }
  };
}

/** The catalog of the project, or the reason there is no design system to compare with. */
function tryReadCatalog(cwd) {
  try {
    return { project: readProjectCatalog({ cwd }), systemError: null };
  } catch (error) {
    return { project: null, systemError: error.message };
  }
}

/** Problems of the components the project owns, for every installed package. */
function projectCompatibility(project) {
  if (project === null) return { components: [], failures: [] };
  const [target] = project.catalog.systems.flatMap(({ packages }) => Object.values(packages));
  const components = listProjectComponents(project, {
    packageName: target.package,
    platform: target.platform,
  });
  return {
    components,
    failures: components.flatMap((component) =>
      compatibilityProblems(component).map((problem) => `${component.name}: ${problem}.`),
    ),
  };
}

/**
 * Check every additional component of a project: the document, the files it
 * names, and whether the installed packages have what each component uses.
 *
 * The sources of a kit that a dependency ships belong to its owner, so only its
 * document and its compatibility are checked here.
 *
 * @param {{ cwd?: string }} [options]
 */
export function checkProjectComponents({ cwd } = {}) {
  let found;
  try {
    found = readProjectKits({ cwd });
  } catch (error) {
    return {
      ok: false,
      consumerRoot: null,
      kits: [],
      components: [],
      systemError: null,
      failures: [error.message],
      errorCode: errorCodeOf(error),
    };
  }
  const { consumerRoot } = found;
  const kits = found.kits.map(({ path, directory, owner, kit, issues }) => ({
    id: kit?.id ?? null,
    name: kit?.name ?? null,
    path,
    source: owner,
    components: kit === null ? [] : Object.keys(kit.components),
    issues:
      kit !== null && owner === null ? inspectKitSources(kit, kitFileReader(directory)) : issues,
  }));
  const { project, systemError } =
    kits.length === 0 ? { project: null, systemError: null } : tryReadCatalog(cwd);
  const { components, failures } = projectCompatibility(project);
  const documentFailures = kits.flatMap(({ path, issues }) =>
    issues.map(({ message }) => `${toPosix(relative(consumerRoot, path))}: ${message}`),
  );
  const all = [...documentFailures, ...(project?.duplicateKits ?? []), ...failures];
  return {
    ok: all.length === 0,
    consumerRoot,
    kits,
    components,
    systemError,
    failures: all,
  };
}

/* -------------------------------------------------------------------------- */
/* Planning a new component                                                   */
/* -------------------------------------------------------------------------- */

function toPosix(path) {
  return path.split(sep).join("/");
}

/** `@acme/My App` -> `my-app`, always usable as a kit id. */
function kitIdFrom(name) {
  const id = name
    .replace(/^@[^/]+\//, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^[^a-z]+|-+$/g, "");
  return id || "components";
}

function newKit(consumerRoot) {
  const pkg = readConsumerPackageJson(consumerRoot)?.json;
  const name = typeof pkg?.name === "string" && pkg.name !== "" ? pkg.name : basename(consumerRoot);
  const id = kitIdFrom(name);
  return createComponentKit({ id, name: id });
}

/** The folder a project already keeps components in, or the usual one. */
function componentsFolder(consumerRoot) {
  const existing = ["src/components", "components", "app/components"].find((folder) =>
    existsSync(join(consumerRoot, folder)),
  );
  if (existing !== undefined) return `./${existing}`;
  return existsSync(join(consumerRoot, "src")) ? "./src/components" : "./components";
}

/** `src/x/`, `./src/x` -> `./src/x`; a path that leaves the project is rejected later. */
function normalizeFolder(directory) {
  const folder = toPosix(directory.trim()).replace(/^\.\//, "").replace(/\/+$/, "");
  return `./${folder}`;
}

/** Compiler options of the project's tsconfig.json, or none when it has no readable one. */
async function readCompilerOptions(consumerRoot) {
  const path = join(consumerRoot, "tsconfig.json");
  if (!existsSync(path)) return {};
  const { getTypeScript } = await import("./usage.mjs");
  const { config } = getTypeScript().readConfigFile(path, (file) => readFileSync(file, "utf8"));
  return config?.compilerOptions ?? {};
}

/**
 * How product code imports a file: through an alias of the project such as `@/*`
 * when one covers it, and otherwise by its path from the project root.
 */
async function importPathFor({ consumerRoot, modulePath }) {
  const { baseUrl = ".", paths = {} } = await readCompilerOptions(consumerRoot);
  const file = posix.normalize(modulePath);
  for (const [alias, targets] of Object.entries(paths)) {
    for (const target of alias.endsWith("/*") && Array.isArray(targets) ? targets : []) {
      const folder = posix.relative(".", posix.join(baseUrl, target.replace(/\*$/, "")));
      const inside = posix.relative(folder, file);
      if (target.endsWith("/*") && !inside.startsWith(".."))
        return `${alias.slice(0, -1)}${inside}`;
    }
  }
  return modulePath;
}

/** Everything wrong with a request, before the project is read. */
function requestProblems({ name, summary, category, platforms, directory }) {
  const problems = [];
  const nameProblem = typeof name === "string" ? additionalNameProblem(name) : "is required.";
  if (nameProblem !== null)
    problems.push(`Component name ${JSON.stringify(name ?? "")} ${nameProblem}`);
  if (typeof summary !== "string" || summary.trim() === "") {
    problems.push("A component needs a one-sentence summary of what it is for (--summary).");
  }
  if (category !== undefined && !SYSTEM_ID_PATTERN.test(category)) {
    problems.push(`Category ${JSON.stringify(category)} must be lower-kebab-case.`);
  }
  const unknown = (platforms ?? []).filter((platform) => !PLATFORMS.includes(platform));
  if (unknown.length > 0 || platforms?.length === 0) {
    problems.push(`Platforms must be ${PLATFORMS.join(", ")}, or both.`);
  }
  if (directory !== undefined && /^(?:\/|[A-Za-z]:)|(?:^|[\\/])\.\.(?:[\\/]|$)/.test(directory)) {
    problems.push(`Folder ${JSON.stringify(directory)} must be inside the project.`);
  }
  return problems;
}

/** Platforms of the installed packages, in canonical order. */
function installedPlatforms(cwd) {
  const { catalog } = readProjectCatalog({ cwd });
  const installed = catalog.systems.flatMap(({ packages }) => Object.keys(packages));
  return PLATFORMS.filter((platform) => installed.includes(platform));
}

function readKitDocument(kitPath) {
  if (!existsSync(kitPath)) return null;
  const text = readFileSync(kitPath, "utf8");
  let raw;
  try {
    raw = JSON.parse(stripBom(text));
  } catch (error) {
    throw new Error(`${kitPath} is not valid JSON: ${error.message}`);
  }
  const issues = inspectComponentKit(raw);
  if (issues.length > 0) {
    throw new Error(
      `${kitPath} has problems that must be fixed first: ` +
        issues.map(({ message }) => message).join(" "),
    );
  }
  return { text, kit: raw };
}

/** What the project still has to do itself for the new component to run. */
function componentWarnings({ consumerRoot, platforms }) {
  if (!platforms.includes("native")) return [];
  const pkg = readConsumerPackageJson(consumerRoot)?.json ?? {};
  const isDeclared = ["dependencies", "devDependencies", "peerDependencies"].some(
    (field) => pkg[field]?.[NATIVE_RUNTIME_PACKAGE] !== undefined,
  );
  const isInWorkspace = listWorkspaces(consumerRoot).some(({ dependencyNames }) =>
    dependencyNames.includes(NATIVE_RUNTIME_PACKAGE),
  );
  return isDeclared || isInWorkspace
    ? []
    : [
        `The native source imports ${NATIVE_RUNTIME_PACKAGE}, which this project does not declare. ` +
          "Add it to dependencies.",
      ];
}

/**
 * Plan a new component without writing anything. Throws when the project cannot
 * take it: a broken kit document, a name that exists, or a file in the way.
 */
async function planProjectComponent({
  cwd,
  name,
  summary,
  category,
  platforms,
  directory,
  importPath,
}) {
  const { consumerRoot } = readProjectKits({ cwd });
  const targets =
    platforms === undefined
      ? installedPlatforms(cwd)
      : PLATFORMS.filter((platform) => platforms.includes(platform));
  const slug = componentSlug(name);
  const folder =
    directory === undefined
      ? `${componentsFolder(consumerRoot)}/${slug}`
      : normalizeFolder(directory);
  const scaffold = scaffoldComponent({
    name,
    summary: summary.trim(),
    category,
    platforms: targets,
    directory: folder,
    importPath:
      importPath ?? (await importPathFor({ consumerRoot, modulePath: `${folder}/${slug}` })),
  });

  const kitPath = join(consumerRoot, COMPONENT_KIT_FILENAME);
  const current = readKitDocument(kitPath);
  const kit = addComponentToKit(current?.kit ?? newKit(consumerRoot), name, scaffold.component);
  const files = scaffold.files.map(({ path, content }) => {
    const file = assertWithin(consumerRoot, join(consumerRoot, path), "Component file");
    if (existsSync(file)) throw new Error(`Refusing to overwrite ${path}.`);
    return { kind: "component-source", path: file, before: null, after: content, changed: true };
  });
  return {
    consumerRoot,
    name,
    platforms: targets,
    kit: { id: kit.id, path: kitPath, isNew: current === null },
    component: scaffold.component,
    files: [
      ...files,
      {
        kind: "component-kit",
        path: kitPath,
        before: current?.text ?? null,
        after: `${JSON.stringify(kit, null, 2)}\n`,
        changed: true,
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Writing                                                                    */
/* -------------------------------------------------------------------------- */

/** Create the missing folders of a file and return them, deepest first. */
function createFolders(directory) {
  const created = [];
  for (let current = directory; !existsSync(current); current = dirname(current)) {
    created.push(current);
  }
  mkdirSync(directory, { recursive: true });
  return created;
}

/** Undo a partial write: only files and empty folders this run created. */
function undoWrites({ files, folders }) {
  for (const path of files) rmSync(path, { force: true });
  for (const path of folders) {
    if (existsSync(path) && readdirSync(path).length === 0) rmdirSync(path);
  }
}

/**
 * Write the plan. New files are created exclusively and the kit document, which
 * makes the component visible, is replaced last, so a failure leaves nothing.
 */
function writePlan({ consumerRoot, files }) {
  const written = { files: [], folders: [] };
  try {
    for (const { path, before, after } of files) {
      assertWithin(consumerRoot, path, "Component write path");
      written.folders.unshift(...createFolders(dirname(path)));
      if (before === null) {
        writeFileSync(path, after, { encoding: "utf8", flag: "wx" });
        written.files.push(path);
        continue;
      }
      const temporary = `${path}.tmp-${process.pid}`;
      try {
        writeFileSync(temporary, after, { encoding: "utf8", flag: "wx" });
        renameSync(temporary, path);
      } finally {
        rmSync(temporary, { force: true });
      }
    }
  } catch (error) {
    undoWrites(written);
    throw error;
  }
}

/** Whether two plans would write the same content over the same files. */
function isSamePlan(expected, actual) {
  const material = (plan) =>
    JSON.stringify((plan?.files ?? []).map(({ path, before, after }) => [path, before, after]));
  return material(expected) === material(actual);
}

const createFailure = ({ boundary, failures, errorCode = null, plan = null, dryRun }) => ({
  ok: false,
  changed: false,
  dryRun,
  boundary,
  failures,
  errorCode,
  plan,
  changes: [],
  warnings: [],
});

/**
 * Create a component that takes every value from the installed design system, and
 * declare it in the project's `prism.components.json`.
 *
 * Existing files are never overwritten. `expectedPlan` is the plan a person
 * already accepted; when the project no longer matches it nothing is written.
 *
 * @param {{ cwd?: string, name?: string, summary?: string, category?: string,
 *   platforms?: string[], directory?: string, importPath?: string, dryRun?: boolean,
 *   expectedPlan?: object }} [options] Without `platforms`, the component is made
 *   for every platform the project has installed.
 */
export async function createProjectComponent({ dryRun = false, expectedPlan, ...request } = {}) {
  const problems = requestProblems(request);
  if (problems.length > 0) {
    return createFailure({ boundary: "arguments", failures: problems, dryRun });
  }
  let plan;
  try {
    plan = await planProjectComponent(request);
  } catch (error) {
    return createFailure({
      boundary: "plan",
      failures: [error.message],
      errorCode: errorCodeOf(error),
      dryRun,
    });
  }
  if (!dryRun && expectedPlan !== undefined && !isSamePlan(expectedPlan, plan)) {
    return createFailure({
      boundary: "precondition",
      failures: [
        "The project changed after the preview, so nothing was written. Preview the component again.",
      ],
      plan,
      dryRun,
    });
  }
  if (!dryRun) {
    try {
      writePlan(plan);
    } catch (error) {
      return createFailure({
        boundary: "files",
        failures: [`The component was not created and nothing was left behind: ${error.message}`],
        plan,
        dryRun,
      });
    }
  }
  return {
    ok: true,
    changed: !dryRun,
    dryRun,
    consumerRoot: plan.consumerRoot,
    failures: [],
    plan,
    changes: plan.files.map(({ kind, path }) => ({ kind, path })),
    warnings: componentWarnings(plan),
  };
}
