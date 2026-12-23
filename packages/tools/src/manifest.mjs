/**
 * The rules for a shipped `design-system.json`, as every command uses them.
 *
 * `@prism-system/contract/catalog` owns them, so the generator, the registry
 * `info` path, and the install and connect paths reject the same manifests.
 */

export {
  MANIFEST_DENSITIES,
  MANIFEST_GENERATED_MARKER,
  MANIFEST_RADII,
  MANIFEST_REQUIRED_TOP_LEVEL_KEYS,
  MANIFEST_RULE_KEYS,
  MANIFEST_THEMES,
  MANIFEST_TOP_LEVEL_KEYS,
  classifyManifestExportTarget,
  collectCapabilitiesFailures,
  collectEffectsFailures,
  collectEntrypointsFailures,
  collectExtensionsFailures,
  collectIconEntrypointFailures,
  collectManifestFailures,
  detectManifestContract,
  expectedSchemaVersion,
  isUniqueStringArray,
  manifestPlatform,
  showcaseRoute,
  validateDesignSystemManifest,
} from "@prism-system/contract/catalog";
