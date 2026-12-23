"use client";
/**
 * @prism-system/recipes/live — run a recipe's real source with any system.
 *
 * The build compiles each example to a factory whose imports are parameters.
 * Showcase, Studio, and the browser checks therefore render the same code a
 * product copies, and switch systems without a second build of it. Products do
 * not use this entry: they copy the source.
 */
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import type { Platform } from "@prism-system/contract";
import type { RecipeState } from "@prism-system/contract/catalog";
import * as ownRecipes from "./generated.js";
import type { RecipeBundle } from "./index.js";
import { SYSTEM_PLACEHOLDER } from "./source.js";

/** Languages the examples are written in: one per writing direction. */
export const RECIPE_LOCALES = ["en", "fa"] as const;
export type RecipeLocale = (typeof RECIPE_LOCALES)[number];

export interface RecipeExampleProps {
  state: RecipeState;
  locale: RecipeLocale;
}

export type RecipeModules = Readonly<Record<string, unknown>>;

/** A compiled example: call it with a module reader and get its exports. */
export type RecipeFactory = (load: (specifier: string) => unknown) => {
  Example: React.ComponentType<RecipeExampleProps>;
};

export interface RecipeSystem {
  /** The design system's component map, compound parts included. */
  components: object;
  /** The system's `./icons` module, when it ships one. */
  icons?: object;
  /** Other modules by import specifier, for example a project's component kit. */
  modules?: RecipeModules;
}

/**
 * The package root exports `CardHeader` as well as `Card.Header`; the component
 * map holds only the second form. Recipes may use either.
 */
function packageExports(components: object): RecipeModules {
  const exports: Record<string, unknown> = { ...components };
  for (const [name, component] of Object.entries(components)) {
    if (!component) continue;
    for (const [part, value] of Object.entries(component as object)) {
      if (/^[A-Z]/.test(part)) exports[name + part] = value;
    }
  }
  return exports;
}

/** Bind a compiled example to one system. Keep the result: it is a component type. */
export function mountRecipe(
  factory: RecipeFactory,
  system: RecipeSystem,
): React.ComponentType<RecipeExampleProps> {
  const modules: RecipeModules = {
    react: React,
    "react/jsx-runtime": jsxRuntime,
    [SYSTEM_PLACEHOLDER]: packageExports(system.components),
    ...(system.icons ? { [`${SYSTEM_PLACEHOLDER}/icons`]: system.icons } : {}),
    ...system.modules,
  };
  return factory((specifier) => {
    if (!Object.hasOwn(modules, specifier)) {
      throw new Error(`This recipe needs "${specifier}", which was not provided.`);
    }
    return modules[specifier];
  }).Example;
}

/** Load a compiled example: one of this package's own, or one of a project's bundle. */
export async function loadRecipeFactory(
  id: string,
  platform: Platform = "web",
  bundle: RecipeBundle = ownRecipes,
): Promise<RecipeFactory> {
  const load = bundle.factoryLoaders[`${id}/${platform}`];
  if (!load) throw new Error(`Recipe "${id}" has no ${platform} example.`);
  return (await load()).default;
}
