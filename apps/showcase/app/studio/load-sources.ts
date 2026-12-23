import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import registry from "../../../../config/design-systems.json";
import type { TokenDocument } from "./model/document";
import type { StudioSources, StudioSystem } from "./model/sources";

/**
 * Read every registered system's token source while the page is being built.
 *
 * A published package does not ship `tokens.source.json`, so it comes from the
 * repository. The page is static: the running site reads no file.
 */
export function loadStudioSources(): StudioSources {
  const root = resolve(process.cwd(), "../..");
  const json = <T>(path: string): T => JSON.parse(readFileSync(join(root, path), "utf8")) as T;
  const nativeOf = (packagePath: string): StudioSystem["native"] => {
    const path = `${packagePath}-native`;
    if (!existsSync(join(root, path, "design-system.json"))) return null;
    const manifest = json<{ package: string; components: Record<string, unknown> }>(
      `${path}/design-system.json`,
    );
    const { prismSystem } = json<{ prismSystem: { tokensExport: string } }>(`${path}/package.json`);
    return {
      package: manifest.package,
      tokensExport: prismSystem.tokensExport,
      components: Object.keys(manifest.components),
    };
  };
  const componentsIn = (path: string) =>
    Object.keys(json<{ components: Record<string, unknown> }>(path).components);
  return {
    systems: registry.designSystems.map(({ contractVersion: _contractVersion, ...system }) => ({
      ...system,
      source: json<TokenDocument>(`${system.packagePath}/tokens.source.json`),
      components: componentsIn(`${system.packagePath}/design-system.json`),
      native: nativeOf(system.packagePath),
    })),
    template: {
      source: json<TokenDocument>("templates/design-system/tokens.source.json.template"),
      components: componentsIn("templates/design-system/design-system.source.json.template"),
    },
    // A taken directory or a workspace name; `ds:create` refuses both.
    reservedIds: [...readdirSync(join(root, "packages")), "showcase", "reference-app"],
  };
}
