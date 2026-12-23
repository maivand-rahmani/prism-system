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

/** Lower-kebab-case system id, e.g. `pulse`, `fancy-tech`. */
export const SYSTEM_ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
/** Ids that are not design systems and can never be registered. */
export const RESERVED_SYSTEM_IDS = Object.freeze(["core", "showcase", "reference-app"]);
/** npm scope prefix for design-system packages. */
export const PACKAGE_SCOPE = "@prism-system/ui-";
/** Public subpath every design system exposes its structured manifest on. */
export const MANIFEST_EXPORT_SUBPATH = "./manifest";
/** Exact manifest filename a design system exposes at {@link MANIFEST_EXPORT_SUBPATH}. */
export const MANIFEST_EXPORT_TARGET = "./design-system.json";
/** The current generated-manifest schema version. Unknown versions fail closed. */
export const MANIFEST_SCHEMA_VERSION = 5;

/** The one reserved public icon entrypoint. */
export const ICON_ENTRYPOINT = "./icons";

/** The canonical group of an icon name, or `null`. */
export function iconCategoryOf(name) {
  for (const [category, names] of Object.entries(ICON_CATEGORIES)) {
    if (names.includes(name)) return category;
  }
  return null;
}

/** The exact fields of one capability category, in canonical order. */
export const CAPABILITY_CATEGORY_FIELDS = Object.freeze(["required", "optional"]);

/** The required per-component API fields (empty arrays are valid). */
export const COMPONENT_REQUIRED_FIELDS = Object.freeze(["variants", "sizes", "members"]);
/** The optional per-component metadata fields. */
export const COMPONENT_OPTIONAL_FIELDS = Object.freeze(["description", "docs", "example"]);
/** The optional per-component effect declaration field. */
export const COMPONENT_EFFECTS_FIELD = "effects";
/** Exactly the allowed per-component keys. */
export const COMPONENT_FIELDS = Object.freeze([
  ...COMPONENT_REQUIRED_FIELDS,
  ...COMPONENT_OPTIONAL_FIELDS,
  COMPONENT_EFFECTS_FIELD,
]);

/* -------------------------------------------------------------------------- */
/* Entrypoints, requirements, extensions, and effects                         */
/* -------------------------------------------------------------------------- */

/** The root code entrypoint key. */
export const ROOT_ENTRYPOINT = ".";
/** The default tokens code entrypoint key. */
export const TOKENS_ENTRYPOINT = "./tokens";
/** Entrypoint keys every current manifest must declare. */
export const DEFAULT_ENTRYPOINT_KEYS = Object.freeze([ROOT_ENTRYPOINT, TOKENS_ENTRYPOINT]);
/** `entrypoints` contains exactly one required field: the requirement list. */
export const ENTRYPOINT_FIELDS = Object.freeze(["requirements"]);
/** A requirement is exactly these four fields. */
export const REQUIREMENT_FIELDS = Object.freeze(["name", "kind", "range", "optional"]);
/** Allowed requirement kinds. */
export const REQUIREMENT_KINDS = Object.freeze(["dependency", "peer"]);

/**
 * Entry keys are `.` or a concrete lower-kebab `./segment/...` subpath, matching
 * the shipped schema and the generator: nested code entrypoints such as
 * `./custom/reveal` are valid, while asset exports (`./styles.css`, `./manifest`,
 * any `.css`/`.json` target) never match.
 */
export const ENTRYPOINT_KEY_PATTERN =
  /^(?:\.|\.\/(?:[a-z0-9][a-z0-9-]*)(?:\/[a-z0-9][a-z0-9-]*)*)$/;
/** Export keys that are not code entrypoints. */
export const NON_CODE_EXPORT_KEYS = Object.freeze([
  "./styles.css",
  "./tailwind.css",
  "./manifest",
  "./package.json",
]);

/** Allowed effect feature values; the list is closed. */
export const EFFECT_FEATURES = Object.freeze(["depth", "motion", "3d"]);
/** Allowed effect rendering modes. */
export const EFFECT_RENDERING = Object.freeze(["dom", "webgl", "mixed"]);
/** Allowed explicit fallbacks; only valid for webgl/mixed. */
export const EFFECT_FALLBACKS = Object.freeze(["static", "none"]);
/** Required effect fields. */
export const EFFECT_REQUIRED_FIELDS = Object.freeze(["features", "rendering", "reducedMotion"]);
/** Exactly the allowed effect keys. */
export const EFFECT_FIELDS = Object.freeze([...EFFECT_REQUIRED_FIELDS, "fallback"]);

/** Extension names are PascalCase runtime named exports. */
export const EXTENSION_NAME_PATTERN = /^[A-Z][A-Za-z0-9]*$/;
/** Required extension fields. */
export const EXTENSION_REQUIRED_FIELDS = Object.freeze([
  "apiVersion",
  "entrypoint",
  "description",
  "docs",
  "example",
]);
/** Exactly the allowed extension keys. */
export const EXTENSION_FIELDS = Object.freeze([...EXTENSION_REQUIRED_FIELDS, "effects"]);

/**
 * Safe npm package name for a requirement or an explicitly selected peer:
 * an optional `@scope/` followed by a lowercase-safe segment. Rejects
 * whitespace, shell metacharacters, empty segments, and injection attempts.
 */
export const PACKAGE_NAME_PATTERN =
  /^(?:@[A-Za-z0-9][A-Za-z0-9._-]*\/)?[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** The required token artifact path fields. */
export const TOKEN_ARTIFACT_FIELDS = Object.freeze(["typescript", "css", "tailwind"]);

/** Exactly the allowed `docs` keys; `readme` and `agents` are required. */
export const DOC_FIELDS = Object.freeze([
  "readme",
  "agents",
  "brief",
  "foundations",
  "components",
  "usage",
]);
/** The required `docs` keys. */
export const REQUIRED_DOC_FIELDS = Object.freeze(["readme", "agents"]);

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
