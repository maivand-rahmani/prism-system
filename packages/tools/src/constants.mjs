/**
 * Shared constants and small filesystem helpers for the consumer tooling.
 *
 * Names that every Prism package shares (components, icons, capability
 * categories, token groups, and the contract version) come from
 * `@prism-system/contract` and are re-exported here, so this package keeps no
 * list of its own. The rest describes the published web package: its manifest
 * fields, its entrypoints, and the path-containment rules.
 */

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

import { ICON_CATEGORIES } from "@prism-system/contract";
import { PACKAGE_SCOPE } from "@prism-system/contract/catalog";

export {
  CAPABILITY_CATEGORIES,
  CAPABILITY_CATEGORY_KEYS,
  COMPONENT_NAMES,
  CONTRACT_VERSION,
  ICON_CATEGORIES,
  ICON_EXPORT_SUFFIX,
  ICON_NAMES,
  OPTIONAL_COMPONENTS,
  REQUIRED_COMPONENTS,
  iconExportName,
  iconNameFromExportName,
  isCanonicalIconExportName,
} from "@prism-system/contract";
export {
  TAILWIND_UTILITY_PREFIX,
  TOKEN_GROUP_KEYS,
  TOKEN_NAMESPACE_PATTERN,
  TOKEN_NAME_FIELDS,
} from "@prism-system/contract/tokens";

export {
  CAPABILITY_CATEGORY_FIELDS,
  COMPONENT_EFFECTS_FIELD,
  COMPONENT_FIELDS,
  COMPONENT_OPTIONAL_FIELDS,
  COMPONENT_REQUIRED_FIELDS,
  DEFAULT_ENTRYPOINT_KEYS,
  DOC_FIELDS,
  EFFECT_FALLBACKS,
  EFFECT_FEATURES,
  EFFECT_FIELDS,
  EFFECT_RENDERING,
  EFFECT_REQUIRED_FIELDS,
  ENTRYPOINT_FIELDS,
  ENTRYPOINT_KEY_PATTERN,
  EXTENSION_FIELDS,
  EXTENSION_NAME_PATTERN,
  EXTENSION_REQUIRED_FIELDS,
  ICON_ENTRYPOINT,
  MANIFEST_SCHEMA_VERSION,
  NON_CODE_EXPORT_KEYS,
  PACKAGE_NAME_PATTERN,
  PACKAGE_SCOPE,
  REQUIRED_DOC_FIELDS,
  REQUIREMENT_FIELDS,
  REQUIREMENT_KINDS,
  RESERVED_SYSTEM_IDS,
  ROOT_ENTRYPOINT,
  SYSTEM_ID_PATTERN,
  TOKENS_ENTRYPOINT,
  TOKEN_ARTIFACT_FIELDS,
} from "@prism-system/contract/catalog";
/** Public subpath every design system exposes its structured manifest on. */
export const MANIFEST_EXPORT_SUBPATH = "./manifest";
/** Exact manifest filename a design system exposes at {@link MANIFEST_EXPORT_SUBPATH}. */
export const MANIFEST_EXPORT_TARGET = "./design-system.json";
/** The canonical group of an icon name, or `null`. */
export function iconCategoryOf(name) {
  for (const [category, names] of Object.entries(ICON_CATEGORIES)) {
    if (names.includes(name)) return category;
  }
  return null;
}

/** Strip a leading UTF-8 BOM that Windows editors commonly add. */
export function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** Read and parse a JSON file, tolerating a leading BOM. */
export function readJsonFile(filePath) {
  return JSON.parse(stripBom(readFileSync(filePath, "utf8")));
}

/** `pulse` -> `@prism-system/ui-pulse` */
export function toPackageName(id) {
  return `${PACKAGE_SCOPE}${id}`;
}

/**
 * Resolve a path to its real location, following symlinks/junctions for every
 * ancestor that already exists. Not-yet-created leaf segments are re-appended
 * so callers can still validate paths before they are created.
 */
export function resolveRealPath(targetPath) {
  let current = resolve(targetPath);
  const missing = [];
  while (!existsSync(current)) {
    const parent = dirname(current);
    if (parent === current) break;
    missing.unshift(basename(current));
    current = parent;
  }
  let real;
  try {
    real = realpathSync.native(current);
  } catch {
    real = current;
  }
  return missing.length > 0 ? join(real, ...missing) : real;
}

/** Throw when `target` resolves outside of `base` (path-traversal guard). */
export function assertWithin(base, target, label = "Path") {
  const resolvedBase = resolve(base);
  const resolvedTarget = resolve(target);
  const rel = relative(resolvedBase, resolvedTarget);
  if (rel !== "" && (rel.startsWith("..") || isAbsolute(rel))) {
    throw new Error(`${label} escapes ${resolvedBase}: ${resolvedTarget}.`);
  }
  // An existing symlink/junction can make a lexically-contained path resolve
  // outside the base, so re-check the real paths (leaf paths may not exist yet).
  const realBase = resolveRealPath(resolvedBase);
  const realTarget = resolveRealPath(resolvedTarget);
  const realRel = relative(realBase, realTarget);
  if (realRel !== "" && (realRel.startsWith("..") || isAbsolute(realRel))) {
    throw new Error(`${label} escapes ${realBase}: ${realTarget}.`);
  }
  return resolvedTarget;
}
