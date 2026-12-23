/**
 * The joined catalog.
 *
 * `createCatalog` is the one place that turns installed manifests and the
 * recipe index into answers such as "which systems ship Table on native?" or
 * "can this project use this recipe?". Showcase, Studio, the CLI, and MCP pass
 * the documents they actually have and read the same result, so none of them
 * keeps its own availability list.
 */
import {
  CAPABILITY_CATEGORIES,
  CAPABILITY_CATEGORY_KEYS,
  COMPONENT_NAMES,
  COMPONENT_SUMMARIES,
  CONTRACT_VERSION,
  REQUIRED_COMPONENTS,
} from "../components.js";
import { ICON_NAMES, iconExportName } from "../icons.js";
import { NATIVE_CORE_COMPONENTS, platformExpectation } from "../platforms.js";
import { isNativeManifest } from "./native-manifest.js";

/** @import { ComponentName } from "../components.js" */
/** @import { Platform } from "../platforms.js" */
/** @import { Catalog, CatalogComponent, CatalogPackage, CatalogSystem, Recipe, RecipeCompatibility, SystemManifest } from "./types.js" */

/** Version of the joined catalog shape. */
export const CATALOG_VERSION = 1;

/**
 * Describe one platform package from its validated manifest.
 *
 * @param {SystemManifest} manifest
 * @returns {CatalogPackage}
 */
export function describePackage(manifest) {
  if (manifest.contractVersion !== CONTRACT_VERSION) {
    throw new Error(
      `"${manifest.package}" declares contractVersion ${JSON.stringify(manifest.contractVersion)}; ` +
        `this catalog reads contractVersion ${CONTRACT_VERSION}.`,
    );
  }
  const native = isNativeManifest(manifest);
  /** @type {Platform} */
  const platform = native ? "native" : "web";
  /** @type {readonly ComponentName[]} */
  const base = native ? NATIVE_CORE_COMPONENTS : REQUIRED_COMPONENTS;
  const iconExports = new Set(manifest.publicApi["./icons"] ?? []);
  return {
    system: native ? manifest.system : manifest.id,
    platform,
    package: manifest.package,
    version: manifest.version,
    name: manifest.name,
    components: COMPONENT_NAMES.filter((name) => name in manifest.components),
    icons: ICON_NAMES.filter((name) => iconExports.has(iconExportName(name))),
    extensions: Object.keys(manifest.extensions ?? {}),
    tokenGroups: manifest.tokens.groups,
    missingBase: base.filter((name) => !(name in manifest.components)),
    ...(native ? { tokenSource: manifest.tokens.source } : {}),
  };
}

/**
 * Whether one platform package declares everything a recipe's source uses.
 *
 * @param {Recipe} recipe
 * @param {CatalogPackage} target
 * @returns {RecipeCompatibility}
 */
export function checkRecipeCompatibility(recipe, target) {
  const { system, platform, package: packageName } = target;
  const identity = { system, platform, package: packageName };
  const source = recipe.platforms[platform];
  if (!source) {
    return {
      ...identity,
      status: "no-implementation",
      missingComponents: [],
      missingIcons: [],
    };
  }
  const missingComponents = source.components.filter((name) => !target.components.includes(name));
  const missingIcons = source.icons.filter((name) => !target.icons.includes(name));
  const complete = missingComponents.length === 0 && missingIcons.length === 0;
  return {
    ...identity,
    status: complete ? "ready" : "missing-parts",
    missingComponents,
    missingIcons,
  };
}

/**
 * Join installed manifests and recipes into one catalog.
 *
 * Inputs must already be validated by their own readers. Two packages for the
 * same system and platform are rejected because every answer would be
 * ambiguous.
 *
 * @param {{ manifests: readonly SystemManifest[], recipes?: readonly Recipe[] }} input
 * @returns {Catalog}
 */
export function createCatalog({ manifests, recipes = [] }) {
  const described = manifests.map((manifest) => ({ manifest, target: describePackage(manifest) }));
  /** @type {Map<string, CatalogSystem>} */
  const systems = new Map();
  for (const { target } of described) {
    const system = systems.get(target.system) ?? {
      id: target.system,
      name: target.name,
      packages: {},
    };
    const existing = system.packages[target.platform];
    if (existing) {
      throw new Error(
        `Both "${existing.package}" and "${target.package}" provide "${target.system}" on ` +
          `${target.platform}.`,
      );
    }
    system.packages[target.platform] = target;
    systems.set(target.system, system);
  }

  /** @type {CatalogComponent[]} */
  const components = COMPONENT_NAMES.map((name) => ({
    name,
    summary: COMPONENT_SUMMARIES[name],
    categories: CAPABILITY_CATEGORY_KEYS.filter((key) => {
      const { required, optional } = CAPABILITY_CATEGORIES[key];
      return /** @type {readonly string[]} */ ([...required, ...optional]).includes(name);
    }),
    ...platformExpectation(name),
    availability: described.flatMap(({ manifest, target }) => {
      const declaration = manifest.components[name];
      if (!declaration) return [];
      const { system, platform, package: packageName } = target;
      return [{ system, platform, package: packageName, declaration }];
    }),
  }));

  return {
    catalogVersion: CATALOG_VERSION,
    contractVersion: CONTRACT_VERSION,
    systems: [...systems.values()],
    components,
    recipes: recipes.map((recipe) => ({
      ...recipe,
      compatibility: described.map(({ target }) => checkRecipeCompatibility(recipe, target)),
    })),
  };
}
