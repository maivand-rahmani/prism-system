import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import {
  createCatalog,
  parseRecipeIndex,
  type CatalogRecipe,
  type SystemManifest,
} from "@prism-system/contract/catalog";
import { parseComponentKit } from "@prism-system/contract/kit";
import { expect, systems, test, type System } from "./harness";

const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8"));

/** The shipped indexes joined with the real manifests: the same answer Showcase gives. */
export const recipes: CatalogRecipe[] = createCatalog({
  manifests: systems.map(
    ({ packagePath }) => readJson(`${packagePath}/design-system.json`) as SystemManifest,
  ),
  kits: [parseComponentKit(readJson("examples/habit-kit/prism.components.json"))],
  recipes: ["packages/recipes", "examples/habit-kit"].flatMap(
    (path) => parseRecipeIndex(readJson(`${path}/recipes.json`)).recipes,
  ),
}).recipes;

export const isReady = (recipe: CatalogRecipe, system: System) =>
  recipe.compatibility.some((entry) => entry.system === system.id && entry.status === "ready");

export interface RecipeOptions {
  state?: string;
  locale?: "en" | "fa";
  theme?: "light" | "dark";
}

/** Open one recipe on its own page and wait until it is on the screen. */
export async function openRecipe(
  page: Page,
  system: System,
  id: string,
  { state = "default", locale = "en", theme = "light" }: RecipeOptions = {},
) {
  const query = new URLSearchParams({ system: system.id, state, locale, theme });
  await page.goto(`/recipes/${id}/preview?${query}`);
  const root = page.locator(`[data-recipe="${id}"]`);
  await expect(root).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return root;
}

/** Define the same scenario for every system that can run the recipe. */
export function forRecipe(id: string, define: (system: System) => void) {
  const recipe = recipes.find((entry) => entry.id === id);
  if (!recipe) throw new Error(`Unknown recipe ${id}`);
  for (const system of systems.filter((entry) => isReady(recipe, entry))) {
    test.describe(`${id} · ${system.id}`, () => define(system));
  }
}
