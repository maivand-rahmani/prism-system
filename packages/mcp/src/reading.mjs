/**
 * The read-only tools: what the project really has installed.
 *
 * Every answer comes from the operations of `@prism-system/tools`, at the moment
 * of the call. Nothing is cached, so a package installed a second ago is seen.
 * This module chooses what an agent needs from each result; it adds no rule about
 * systems, components, or compatibility of its own.
 */

import { readFileSync } from "node:fs";

import { PLATFORMS } from "@prism-system/contract";
import { applySystem } from "@prism-system/contract/catalog";
import {
  filterComponentCatalog,
  filterIconCatalog,
  filterRecipeCatalog,
  filterTokenCatalog,
  readProjectCatalog,
  resolveConsumerPath,
} from "@prism-system/tools";
import * as z from "zod/v4";

import { readContractTypes } from "./contract-types.mjs";
import { componentDocuments, listDocuments, readDocument } from "./documents.mjs";
import { respond, respondFailure, textBlock } from "./results.mjs";

/** Findings shown at once; the rest is counted. */
const FINDING_LIMIT = 50;

const project = z
  .string()
  .optional()
  .describe('Folder of the project inside the workspace, such as "apps/web". Default: ".".');
const platform = z
  .enum(PLATFORMS)
  .optional()
  .describe(
    "Which package of the system to read when the project has both. Default: its main one.",
  );
const search = z.string().optional().describe("Words that must all occur in an entry.");
const available = z
  .boolean()
  .optional()
  .describe("Only what works with the installed version. Default: false.");

/** Whether an entry works with each installed package, and what it misses. */
const compatibilityRow = ({ package: name, status, ...missing }) => ({
  package: name,
  status,
  missing: Object.values(missing).flatMap((value) => (Array.isArray(value) ? value : [])),
});

/* -------------------------------------------------------------------------- */
/* The project                                                                */
/* -------------------------------------------------------------------------- */

function describeCatalog({ catalog, kits, recipeIndexes, problems }) {
  return {
    packages: catalog.systems.flatMap(({ packages }) =>
      Object.values(packages).map(({ package: name, version, platform, components, icons }) => ({
        package: name,
        version,
        platform,
        components: components.length,
        icons: icons.length,
      })),
    ),
    projectComponents: kits.flatMap(({ kit }) => Object.keys(kit?.components ?? {})),
    recipes: recipeIndexes.map(({ owner, index }) => ({
      from: owner ?? "this project",
      count: index?.recipes.length ?? 0,
    })),
    problems,
  };
}

function projectStatus({ project: name }, { workspace, version, allow }) {
  const server = {
    version,
    workspace: workspace.root,
    changes: allow.length === 0 ? "read-only" : { allowed: allow, eachNeedsConfirmation: true },
  };
  let opened;
  try {
    opened = workspace.openProject(name);
  } catch (error) {
    return respond({ server, problem: error.message, projects: workspace.findProjects() });
  }
  const { prism } = opened;
  const { status, connected, packageName, version: installed, reason } = prism.getProjectState();
  const catalog = prism.readCatalog();
  return respond({
    server,
    project: opened.name,
    status,
    connected,
    package: packageName,
    version: installed,
    ...(reason === null ? {} : { reason }),
    ...(catalog.ok
      ? describeCatalog(catalog)
      : { nextSteps: prism.describeOutcome("components", catalog).nextSteps }),
    projects: workspace.findProjects(),
  });
}

/* -------------------------------------------------------------------------- */
/* Components                                                                 */
/* -------------------------------------------------------------------------- */

const COMPONENT_FACTS = ["variants", "sizes", "members"];

/** One component as a short row: empty facts are left out. */
function componentRow(entry, importPath) {
  const row = { name: entry.name };
  if (entry.available !== true) row.available = false;
  if (entry.importPath !== importPath && entry.importPath) row.import = entry.importPath;
  const summary = entry.description ?? entry.summary;
  if (summary) row.summary = summary;
  for (const fact of COMPONENT_FACTS) if (entry[fact]?.length > 0) row[fact] = entry[fact];
  return row;
}

function listComponents({ search, available, platform }, { prism }) {
  const result = prism.listComponents({ platform });
  if (!result.ok) return respondFailure(prism, "components", result);
  const catalog = filterComponentCatalog(result, { search, available });
  const row = (entry) => componentRow(entry, result.package);
  return respond({
    package: result.package,
    version: result.version,
    platform: result.platform,
    import: result.package,
    matched: catalog.filter.matched,
    components: catalog.components.map(row),
    extensions: (catalog.extensions ?? []).map(row),
    projectComponents: catalog.project.components.map(row),
  });
}

/** What the shared contract says about a component on each platform. */
function describeContract(prism, name) {
  const catalog = prism.readCatalog();
  const entry = catalog.catalog?.components.find(
    (component) => component.origin === "contract" && component.name === name,
  );
  if (entry === undefined) return {};
  const { summary, web, native, availability } = entry;
  return { contract: { summary, web, native, installedIn: availability.map((at) => at.package) } };
}

/** Prop types from the installed contract, or the reason they could not be read. */
function readTypes(options) {
  try {
    const types = readContractTypes(options);
    return { blocks: types ? [textBlock(`props, from ${types.package}`, types.declarations)] : [] };
  } catch (error) {
    return { blocks: [], problem: error.message };
  }
}

function getProjectComponent({ kind: _kind, source, compatibility, ...component }) {
  return respond({
    component: { ...component, from: source ?? "this project" },
    compatibility: compatibility.map(compatibilityRow),
    documents: componentDocuments(source ?? ".", component),
  });
}

function getComponent({ name, platform }, { prism, directory }) {
  const result = prism.listComponents({ name, platform });
  if (!result.ok) return respondFailure(prism, "components", result);
  const component = result.requested;
  if (component.kind === "project") return getProjectComponent(component);
  const types = readTypes({ cwd: directory, platform: result.platform, name: component.name });
  return respond(
    {
      platform: result.platform,
      component,
      ...describeContract(prism, component.name),
      documents: componentDocuments(result.package, component),
      ...(types.problem ? { typesProblem: types.problem } : {}),
    },
    ...types.blocks,
  );
}

/* -------------------------------------------------------------------------- */
/* Icons and tokens                                                           */
/* -------------------------------------------------------------------------- */

function listIcons({ search, platform }, { prism }) {
  const result = prism.listIcons({ platform });
  if (!result.ok) return respondFailure(prism, "icons", result);
  const { icons } = filterIconCatalog(result, { search, available: true });
  return respond({
    package: result.package,
    version: result.version,
    platform: result.platform,
    supported: result.supported,
    import: result.importPath,
    icons: icons.map(({ name, exportName, category }) => ({ name, export: exportName, category })),
  });
}

/** Without a question the names are enough; every mapping would fill the context. */
const tokenNames = ({ group, tokens }) => ({ group, tokens: tokens.map(({ path }) => path) });

function listTokens({ group, search, platform }, { prism }) {
  const result = prism.listTokens({ group, platform });
  if (!result.ok) return respondFailure(prism, "tokens", result);
  const { groups } = filterTokenCatalog(result, { search });
  const isOverview = group === undefined && search === undefined;
  return respond({
    package: result.package,
    version: result.version,
    platform: result.platform,
    ...(isOverview ? { hint: "Pass group or search for the CSS, Tailwind, or native names." } : {}),
    groups: isOverview ? groups.map(tokenNames) : groups,
  });
}

/* -------------------------------------------------------------------------- */
/* Recipes                                                                    */
/* -------------------------------------------------------------------------- */

const recipeRow = (recipe) => ({
  id: recipe.id,
  title: recipe.title,
  summary: recipe.summary,
  category: recipe.category,
  states: recipe.states,
  platforms: Object.keys(recipe.platforms),
  from: recipe.source ?? "this project",
  available: recipe.available,
  ...(recipe.available ? {} : { compatibility: recipe.compatibility.map(compatibilityRow) }),
});

function listRecipes({ search, available, platform }, { prism }) {
  const result = prism.listRecipes({ platform });
  if (!result.ok) return respondFailure(prism, "recipes", result);
  const catalog = filterRecipeCatalog(result, { search, available });
  return respond({
    package: result.package,
    platform: result.platform,
    matched: catalog.filter.matched,
    recipes: catalog.recipes.map(recipeRow),
    problems: result.problems,
  });
}

/** The folder that a recipe's file names are relative to. */
function recipeFolder(directory, { source }) {
  const { recipeIndexes } = readProjectCatalog({ cwd: directory });
  return recipeIndexes.find(({ owner }) => owner === source).directory;
}

function getRecipe({ id, platform }, { prism, directory }) {
  const result = prism.listRecipes({ id, platform });
  if (!result.ok) return respondFailure(prism, "recipes", result);
  const recipe = result.requested;
  const target = recipe.platforms[result.platform];
  const details = {
    ...recipeRow(recipe),
    system: result.package,
    platform: result.platform,
    supports: recipe.supports,
    accessibility: recipe.accessibility,
    compatibility: recipe.compatibility.map(compatibilityRow),
  };
  if (target === undefined) {
    const failures = [`Recipe "${id}" has no ${result.platform} source.`];
    return respondFailure(prism, "recipes", { ok: false, failures }, { recipe: details });
  }
  const folder = recipeFolder(directory, recipe);
  const files = (target.files ?? [target.source]).map((path) => ({
    path,
    code: readFileSync(resolveConsumerPath(folder, path), "utf8"),
  }));
  return respond(
    { ...details, target },
    ...files.map(({ path, code }) => textBlock(path, applySystem(code, result.package))),
  );
}

/* -------------------------------------------------------------------------- */
/* Documents                                                                  */
/* -------------------------------------------------------------------------- */

function readDocs({ document }, { directory }) {
  if (document === undefined) {
    return respond({ documents: listDocuments(directory).map(({ id }) => id) });
  }
  const { text } = readDocument(directory, document);
  return respond({ document }, textBlock(document, text));
}

/* -------------------------------------------------------------------------- */
/* Diagnostics                                                                */
/* -------------------------------------------------------------------------- */

const findingsOf = (checks) => checks.find(({ id }) => id === "usage")?.report?.findings ?? [];

function checkProject({ css, entry }, { prism }) {
  const result = prism.runCheck({ cssPath: css, entry });
  if (result.checks.length === 0) return respondFailure(prism, "check", result);
  const findings = findingsOf(result.checks);
  const { suggestions } = prism.runRecovery({ cssPath: css, entry });
  return respond({
    healthy: result.ok,
    package: result.package,
    version: result.version,
    counts: result.counts,
    checks: result.checks.map(({ id, status, detail }) => ({ id, status, detail })),
    findings: findings.slice(0, FINDING_LIMIT),
    ...(findings.length > FINDING_LIMIT
      ? { findingsNotShown: findings.length - FINDING_LIMIT }
      : {}),
    repairs: suggestions.map(({ id, label, reason, executable }) => ({
      id,
      label,
      reason,
      appliesWithRecover: executable === true,
    })),
  });
}

/* -------------------------------------------------------------------------- */
/* Published systems                                                          */
/* -------------------------------------------------------------------------- */

function describePublished({ package: name, version, manifest }) {
  return {
    package: name,
    version,
    platform: manifest.platform ?? "web",
    name: manifest.name,
    components: Object.keys(manifest.components),
    extensions: Object.keys(manifest.extensions ?? {}),
    icons: manifest.publicApi["./icons"]?.length ?? 0,
  };
}

async function findSystems({ query, package: packageName, version }, { prism }) {
  if (packageName === undefined) {
    const result = await prism.searchSystems({ query });
    if (!result.ok) return respondFailure(prism, "search", result);
    const { registry, results, warnings } = result;
    return respond({ registry, systems: results, warnings });
  }
  const result = await prism.inspectSystem({ packageName, version });
  if (!result.ok) return respondFailure(prism, "info", result);
  return respond(describePublished(result));
}

/* -------------------------------------------------------------------------- */

/**
 * Every read-only tool. `online` marks the one that asks the npm registry; all
 * others work without a network. `anyFolder` runs without an opened project.
 */
export const READING_TOOLS = [
  {
    name: "project_status",
    title: "Prism project status",
    description:
      "Start here. Which design system the project has installed, for which platforms, whether " +
      "it is connected, which components and recipes the project adds, what is wrong, and which " +
      "other projects of the workspace use Prism.",
    input: { project },
    anyFolder: true,
    run: projectStatus,
  },
  {
    name: "list_components",
    title: "Prism components",
    description:
      "Components of the installed design system and of the project itself, with their variants " +
      "and sizes. available: false means the installed version does not have it.",
    input: { project, search, available, platform },
    run: listComponents,
  },
  {
    name: "get_component",
    title: "One Prism component",
    description:
      "One component before you use it: import path, variants, sizes, compound members, prop " +
      "types from the installed contract, compatibility, and the documents that describe it.",
    input: { project, name: z.string().describe('For example "Button".'), platform },
    run: getComponent,
  },
  {
    name: "list_icons",
    title: "Prism icons",
    description: "Icons the installed design system really ships, with their export names.",
    input: { project, search, platform },
    run: listIcons,
  },
  {
    name: "list_tokens",
    title: "Prism design tokens",
    description:
      "Design token names, and with group or search also their CSS variables, Tailwind " +
      "utilities, or native paths. Use them instead of literal colors, sizes, and shadows.",
    input: {
      project,
      group: z.string().optional().describe('For example "themes", "spacing", or "radius".'),
      search,
      platform,
    },
    run: listTokens,
  },
  {
    name: "list_recipes",
    title: "Prism recipes",
    description:
      "Tested screens to copy, such as sign-in, settings, or a data table, and whether each one " +
      "works with the installed design system. Look here before building a screen from zero.",
    input: { project, search, available, platform },
    run: listRecipes,
  },
  {
    name: "get_recipe",
    title: "One Prism recipe",
    description:
      "The source files of one recipe, with imports already pointed at the installed design " +
      "system. Copy them into the project, then replace the texts and connect the data.",
    input: { project, id: z.string().describe('For example "sign-in".'), platform },
    run: getRecipe,
  },
  {
    name: "read_docs",
    title: "Prism documents",
    description:
      "Documents shipped with the installed design system and the project's own components: " +
      "usage rules, guides, and examples. Without document it lists what can be read.",
    input: {
      project,
      document: z.string().optional().describe("An id from the list or from get_component."),
    },
    run: readDocs,
  },
  {
    name: "check_project",
    title: "Check a Prism project",
    description:
      "Offline diagnosis of the project: installation, configuration, literal styles that " +
      "bypass the design system, project components, and which repairs apply. Run it after a " +
      "change to the interface.",
    input: {
      project,
      css: z.string().optional().describe("The project's main CSS file, to check its imports."),
      entry: z
        .string()
        .optional()
        .describe("A source file or an extension of the system to check."),
    },
    run: checkProject,
  },
  {
    name: "find_systems",
    title: "Published Prism systems",
    description:
      "Design systems published on npm. With package it describes one release. Uses the network " +
      "and changes nothing.",
    input: {
      project,
      query: z.string().optional(),
      package: z.string().optional().describe('A package or a system id, such as "system-a".'),
      version: z.string().optional().describe("Exact version. Default: the latest."),
    },
    online: true,
    run: findSystems,
  },
];
