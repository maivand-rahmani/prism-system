import {
  createCatalog,
  type CatalogRecipe,
  type SystemManifest,
} from "@prism-system/contract/catalog";
import { loadRecipeSource, type RecipeFile } from "@prism-system/recipes";
import {
  loadRecipeFactory,
  mountRecipe,
  type RecipeExampleProps,
} from "@prism-system/recipes/live";
import type { Platform } from "@prism-system/contract";
import type { ComponentType } from "react";
import { componentKits } from "../component-kits";
import { hasIconCatalog, loadIcons } from "../icon-loaders";
import { registeredSystems, type RegisteredSystem } from "../registry";
import { allRecipes, bundleOf } from "./recipe-index";

/** Modules that project recipes import from their own code. */
const projectModules = async () => ({
  "@prism-examples/habit-kit": await import("@prism-examples/habit-kit"),
});

/** Every recipe with its compatibility, computed from the installed manifests. */
export const recipes: readonly CatalogRecipe[] = createCatalog({
  manifests: registeredSystems.map(({ manifest }) => manifest as unknown as SystemManifest),
  kits: componentKits,
  recipes: allRecipes,
}).recipes;

export const getRecipe = (id: string) => recipes.find((recipe) => recipe.id === id);

/** The project that owns a recipe, or `null` when Prism publishes it. */
export const recipeOwner = (id: string) => bundleOf(id)?.index.package ?? null;

export function compatibilityWith(recipe: CatalogRecipe, system: RegisteredSystem) {
  return recipe.compatibility.find((entry) => entry.package === system.manifest.package);
}

/** What a system lacks for a recipe, as names a reader knows from the catalog. */
export function missingParts(recipe: CatalogRecipe, system: RegisteredSystem): string[] {
  const entry = compatibilityWith(recipe, system);
  if (!entry) return [];
  return [
    ...entry.missingComponents,
    ...entry.missingIcons.map((name) => `${name}Icon`),
    ...entry.missingTokens,
    ...entry.missingAdditional,
  ];
}

const mounted = new Map<string, Promise<ComponentType<RecipeExampleProps>>>();

/** The live example bound to one system. Cached, because it is a component type. */
export function loadExample(id: string, system: RegisteredSystem) {
  const key = `${system.id}/${id}`;
  let example = mounted.get(key);
  if (!example) {
    example = (async () => {
      const bundle = bundleOf(id);
      const [factory, icons, modules] = await Promise.all([
        loadRecipeFactory(id, "web", bundle),
        hasIconCatalog(system.id) ? loadIcons(system.id) : undefined,
        bundle && projectModules(),
      ]);
      return mountRecipe(factory, { components: system.components, icons, modules });
    })();
    mounted.set(key, example);
  }
  return example;
}

/** Systems that also ship React Native. A web app reads this name, never the native package. */
const nativePackages: Readonly<Record<string, string>> = {
  "system-plr": "@prism-system/ui-system-plr-native",
};

/** The package a copied source imports, or `null` when the system is not on that platform. */
export const packageOn = (platform: Platform, system: RegisteredSystem) =>
  platform === "web" ? system.manifest.package : (nativePackages[system.id] ?? null);

export function loadFiles(
  id: string,
  platform: Platform,
  systemPackage: string,
): Promise<RecipeFile[]> {
  return loadRecipeSource(id, { platform, systemPackage }, bundleOf(id));
}
