import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  createCatalog,
  type CatalogComponent,
  type NativeManifest,
  type SystemManifest,
  type WebManifest,
} from "@prism-system/contract/catalog";
import type { ComponentKit } from "@prism-system/contract/kit";
import registry from "../../../config/design-systems.json";
import { allRecipes } from "./recipes/recipe-index";

export type ComponentRecord = Exclude<CatalogComponent, { origin: "system" }>;
export type ComponentPageData = {
  component: ComponentRecord;
  /** The packages of this system, `null` when a platform has none. */
  packages: { web: string; native: string | null };
  /** The web recipes that use the component. */
  recipes: { id: string; title: string }[];
};

const root = resolve(process.cwd(), "../..");
const json = <T>(path: string): T => JSON.parse(readFileSync(join(root, path), "utf8")) as T;

const kits = readdirSync(join(root, "examples"))
  .map((directory) => `examples/${directory}/prism.components.json`)
  .filter((path) => existsSync(join(root, path)))
  .map((path) => json<ComponentKit>(path));

/** An address segment: a contract name, or `kit.Name` for a project component. */
const segmentOf = (component: CatalogComponent) => component.id.replace("#", ".");

/**
 * Everything the shared catalog knows about the components of one system. It is
 * read while pages are built, so the running site opens no file.
 */
function readCatalog(id: string) {
  const system = registry.designSystems.find((item) => item.id === id);
  if (!system) return null;
  const web = json<WebManifest>(`${system.packagePath}/design-system.json`);
  const nativePath = `${system.packagePath}-native/design-system.json`;
  const native = existsSync(join(root, nativePath)) ? json<NativeManifest>(nativePath) : null;
  const manifests: SystemManifest[] = native ? [web, native] : [web];
  const components = createCatalog({ manifests, kits }).components.filter(
    (component): component is ComponentRecord => component.origin !== "system",
  );
  return { components, packages: { web: web.package, native: native?.package ?? null } };
}

export const listComponentPages = () =>
  registry.designSystems.flatMap(({ id }) =>
    (readCatalog(id)?.components ?? []).map((component) => ({ id, name: segmentOf(component) })),
  );

export function readComponentPage(id: string, name: string): ComponentPageData | null {
  const catalog = readCatalog(id);
  const component = catalog?.components.find((item) => segmentOf(item) === name);
  if (!catalog || !component) return null;
  const recipes = allRecipes
    .filter(({ platforms }) => {
      const used: readonly string[] = [
        ...(platforms.web?.components ?? []),
        ...(platforms.web?.additional ?? []),
      ];
      return used.includes(component.id);
    })
    .map(({ id, title }) => ({ id, title }));
  return { component, packages: catalog.packages, recipes };
}
