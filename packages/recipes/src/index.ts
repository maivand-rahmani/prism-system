/**
 * @prism-system/recipes — the recipe index and its copyable source.
 *
 * Read by Showcase, Studio, the CLI, and MCP. This entry needs no React, DOM, or
 * file system: the source of each recipe is a module loaded on demand. Whether
 * a recipe fits an installed system is computed by `createCatalog` from
 * `@prism-system/contract/catalog`, never stated here.
 */
import type { Recipe, RecipeIndex } from "@prism-system/contract/catalog";
import type { Platform } from "@prism-system/contract";
import { index, sourceLoaders } from "./generated.js";
import { SYSTEM_PLACEHOLDER, type RecipeFile, applySystem, readFiles } from "./source.js";

export { SYSTEM_PLACEHOLDER, applySystem, type RecipeFile };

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
): Promise<RecipeFile[]> {
  const platform = options.platform ?? "web";
  const target = getRecipe(id)?.platforms[platform];
  const load = sourceLoaders[`${id}/${platform}`];
  if (!target || !load) throw new Error(`Recipe "${id}" has no ${platform} source.`);
  const { default: files } = await load();
  return readFiles(files, target, options.systemPackage);
}
