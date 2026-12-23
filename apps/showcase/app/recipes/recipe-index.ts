import { recipeIndex, type RecipeBundle } from "@prism-system/recipes";
import * as habitKit from "@prism-examples/habit-kit/recipes";

/** Recipes of the example projects, next to the ones Prism publishes. */
export const projectBundles: readonly RecipeBundle[] = [habitKit];

/** Every recipe as data. Safe on the server: it loads no component. */
export const allRecipes = [recipeIndex, ...projectBundles.map(({ index }) => index)].flatMap(
  (index) => index.recipes,
);

export const findRecipe = (id: string) => allRecipes.find((recipe) => recipe.id === id);

export const bundleOf = (id: string): RecipeBundle | undefined =>
  projectBundles.find(({ index }) => index.recipes.some((recipe) => recipe.id === id));
