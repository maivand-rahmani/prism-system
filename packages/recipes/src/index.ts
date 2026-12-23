/**
 * @prism-system/recipes — the recipe index and its copyable source.
 *
 * Read by Showcase, Studio, the CLI, and MCP. This entry needs no React, DOM, or
 * file system: the source of each recipe is a module loaded on demand. Whether
 * a recipe fits an installed system is computed by `createCatalog` from
 * `@prism-system/contract/catalog`, never stated here.
 */
import {
  SYSTEM_PLACEHOLDER,
  applySystem,
  type Recipe,
  type RecipeIndex,
} from "@prism-system/contract/catalog";
import type { Platform } from "@prism-system/contract";
import * as ownRecipes from "./generated.js";
import { type RecipeFile, readFiles } from "./source.js";

export { SYSTEM_PLACEHOLDER, applySystem, type RecipeFile };

const { index } = ownRecipes;

/** The generated module of a folder of recipes: this package's own, or a project's. */
export type RecipeBundle = typeof ownRecipes;

/** The validated document that also ships as `@prism-system/recipes/recipes.json`. */
export const recipeIndex: RecipeIndex = index;

export const recipes: readonly Recipe[] = index.recipes;

export function getRecipe(id: string): Recipe | undefined {
  return recipes.find((recipe) => recipe.id === id);
}

/**
 * Every file to copy into a product, with the chosen system's package in place
 * of the placeholder. The recipe's own source comes first.
 */
export async function loadRecipeSource(
  id: string,
  options: { platform?: Platform; systemPackage: string },
  bundle: RecipeBundle = ownRecipes,
): Promise<RecipeFile[]> {
  const platform = options.platform ?? "web";
  const target = bundle.index.recipes.find((recipe) => recipe.id === id)?.platforms[platform];
  const load = bundle.sourceLoaders[`${id}/${platform}`];
  if (!target || !load) throw new Error(`Recipe "${id}" has no ${platform} source.`);
  const { default: files } = await load();
  return readFiles(files, target, options.systemPackage);
}
