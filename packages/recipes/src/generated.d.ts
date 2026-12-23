/** Written by `scripts/build.mjs` into `dist/generated.js`. */
import type { RecipeIndex } from "@prism-system/contract/catalog";
import type { RecipeFactory } from "./live.js";

/** One module per recipe and platform, keyed by `<id>/<platform>`. */
export const index: RecipeIndex;
export const sourceLoaders: Readonly<
  Record<string, () => Promise<{ default: Readonly<Record<string, string>> }>>
>;
export const factoryLoaders: Readonly<Record<string, () => Promise<{ default: RecipeFactory }>>>;
