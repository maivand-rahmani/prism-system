import type { RecipeTarget } from "@prism-system/contract/catalog";

/**
 * Recipes import the design system under this name, so one source fits every
 * system. It is not a package and never resolves: replace it with the real one.
 */
export const SYSTEM_PLACEHOLDER = "prism:system";

const PLACEHOLDER_IMPORT = /(["'])prism:system(\/icons)?\1/g;

export interface RecipeFile {
  /** Name to use when the file is copied next to the others, e.g. `sign-in.module.css`. */
  name: string;
  /** Path inside the recipes package. */
  path: string;
  code: string;
}

/** Point a recipe's imports at one installed design system. Nothing else changes. */
export function applySystem(code: string, systemPackage: string): string {
  return code.replace(PLACEHOLDER_IMPORT, (_match, quote: string, entry = "") => {
    return `${quote}${systemPackage}${entry}${quote}`;
  });
}

export function readFiles(
  files: Readonly<Record<string, string>>,
  target: RecipeTarget,
  systemPackage: string,
): RecipeFile[] {
  return (target.files ?? [target.source]).map((path) => {
    const code = files[path];
    if (code === undefined) throw new Error(`The recipe package does not ship ${path}.`);
    return {
      name: path.slice(path.lastIndexOf("/") + 1),
      path,
      code: applySystem(code, systemPackage),
    };
  });
}
