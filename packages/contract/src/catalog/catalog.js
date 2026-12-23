/**
 * The joined catalog.
 *
 * `createCatalog` is the one place that turns installed manifests,
 * a project's component kits, and the recipe index into answers such as "which systems ship Table on native?",
 * "can this project use this recipe?", or "does its own component work here?". Showcase, Studio, the CLI, and MCP pass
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
import { additionalComponentId } from "../kit/manifest.js";
import { NATIVE_CORE_COMPONENTS, platformExpectation } from "../platforms.js";
import { isNativeManifest } from "./native-manifest.js";

/** @import { ComponentName } from "../components.js" */
/** @import { IconName } from "../icons.js" */
/** @import { Platform } from "../platforms.js" */
/** @import { ComponentKit } from "../kit/types.js" */
/** @import { Catalog, CatalogPackage, CatalogSystem, Compatibility, ContractCatalogComponent, KitCatalogComponent, Recipe, SystemCatalogComponent, SystemManifest } from "./types.js" */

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
 * Everything one implementation uses, whether it is a recipe or an additional
 * component.
 *
 * @typedef {object} RequiredParts
 * @property {readonly ComponentName[]} components
 * @property {readonly IconName[]} icons
 * @property {readonly string[]} [tokens] Optional tokens, e.g. `color.accent.sky`.
 * @property {readonly string[]} [additional] Ids of additional components.
 */

/**
 * Whether the package's token tree has a semantic token.
 *
 * @param {CatalogPackage} target
 * @param {string} path
 */
function hasToken(target, path) {
  const [group = "", ...rest] = path.split(".");
  return group === "color"
    ? (target.tokenGroups.themes ?? []).includes(`light.${path}`)
    : (target.tokenGroups[group] ?? []).includes(rest.join("."));
}

/**
 * Whether one platform package has everything an implementation uses. Pass
 * `undefined` when there is no implementation for the package's platform.
 *
 * @param {RequiredParts | undefined} parts
 * @param {CatalogPackage} target
 * @param {ReadonlySet<string>} [usableAdditional] Additional components usable with this package.
 * @returns {Compatibility}
 */
export function checkCompatibility(parts, target, usableAdditional = new Set()) {
  const { system, platform, package: packageName } = target;
  const identity = { system, platform, package: packageName };
  if (!parts) {
    return {
      ...identity,
      status: "no-implementation",
      missingComponents: [],
      missingIcons: [],
      missingTokens: [],
      missingAdditional: [],
    };
  }
  const missing = {
    missingComponents: parts.components.filter((name) => !target.components.includes(name)),
    missingIcons: parts.icons.filter((name) => !target.icons.includes(name)),
    missingTokens: (parts.tokens ?? []).filter((path) => !hasToken(target, path)),
    missingAdditional: (parts.additional ?? []).filter((id) => !usableAdditional.has(id)),
  };
  const complete = Object.values(missing).every((names) => names.length === 0);
  return { ...identity, status: complete ? "ready" : "missing-parts", ...missing };
}

/** @typedef {{ manifest: SystemManifest, target: CatalogPackage }} DescribedPackage */

/**
 * @param {readonly DescribedPackage[]} described
 * @returns {ContractCatalogComponent[]}
 */
function listContractComponents(described) {
  return COMPONENT_NAMES.map((name) => ({
    id: name,
    origin: "contract",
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
}

/**
 * @param {readonly DescribedPackage[]} described
 * @returns {SystemCatalogComponent[]}
 */
function listSystemComponents(described) {
  return described.flatMap(({ manifest, target }) =>
    Object.entries(manifest.extensions ?? {}).map(([name, declaration]) => {
      const { system, platform, package: packageName } = target;
      return {
        id: additionalComponentId(packageName, name),
        origin: "system",
        owner: packageName,
        name,
        summary: declaration.description,
        categories: [],
        availability: [{ system, platform, package: packageName, declaration }],
      };
    }),
  );
}

/**
 * @param {readonly ComponentKit[]} kits
 * @param {readonly DescribedPackage[]} described
 * @returns {KitCatalogComponent[]}
 */
function listKitComponents(kits, described) {
  return kits.flatMap((kit) =>
    Object.entries(kit.components).map(([name, component]) => ({
      id: additionalComponentId(kit.id, name),
      origin: "kit",
      owner: kit.id,
      name,
      summary: component.summary,
      categories: [component.category],
      component,
      compatibility: described.map(({ target }) =>
        checkCompatibility(component.platforms[target.platform], target),
      ),
      availability: described.flatMap(({ target }) => {
        const { system, platform, package: packageName } = target;
        const declaration = component.platforms[platform];
        if (!declaration || checkCompatibility(declaration, target).status !== "ready") return [];
        return [{ system, platform, package: packageName, declaration }];
      }),
    })),
  );
}

/**
 * @param {readonly DescribedPackage[]} described
 * @returns {CatalogSystem[]}
 */
function groupSystems(described) {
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
  return [...systems.values()];
}

/**
 * Join installed manifests, a project's own component kits, and recipes into
 * one catalog.
 *
 * Inputs must already be validated by their own readers. Two packages for the
 * same system and platform, or two kits with one id, are rejected because
 * every answer would be ambiguous.
 *
 * @param {{ manifests: readonly SystemManifest[], kits?: readonly ComponentKit[], recipes?: readonly Recipe[] }} input
 * @returns {Catalog}
 */
export function createCatalog({ manifests, kits = [], recipes = [] }) {
  const kitIds = kits.map((kit) => kit.id);
  const repeated = kitIds.find((id, index) => kitIds.indexOf(id) !== index);
  if (repeated) throw new Error(`Two component kits use the id "${repeated}".`);

  const described = manifests.map((manifest) => ({ manifest, target: describePackage(manifest) }));
  const systems = groupSystems(described);
  const additional = [
    ...listSystemComponents(described),
    ...listKitComponents(kits, described),
  ].sort((left, right) => (left.id < right.id ? -1 : 1));

  /** @param {CatalogPackage} target */
  const usableWith = (target) =>
    new Set(
      additional
        .filter(({ availability }) =>
          availability.some((entry) => entry.package === target.package),
        )
        .map(({ id }) => id),
    );

  return {
    catalogVersion: CATALOG_VERSION,
    contractVersion: CONTRACT_VERSION,
    systems,
    kits: kits.map(({ id, name }) => ({ id, name })),
    components: [...listContractComponents(described), ...additional],
    recipes: recipes.map((recipe) => ({
      ...recipe,
      compatibility: described.map(({ target }) =>
        checkCompatibility(recipe.platforms[target.platform], target, usableWith(target)),
      ),
    })),
  };
}
