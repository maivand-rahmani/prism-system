/**
 * Recipe metadata.
 *
 * A recipe is a tested composition of contract components, never a component
 * and never product logic. Its metadata states exactly what the source uses, so
 * compatibility with an installed system is computed from manifests instead of
 * being promised in prose.
 */
import { COMPONENT_NAMES, CONTRACT_VERSION } from "../components.js";
import { ICON_NAMES } from "../icons.js";
import { NATIVE_COMPONENTS, NATIVE_VERIFICATIONS, PLATFORMS } from "../platforms.js";
import { Checker, isPackagePath, isPlainObject, isText } from "./checks.js";

/** @import { CatalogIssue, RecipeIndex } from "./types.js" */

/** Version of the shipped `recipes.json` shape. */
export const RECIPE_INDEX_SCHEMA_VERSION = 1;

export const RECIPE_INDEX_SCHEMA_URL =
  "https://github.com/maivand-rahmani/prism-system/schemas/recipes.schema.json";

export const RECIPE_CATEGORIES = Object.freeze(
  /** @type {const} */ ([
    "layout",
    "navigation",
    "dashboard",
    "form",
    "auth",
    "settings",
    "list",
    "table",
    "information",
  ]),
);

export const RECIPE_STATES = Object.freeze(
  /** @type {const} */ (["default", "loading", "empty", "error", "success"]),
);

/** Checks a recipe can record on each platform, in canonical order. */
export const RECIPE_VERIFICATIONS = Object.freeze({
  web: Object.freeze(/** @type {const} */ (["types", "render", "visual", "a11y"])),
  native: NATIVE_VERIFICATIONS,
});

const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const EXPORT_NAME = /^[A-Z][A-Za-z0-9]*$/;

/**
 * @param {unknown} raw
 * @param {(typeof PLATFORMS)[number]} platform
 * @param {string} path
 * @param {Checker} check
 */
function checkTarget(raw, platform, path, check) {
  const target = check.object(raw, path, {
    required: ["source", "export", "components", "icons", "dependencies", "verified"],
  });
  if (!target) return;
  check.expect(
    isPackagePath(target.source),
    `${path}.source`,
    'must be a package-relative path starting with "./".',
  );
  check.expect(
    typeof target.export === "string" && EXPORT_NAME.test(target.export),
    `${path}.export`,
    "must be a PascalCase named export.",
  );
  check.names(target.components, `${path}.components`, {
    allowed: platform === "native" ? NATIVE_COMPONENTS : COMPONENT_NAMES,
    ordered: true,
    nonEmpty: true,
  });
  check.names(target.icons, `${path}.icons`, { allowed: ICON_NAMES, ordered: true });
  check.names(target.verified, `${path}.verified`, {
    allowed: RECIPE_VERIFICATIONS[platform],
    ordered: true,
  });
  if (!Array.isArray(target.dependencies)) {
    check.add(`${path}.dependencies`, "must be an array.");
    return;
  }
  target.dependencies.forEach((item, index) => {
    const at = `${path}.dependencies[${index}]`;
    const dependency = check.object(item, at, { required: ["name", "range"] });
    if (!dependency) return;
    check.expect(isText(dependency.name), `${at}.name`, "must be a package name.");
    check.expect(isText(dependency.range), `${at}.range`, "must be a version range.");
  });
}

/**
 * @param {unknown} raw
 * @param {string} path
 * @param {Checker} check
 */
function checkRecipe(raw, path, check) {
  const recipe = check.object(raw, path, {
    required: [
      "id",
      "title",
      "summary",
      "category",
      "states",
      "supports",
      "accessibility",
      "platforms",
    ],
  });
  if (!recipe) return;
  check.expect(
    typeof recipe.id === "string" && KEBAB.test(recipe.id),
    `${path}.id`,
    "must be lower-kebab-case.",
  );
  check.expect(isText(recipe.title), `${path}.title`, "must not be empty.");
  check.expect(isText(recipe.summary), `${path}.summary`, "must not be empty.");
  check.names([recipe.category], `${path}.category`, { allowed: RECIPE_CATEGORIES });
  const states = check.names(recipe.states, `${path}.states`, {
    allowed: RECIPE_STATES,
    ordered: true,
  });
  check.expect(states.includes("default"), `${path}.states`, 'must include "default".');
  check.names(recipe.accessibility, `${path}.accessibility`, { nonEmpty: true });
  const supports = check.object(recipe.supports, `${path}.supports`, {
    required: ["darkTheme", "rtl", "responsive"],
  });
  for (const [key, value] of Object.entries(supports ?? {})) {
    check.expect(typeof value === "boolean", `${path}.supports.${key}`, "must be a boolean.");
  }
  if (!isPlainObject(recipe.platforms) || Object.keys(recipe.platforms).length === 0) {
    check.add(`${path}.platforms`, "must declare at least one implemented platform.");
    return;
  }
  check.names(Object.keys(recipe.platforms), `${path}.platforms`, { allowed: PLATFORMS });
  for (const platform of PLATFORMS) {
    if (platform in recipe.platforms) {
      checkTarget(recipe.platforms[platform], platform, `${path}.platforms.${platform}`, check);
    }
  }
}

/**
 * Report every problem in a `recipes.json` document.
 *
 * @param {unknown} raw
 * @returns {CatalogIssue[]}
 */
export function inspectRecipeIndex(raw) {
  const check = new Checker();
  const index = check.object(raw, "", {
    required: [
      "$schema",
      "schemaVersion",
      "generated",
      "contractVersion",
      "package",
      "version",
      "recipes",
    ],
  });
  if (!index) return check.issues;
  check.expect(
    index.schemaVersion === RECIPE_INDEX_SCHEMA_VERSION,
    "schemaVersion",
    `must be ${RECIPE_INDEX_SCHEMA_VERSION}.`,
  );
  check.expect(
    index.contractVersion === CONTRACT_VERSION,
    "contractVersion",
    `must be ${CONTRACT_VERSION}.`,
  );
  if (!Array.isArray(index.recipes)) {
    check.add("recipes", "must be an array.");
    return check.issues;
  }
  index.recipes.forEach((recipe, position) => checkRecipe(recipe, `recipes[${position}]`, check));
  check.names(
    index.recipes.map((recipe) => (isPlainObject(recipe) ? recipe.id : undefined)),
    "recipes",
  );
  return check.issues;
}

/**
 * Validate a `recipes.json` document, or throw with every problem.
 *
 * @param {unknown} raw
 * @returns {RecipeIndex}
 */
export function parseRecipeIndex(raw) {
  const issues = inspectRecipeIndex(raw);
  if (issues.length > 0) {
    throw new Error(`Invalid recipe index: ${issues.map((issue) => issue.message).join(" ")}`);
  }
  return /** @type {RecipeIndex} */ (raw);
}
