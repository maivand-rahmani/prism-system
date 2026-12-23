/**
 * The web and the native package of one real design system for tests. The native
 * manifest is the shipped one with a fixed set of components, and no icon
 * catalog, so these tests do not change when the native package gains more.
 */

import { join } from "node:path";

import { SYSTEM_A, createConsumer, installSystem, writeFile } from "./consumer-fixture.mjs";
import { currentManifest, readJson, repoRoot } from "./manifest-fixture.mjs";

const readManifest = (directory) =>
  readJson(join(repoRoot, "packages", directory, "design-system.json"));

export const WEB = currentManifest(readManifest("system-plr"));

const component = { variants: ["primary"], sizes: ["sm", "md"], members: [], verified: ["types"] };

export const NATIVE = (() => {
  const manifest = structuredClone(readManifest("system-plr-native"));
  manifest.components = { Button: { ...component }, Card: { ...component, variants: [] } };
  manifest.publicApi["."] = ["Button", "Card", "DesignSystem", "systemPlrNativeTokens"];
  // The fixture installs no icon files, so it must not promise them either.
  for (const field of [manifest.exports, manifest.publicApi, manifest.entrypoints]) {
    delete field?.["./icons"];
  }
  manifest.tokens.source.version = WEB.version;
  return manifest;
})();

const connectedTo = (manifest) => ({
  schemaVersion: 1,
  package: manifest.package,
  version: manifest.version,
  strict: true,
});

/** A connected consumer of the given packages; the first one is the configured one. */
export function createPlatformConsumer(t, manifests, { name = "@acme/habit-app" } = {}) {
  const [primary] = manifests;
  const root = createConsumer(t, { manifest: primary });
  for (const manifest of manifests) installSystem(root, manifest);
  const dependencies = Object.fromEntries(
    manifests.map((manifest) => [manifest.package, manifest.version]),
  );
  writeFile(
    root,
    "package.json",
    `${JSON.stringify({ name, packageManager: "npm@10.0.0", dependencies, designSystem: connectedTo(primary) }, null, 2)}\n`,
  );
  return root;
}

export { SYSTEM_A, writeFile };
