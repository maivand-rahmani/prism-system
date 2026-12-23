import { type RecipeTarget, applySystem } from "@prism-system/contract/catalog";

export interface RecipeFile {
  /** Name to use when the file is copied next to the others, e.g. `sign-in.module.css`. */
  name: string;
  /** Path inside the recipes package. */
  path: string;
  code: string;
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
