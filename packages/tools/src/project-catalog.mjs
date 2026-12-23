/**
 * Everything a project can build with, in one offline answer: the installed
 * design-system packages, the components the project or its packages add, and the
 * installed recipes, each with its compatibility.
 *
 * The rules and the result shape belong to `@prism-system/contract/catalog`, the
 * same join that Showcase and Studio use. This module only finds the documents on
 * disk: it reads JSON, never runs package code, and never uses the network.
 */

import { existsSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { PLATFORMS } from "@prism-system/contract";
import { createCatalog, inspectRecipeIndex } from "@prism-system/contract/catalog";
import { COMPONENT_KIT_FILENAME, inspectComponentKit } from "@prism-system/contract/kit";

import { readJsonFile } from "./constants.mjs";
import {
  readConsumerPackageJson,
  readInstalledSystem,
  resolveCompanionPackage,
  resolveConsumerRoot,
  resolveDirectInstalledPackageDir,
} from "./consumer.mjs";
import { manifestPlatform } from "./manifest.mjs";
import { ERROR_CODES, codedError } from "./outcome.mjs";
import { didYouMean } from "./suggest.mjs";
import { dependencyNamesOf, listWorkspaces } from "./workspaces.mjs";

/** The recipe index at the root of a project or of a package that ships recipes. */
export const RECIPE_INDEX_FILENAME = "recipes.json";
/** Part of the `$schema` of every Prism recipe index. */
const RECIPE_SCHEMA_MARK = "prism-system/schemas/recipes.schema.json";
const PRISM_SCOPE = "@prism-system/";

/** Every package that one `package.json` declares and that is linked beside it. */
function linkedPackages(root, names) {
  return names.flatMap((name) => {
    const directory = resolveDirectInstalledPackageDir(root, name);
    return directory === null ? [] : [{ name, directory }];
  });
}

/** The workspaces of the project and every package it or they declare, each once. */
function declaredPackages(consumerRoot) {
  const workspaces = listWorkspaces(consumerRoot);
  const own = dependencyNamesOf(readConsumerPackageJson(consumerRoot)?.json);
  const found = [
    ...workspaces.map(({ name, directory }) => ({ name, directory })),
    ...linkedPackages(consumerRoot, own),
    ...workspaces.flatMap(({ directory, dependencyNames }) =>
      linkedPackages(directory, dependencyNames),
    ),
  ];
  const names = found.map(({ name }) => name);
  return found.filter(({ name }, index) => names.indexOf(name) === index);
}

/** Read one document with its inspector: the value, or the reasons it cannot be used. */
function readDocument(path, inspect) {
  let raw;
  try {
    raw = readJsonFile(path);
  } catch (error) {
    return { value: null, issues: [{ path: "", message: `is not valid JSON: ${error.message}` }] };
  }
  const issues = inspect(raw);
  return { value: issues.length === 0 ? raw : null, issues };
}

/** The project itself, with the owner `null`, and then every package it declares. */
function documentPlaces(consumerRoot) {
  return [
    { owner: null, directory: consumerRoot },
    ...declaredPackages(consumerRoot).map(({ name, directory }) => ({ owner: name, directory })),
  ];
}

/**
 * Component kits of the project itself and of its declared packages. `owner` is
 * `null` for the project's own document.
 *
 * @returns {{ path: string, directory: string, owner: string | null, kit: object | null,
 *   issues: { path: string, message: string }[] }[]}
 */
export function findComponentKits({ consumerRoot }) {
  return documentPlaces(consumerRoot).flatMap(({ owner, directory }) => {
    const path = join(directory, COMPONENT_KIT_FILENAME);
    if (!existsSync(path)) return [];
    const { value, issues } = readDocument(path, inspectComponentKit);
    return [{ path, directory, owner, kit: value, issues }];
  });
}

/** A product may keep an unrelated `recipes.json`, such as cooking recipes. */
const isRecipeIndex = (path) => readFileSync(path, "utf8").includes(RECIPE_SCHEMA_MARK);

/** Files that a recipe of the project itself names and that are not there. */
function missingRecipeFiles(directory, index) {
  return (index?.recipes ?? []).flatMap(({ id, platforms }) =>
    Object.values(platforms)
      .flatMap(({ source, files = [source] }) => files)
      .filter((file) => !existsSync(join(directory, file)))
      .map((file) => ({
        path: id,
        message: `recipe "${id}" names ${file}, which does not exist.`,
      })),
  );
}

/**
 * Recipe indexes of the project itself and of its declared packages. `owner` is
 * `null` for the project's own index.
 */
function findRecipeIndexes({ consumerRoot }) {
  return documentPlaces(consumerRoot).flatMap(({ owner, directory }) => {
    const path = join(directory, RECIPE_INDEX_FILENAME);
    if (!existsSync(path)) return [];
    if (!owner?.startsWith(PRISM_SCOPE) && !isRecipeIndex(path)) return [];
    const { value, issues } = readDocument(path, inspectRecipeIndex);
    const missing = owner === null ? missingRecipeFiles(directory, value) : [];
    return [{ owner, directory, path, index: value, issues: [...issues, ...missing] }];
  });
}

/** The installed packages of the project's design system, web package first. */
function installedManifests(consumerRoot, { packageName, manifest }) {
  const companion = resolveCompanionPackage({ consumerRoot, packageName });
  const rank = (entry) => PLATFORMS.indexOf(manifestPlatform(entry));
  const manifests = [manifest, companion?.installed?.manifest].filter(Boolean);
  return {
    manifests: manifests.sort((left, right) => rank(left) - rank(right)),
    problems: companion?.error === undefined ? [] : [companion.error],
  };
}

const describeIssues = (label, issues) => issues.map(({ message }) => `${label}: ${message}`);

/** Kits whose id is already taken by an earlier one cannot be told apart. */
function uniqueKits(kits) {
  const owners = new Map();
  const problems = [];
  const unique = kits.filter(({ kit, path }) => {
    if (kit === null) return false;
    if (owners.has(kit.id)) {
      problems.push(`${path}: uses the kit id "${kit.id}", which ${owners.get(kit.id)} also uses.`);
      return false;
    }
    owners.set(kit.id, path);
    return true;
  });
  return { unique, problems };
}

/**
 * Join everything installed in one project.
 *
 * A document that cannot be used never hides the rest: it is left out of
 * `catalog` and explained in `problems`.
 *
 * @param {{ cwd?: string }} [options]
 * @returns {{ consumerRoot: string, packageName: string, version: string, catalog: object,
 *   kits: object[], recipeIndexes: object[], duplicateKits: string[], problems: string[] }}
 */
export function readProjectCatalog({ cwd } = {}) {
  const system = readInstalledSystem({ cwd });
  const { consumerRoot } = system;
  const { manifests, problems } = installedManifests(consumerRoot, system);
  const kits = findComponentKits({ consumerRoot });
  const recipeIndexes = findRecipeIndexes({ consumerRoot });
  const { unique, problems: duplicateKits } = uniqueKits(kits);
  return {
    consumerRoot,
    packageName: system.packageName,
    version: system.version,
    catalog: createCatalog({
      manifests,
      kits: unique.map(({ kit }) => kit),
      recipes: recipeIndexes.flatMap(({ index }) => index?.recipes ?? []),
    }),
    kits,
    recipeIndexes,
    duplicateKits,
    problems: [
      ...problems,
      ...duplicateKits,
      ...kits.flatMap(({ path, issues }) => describeIssues(path, issues)),
      ...recipeIndexes.flatMap(({ path, issues }) => describeIssues(path, issues)),
    ],
  };
}

/** Whether an entry is ready with one installed package. */
const isReadyWith = (entry, packageName) =>
  entry.compatibility.some(
    (compatibility) => compatibility.package === packageName && compatibility.status === "ready",
  );

/** One sentence for each installed package that cannot use an entry, or none. */
export function compatibilityProblems({ compatibility }) {
  return compatibility
    .filter(({ status }) => status === "missing-parts")
    .map(({ package: packageName, ...missing }) => {
      const parts = [
        ["components", missing.missingComponents],
        ["icons", missing.missingIcons],
        ["tokens", missing.missingTokens],
        ["additional components", missing.missingAdditional],
      ].filter(([, names]) => names.length > 0);
      const list = parts.map(([label, names]) => `${label} ${names.join(", ")}`).join("; ");
      return `${packageName} has no ${list}`;
    });
}

/**
 * The components a project adds to its design system, in the shape the component
 * catalog uses. `packageName` decides `available` and `importPath`.
 */
export function listProjectComponents({ catalog, kits }, { packageName, platform }) {
  const owners = new Map(kits.map(({ kit, owner }) => [kit?.id, owner]));
  return catalog.components
    .filter((entry) => entry.origin === "kit")
    .map((entry) => ({
      kind: "project",
      id: entry.id,
      name: entry.name,
      kit: entry.owner,
      source: owners.get(entry.owner) ?? null,
      summary: entry.summary,
      category: entry.component.category,
      status: entry.component.status,
      apiVersion: entry.component.apiVersion,
      available: isReadyWith(entry, packageName),
      importPath: entry.component.platforms[platform]?.import ?? null,
      variants: [...entry.component.variants],
      sizes: [...entry.component.sizes],
      members: [...entry.component.members],
      accessibility: [...entry.component.accessibility],
      docs: entry.component.docs,
      platforms: entry.component.platforms,
      compatibility: entry.compatibility,
    }));
}

function selectRecipe(recipes, id) {
  const recipe = recipes.find((entry) => entry.id === id);
  if (recipe !== undefined) return recipe;
  const ids = recipes.map((entry) => entry.id);
  const known = ids.length === 0 ? " This project has no recipes." : ` Known: ${ids.join(", ")}.`;
  throw codedError(
    ERROR_CODES.unknownName,
    `Unknown recipe ${JSON.stringify(id)}.${didYouMean(id, ids) || known}`,
  );
}

/** Where each recipe of the catalog comes from, in the catalog's order. */
function recipeOrigins({ consumerRoot, recipeIndexes }) {
  return recipeIndexes.flatMap(({ owner, directory, index }) => {
    const folder = relative(consumerRoot, directory).split(sep).join("/");
    return (index?.recipes ?? []).map(() => ({
      source: owner,
      directory: folder === "" ? "." : folder,
    }));
  });
}

/**
 * Recipes of the project itself and of its declared packages, with their
 * compatibility. The project's own come first, so an adapted copy that keeps the
 * id of a shipped recipe is the one that `id` selects. `source` is `null` for an
 * own recipe, and its files are relative to `directory`.
 *
 * @param {{ cwd?: string, id?: string, platform?: "web" | "native" }} [options]
 */
export function listProjectRecipes({ cwd, id, platform } = {}) {
  const system = readInstalledSystem({ cwd, platform });
  const project = readProjectCatalog({ cwd });
  const origins = recipeOrigins(project);
  const recipes = project.catalog.recipes.map((recipe, index) => ({
    ...recipe,
    ...origins[index],
    available: isReadyWith(recipe, system.packageName),
  }));
  return {
    ok: true,
    consumerRoot: project.consumerRoot,
    package: system.packageName,
    version: system.version,
    platform: system.platform,
    sources: project.recipeIndexes.map(({ owner, path, index }) => ({
      package: owner,
      version: index?.version ?? null,
      path,
    })),
    counts: {
      total: recipes.length,
      available: recipes.filter(({ available }) => available).length,
    },
    recipes,
    problems: project.problems,
    requested: id === undefined ? null : selectRecipe(recipes, id),
  };
}

/** The consumer root and its kits, without requiring an installed design system. */
export function readProjectKits({ cwd } = {}) {
  const consumerRoot = resolveConsumerRoot({ cwd });
  return { consumerRoot, kits: findComponentKits({ consumerRoot }) };
}
