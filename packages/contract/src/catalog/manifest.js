/**
 * The rules for a shipped `design-system.json`, for every platform.
 *
 * One validator for everyone who reads a manifest: the generator refuses to
 * write what `prism-ds` would refuse to install. It is the runtime, fail-closed
 * counterpart of `schemas/design-system.schema.json`, and it also checks what a
 * schema cannot say: entrypoints against exports, extensions against the public
 * API, and the reserved icon entrypoint. The native shape has its own module.
 */
import {
  CAPABILITY_CATEGORIES,
  CAPABILITY_CATEGORY_KEYS,
  COMPONENT_NAMES,
  CONTRACT_VERSION,
  OPTIONAL_COMPONENTS,
  REQUIRED_COMPONENTS,
  isComponentName,
} from "../components.js";
import { ICON_EXPORT_SUFFIX, isCanonicalIconExportName } from "../icons.js";
import { isExactSemver } from "../semver.js";
import { TOKEN_NAMESPACE_PATTERN, TOKEN_NAME_FIELDS } from "../tokens/render.js";
import { TOKEN_GROUP_KEYS } from "../tokens/source.js";
import { isPackagePath, isPlainObject, isText } from "./checks.js";
import {
  MANIFEST_GENERATED_MARKER,
  NATIVE_MANIFEST_SCHEMA_VERSION,
  inspectNativeManifest,
  isNativeManifest,
} from "./native-manifest.js";

/** Lower-kebab-case system id, e.g. `pulse`, `fancy-tech`. */
export const SYSTEM_ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
/** Ids that are not design systems and can never be registered. */
export const RESERVED_SYSTEM_IDS = Object.freeze(["core", "showcase", "reference-app"]);
/** npm scope prefix for design-system packages. */
export const PACKAGE_SCOPE = "@prism-system/ui-";
/** The current generated-manifest schema version. Unknown versions fail closed. */
export const MANIFEST_SCHEMA_VERSION = 5;

/** The one reserved public icon entrypoint. */
export const ICON_ENTRYPOINT = "./icons";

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

/** Exactly the allowed top-level manifest keys. */
export const MANIFEST_TOP_LEVEL_KEYS = Object.freeze([
  "$schema",
  "schemaVersion",
  "generated",
  "contractVersion",
  "id",
  "name",
  "package",
  "version",
  "exports",
  "entrypoints",
  "publicApi",
  "components",
  "capabilities",
  "extensions",
  "design",
  "rules",
  "tokens",
  "docs",
]);

/** Required top-level keys; `extensions` is optional and omitted when unused. */
export const MANIFEST_REQUIRED_TOP_LEVEL_KEYS = Object.freeze(
  MANIFEST_TOP_LEVEL_KEYS.filter((key) => key !== "extensions"),
);

/** Allowed `design.density` values. */
export const MANIFEST_DENSITIES = Object.freeze(["compact", "comfortable", "spacious"]);
/** Allowed `design.theme` values. */
export const MANIFEST_THEMES = Object.freeze(["light-first", "dark-first", "dual"]);
/** Allowed `design.radius` values. */
export const MANIFEST_RADII = Object.freeze(["none", "small", "medium", "large", "full"]);

/** Exactly the allowed `rules` keys. */
export const MANIFEST_RULE_KEYS = Object.freeze([
  "allowArbitraryColors",
  "allowArbitraryRadius",
  "allowArbitraryShadows",
  "allowPrimitiveDuplication",
]);

/**
 * True for one value of a closed vocabulary.
 *
 * @param {readonly unknown[]} vocabulary
 * @param {unknown} value
 */
function isOneOf(vocabulary, value) {
  return vocabulary.includes(value);
}

/**
 * True for an array of unique, non-empty strings (the schema's string array).
 *
 * @param {unknown} value
 * @returns {value is string[]}
 */
export function isUniqueStringArray(value) {
  if (!Array.isArray(value)) return false;
  const seen = new Set();
  for (const item of value) {
    if (!isText(item)) return false;
    if (seen.has(item)) return false;
    seen.add(item);
  }
  return true;
}

/**
 * True for an own property of an object.
 *
 * @param {object} value
 * @param {string} key
 */
function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

/**
 * Record missing required keys and disallowed extra keys for an object with
 * `additionalProperties:false`. `allowedKeys` may be wider than `requiredKeys`
 * when some fields are optional (for example component metadata).
 *
 * @param {Record<string, unknown>} value
 * @param {readonly string[]} allowedKeys
 * @param {readonly string[]} requiredKeys
 * @param {string} prefix
 * @param {string[]} failures
 */
function collectAllowedKeys(value, allowedKeys, requiredKeys, prefix, failures) {
  for (const key of requiredKeys) {
    if (!hasOwn(value, key)) {
      failures.push(`${prefix}${key} is required.`);
    }
  }
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) {
      failures.push(`${prefix}${key} is not allowed.`);
    }
  }
}

/**
 * Record missing and disallowed keys for an object with `additionalProperties:false`.
 *
 * @param {Record<string, unknown>} value
 * @param {readonly string[]} requiredKeys
 * @param {string} prefix
 * @param {string[]} failures
 */
function collectExactKeys(value, requiredKeys, prefix, failures) {
  collectAllowedKeys(value, requiredKeys, requiredKeys, prefix, failures);
}

/**
 * Classify a manifest export target exactly as the generator classifies
 * package.json exports: a `.css`/`.json` string is an asset, any other string
 * and any conditional object is a public code entry, and any other value is
 * invalid (fail closed — it can never be proven to be an asset).
 *
 * @param {unknown} target
 * @returns {"asset" | "code" | "invalid"}
 */
export function classifyManifestExportTarget(target) {
  if (typeof target === "string") {
    return /\.css$/i.test(target) || /\.json$/i.test(target) ? "asset" : "code";
  }
  if (isPlainObject(target)) return "code";
  return "invalid";
}

/**
 * True for a safe lower-kebab token namespace like `maivand-a` or `prism`.
 *
 * @param {unknown} value
 */
function isSafeTokenNamespace(value) {
  return typeof value === "string" && TOKEN_NAMESPACE_PATTERN.test(value);
}

/**
 * @param {unknown} value
 * @param {string[]} failures
 */
function collectPackageNameFailures(value, failures) {
  if (typeof value !== "string" || !value.startsWith(PACKAGE_SCOPE)) {
    failures.push(`package must be a supported ${PACKAGE_SCOPE}* name.`);
    return;
  }
  const id = value.slice(PACKAGE_SCOPE.length);
  if (!SYSTEM_ID_PATTERN.test(id) || RESERVED_SYSTEM_IDS.includes(id)) {
    failures.push(`package ${JSON.stringify(value)} is not a supported ${PACKAGE_SCOPE}* name.`);
  }
}

/**
 * True for a safe npm package name used by an entrypoint requirement.
 *
 * @param {unknown} value
 */
function isSafePackageName(value) {
  return typeof value === "string" && PACKAGE_NAME_PATTERN.test(value);
}

/**
 * Collect one `effects` block's violations. Effects are optional everywhere
 * they appear; when declared, `features` must be a non-empty unique subset of
 * the closed feature list, `rendering` must be known, `reducedMotion` must be a
 * boolean, and `fallback` is only allowed for `webgl`/`mixed` rendering.
 *
 * @param {unknown} value
 * @param {string} prefix
 * @param {string[]} [failures] Aggregate list to append to.
 */
export function collectEffectsFailures(value, prefix, failures = []) {
  if (!isPlainObject(value)) {
    failures.push(`${prefix} must be an object.`);
    return failures;
  }
  collectAllowedKeys(value, EFFECT_FIELDS, EFFECT_REQUIRED_FIELDS, `${prefix}.`, failures);
  if (hasOwn(value, "features")) {
    if (!isUniqueStringArray(value.features)) {
      failures.push(`${prefix}.features must be an array of unique non-empty strings.`);
    } else if (value.features.length === 0) {
      failures.push(`${prefix}.features must be non-empty.`);
    } else {
      for (const feature of value.features) {
        if (!isOneOf(EFFECT_FEATURES, feature)) {
          failures.push(
            `${prefix}.features contains unknown value ${JSON.stringify(feature)}; allowed ` +
              `values are ${EFFECT_FEATURES.join(", ")}.`,
          );
        }
      }
    }
  }
  if (hasOwn(value, "rendering") && !isOneOf(EFFECT_RENDERING, value.rendering)) {
    failures.push(`${prefix}.rendering must be one of ${EFFECT_RENDERING.join(", ")}.`);
  }
  if (hasOwn(value, "reducedMotion") && typeof value.reducedMotion !== "boolean") {
    failures.push(`${prefix}.reducedMotion must be a boolean.`);
  }
  if (hasOwn(value, "fallback")) {
    if (!isOneOf(EFFECT_FALLBACKS, value.fallback)) {
      failures.push(`${prefix}.fallback must be one of ${EFFECT_FALLBACKS.join(", ")}.`);
    } else if (value.rendering === "dom") {
      failures.push(
        `${prefix}.fallback is only meaningful for "webgl" or "mixed" rendering; ` +
          '"dom" rendering has no graphics fallback.',
      );
    }
  }
  // Parity with the generator/schema: a declared "3d" feature is a real scene and
  // can never be DOM-only; CSS depth is not WebGL.
  if (Array.isArray(value.features) && value.features.includes("3d") && value.rendering === "dom") {
    failures.push(
      `${prefix}.features declares "3d" with "dom" rendering; a real 3D scene must declare ` +
        '"webgl" or "mixed" rendering (CSS depth is not WebGL).',
    );
  }
  return failures;
}

/**
 * Collect the `entrypoints` violations: a required map keyed `.` or
 * `./subpath` (with `.` and `./tokens` always declared), every key a real code
 * entrypoint (never CSS/JSON/manifest), and every value exactly a
 * `requirements` array of unique `{name, kind, range, optional}` entries.
 *
 * @param {unknown} value
 * @param {string[]} [failures] Aggregate list to append to.
 */
export function collectEntrypointsFailures(value, failures = []) {
  if (!isPlainObject(value)) {
    failures.push("entrypoints must be an object.");
    return failures;
  }
  const keys = Object.keys(value);
  if (keys.length === 0) {
    failures.push('entrypoints must declare at least the "." and "./tokens" entries.');
  }
  for (const key of DEFAULT_ENTRYPOINT_KEYS) {
    if (!hasOwn(value, key)) failures.push(`entrypoints[${JSON.stringify(key)}] is required.`);
  }
  for (const key of keys) {
    const keyLabel = `entrypoints[${JSON.stringify(key)}]`;
    if (NON_CODE_EXPORT_KEYS.includes(key) || /\.(css|json)$/i.test(key)) {
      failures.push(
        `${keyLabel} is not a code entrypoint; CSS, JSON, and manifest exports are ` +
          "not entrypoints.",
      );
      continue;
    }
    if (!ENTRYPOINT_KEY_PATTERN.test(key)) {
      failures.push(
        `${keyLabel} must be "." or a concrete lower-kebab "./segment/..." code entrypoint.`,
      );
      continue;
    }
    const entry = value[key];
    if (!isPlainObject(entry)) {
      failures.push(`${keyLabel} must be an object.`);
      continue;
    }
    collectExactKeys(entry, ENTRYPOINT_FIELDS, `${keyLabel}.`, failures);
    if (!hasOwn(entry, "requirements")) continue;
    if (!Array.isArray(entry.requirements)) {
      failures.push(`${keyLabel}.requirements must be an array.`);
      continue;
    }
    const seen = new Set();
    entry.requirements.forEach((requirement, index) => {
      const prefix = `${keyLabel}.requirements[${index}]`;
      if (!isPlainObject(requirement)) {
        failures.push(`${prefix} must be an object.`);
        return;
      }
      collectExactKeys(requirement, REQUIREMENT_FIELDS, `${prefix}.`, failures);
      if (!isSafePackageName(requirement.name)) {
        failures.push(`${prefix}.name must be a valid package name.`);
      } else if (seen.has(requirement.name)) {
        failures.push(
          `${keyLabel}.requirements declares duplicate requirement ` +
            `${JSON.stringify(requirement.name)}.`,
        );
      } else {
        seen.add(requirement.name);
      }
      if (!isOneOf(REQUIREMENT_KINDS, requirement.kind)) {
        failures.push(`${prefix}.kind must be one of ${REQUIREMENT_KINDS.join(", ")}.`);
      }
      // The range is copied verbatim from package.json (parity with the shipped
      // schema/generator), so it is any non-empty string; semver evaluation of a
      // peer requirement fails closed at use time when the range is unevaluable.
      if (typeof requirement.range !== "string" || requirement.range.trim() === "") {
        failures.push(`${prefix}.range must be a non-empty string.`);
      }
      if (typeof requirement.optional !== "boolean") {
        failures.push(`${prefix}.optional must be a boolean.`);
      }
    });
  }
  return failures;
}

/**
 * Collect the optional `extensions` violations. When present the map must be
 * non-empty, keyed by PascalCase runtime named exports that never collide with
 * the canonical component contract, and every entry must declare a positive
 * `apiVersion`, a declared non-tokens `entrypoint` whose `publicApi` includes
 * the export name, non-empty `description`/`docs`/`example`, and optional
 * validated `effects`.
 *
 * @param {unknown} value
 * @param {{ entrypoints?: unknown, publicApi?: unknown }} [catalog]
 * @param {string[]} [failures] Aggregate list to append to.
 */
export function collectExtensionsFailures(value, { entrypoints, publicApi } = {}, failures = []) {
  if (!isPlainObject(value)) {
    failures.push("extensions must be an object.");
    return failures;
  }
  const names = Object.keys(value);
  if (names.length === 0) {
    failures.push("extensions must be non-empty when declared.");
    return failures;
  }
  const entryKeys = isPlainObject(entrypoints) ? Object.keys(entrypoints) : [];
  for (const name of names) {
    const prefix = `extensions.${name}`;
    if (!EXTENSION_NAME_PATTERN.test(name)) {
      failures.push(`${prefix} must be a PascalCase named export.`);
    }
    if (isComponentName(name)) {
      failures.push(`${prefix} collides with the canonical component contract.`);
    }
    const extension = value[name];
    if (!isPlainObject(extension)) {
      failures.push(`${prefix} must be an object.`);
      continue;
    }
    collectAllowedKeys(
      extension,
      EXTENSION_FIELDS,
      EXTENSION_REQUIRED_FIELDS,
      `${prefix}.`,
      failures,
    );
    if (
      hasOwn(extension, "apiVersion") &&
      !(Number.isInteger(extension.apiVersion) && Number(extension.apiVersion) >= 1)
    ) {
      failures.push(`${prefix}.apiVersion must be a positive integer.`);
    }
    if (hasOwn(extension, "entrypoint")) {
      if (!isText(extension.entrypoint)) {
        failures.push(`${prefix}.entrypoint must be a non-empty string.`);
      } else if (!entryKeys.includes(extension.entrypoint)) {
        failures.push(
          `${prefix}.entrypoint ${JSON.stringify(extension.entrypoint)} is not a declared ` +
            "entrypoint.",
        );
      } else if (extension.entrypoint === TOKENS_ENTRYPOINT) {
        failures.push(`${prefix}.entrypoint must be a code entrypoint other than "./tokens".`);
      }
    }
    if (hasOwn(extension, "description") && !isText(extension.description)) {
      failures.push(`${prefix}.description must be a non-empty string.`);
    }
    for (const field of ["docs", "example"]) {
      if (hasOwn(extension, field) && !isPackagePath(extension[field])) {
        failures.push(`${prefix}.${field} must be a package-relative path starting with "./".`);
      }
    }
    if (hasOwn(extension, "effects")) {
      collectEffectsFailures(extension.effects, `${prefix}.effects`, failures);
    }
    const exported =
      isPlainObject(publicApi) && isText(extension.entrypoint)
        ? publicApi[extension.entrypoint]
        : undefined;
    if (Array.isArray(exported) && !exported.includes(name)) {
      failures.push(
        `publicApi.${extension.entrypoint} must include the extension export ${JSON.stringify(name)}.`,
      );
    }
  }
  return failures;
}

/**
 * Collect the reserved `./icons` entrypoint violations. Icons are not a
 * manifest field and not components: the only availability evidence is the real
 * `publicApi["./icons"]` export list. When that entrypoint is present it must be
 * a nonempty list of canonical `${Name}Icon` exports, and no other entrypoint
 * may publish a canonical icon export.
 *
 * @param {{ entrypoints?: unknown, publicApi?: unknown }} [catalog]
 * @param {string[]} [failures] Aggregate list to append to.
 */
export function collectIconEntrypointFailures({ entrypoints, publicApi } = {}, failures = []) {
  if (isPlainObject(publicApi)) {
    for (const [key, names] of Object.entries(publicApi)) {
      if (key === ICON_ENTRYPOINT || !Array.isArray(names)) continue;
      const misplaced = names.filter((name) => isCanonicalIconExportName(name));
      if (misplaced.length > 0) {
        failures.push(
          `publicApi[${JSON.stringify(key)}] publishes canonical icon export(s) ${misplaced.join(
            ", ",
          )}; every icon export must come from the single reserved "${ICON_ENTRYPOINT}" entrypoint.`,
        );
      }
    }
  }
  if (!isPlainObject(entrypoints) || !hasOwn(entrypoints, ICON_ENTRYPOINT)) return failures;
  if (!isPlainObject(publicApi) || !Array.isArray(publicApi[ICON_ENTRYPOINT])) {
    failures.push(
      `publicApi[${JSON.stringify(ICON_ENTRYPOINT)}] is required for the icon entrypoint.`,
    );
    return failures;
  }
  const names = publicApi[ICON_ENTRYPOINT];
  if (!isUniqueStringArray(names)) {
    failures.push(
      `publicApi[${JSON.stringify(ICON_ENTRYPOINT)}] must be an array of unique non-empty strings.`,
    );
    return failures;
  }
  if (names.length === 0) {
    failures.push(`publicApi[${JSON.stringify(ICON_ENTRYPOINT)}] must publish at least one icon.`);
    return failures;
  }
  const invalid = names.filter((name) => !isCanonicalIconExportName(name));
  if (invalid.length > 0) {
    failures.push(
      `publicApi[${JSON.stringify(ICON_ENTRYPOINT)}] must contain only canonical ` +
        `"${ICON_EXPORT_SUFFIX}"-suffixed icon exports; invalid: ${invalid.join(", ")}.`,
    );
  }
  return failures;
}

/**
 * @param {unknown} value
 * @param {unknown} entrypoints
 * @param {string[]} failures
 */
function collectPublicApiFailures(value, entrypoints, failures) {
  if (!isPlainObject(value)) {
    failures.push("publicApi must be an object.");
    return failures;
  }
  const entryKeys = isPlainObject(entrypoints) ? Object.keys(entrypoints) : [];
  for (const [key, entry] of Object.entries(value)) {
    if (!isUniqueStringArray(entry)) {
      failures.push(`publicApi.${key} must be an array of unique non-empty strings.`);
    }
    if (entryKeys.length > 0 && !entryKeys.includes(key)) {
      failures.push(`publicApi[${JSON.stringify(key)}] is not a declared entrypoint.`);
    }
  }
  for (const key of entryKeys) {
    if (!hasOwn(value, key)) {
      failures.push(`publicApi[${JSON.stringify(key)}] is required for the declared entrypoint.`);
    }
  }
  return failures;
}

/**
 * @param {unknown} value
 * @param {string[]} failures
 */
function collectDesignFailures(value, failures) {
  if (!isPlainObject(value)) {
    failures.push("design must be an object.");
    return;
  }
  collectExactKeys(value, ["density", "theme", "radius", "keywords"], "design.", failures);
  if (!isOneOf(MANIFEST_DENSITIES, value.density)) {
    failures.push(`design.density must be one of ${MANIFEST_DENSITIES.join(", ")}.`);
  }
  if (!isOneOf(MANIFEST_THEMES, value.theme)) {
    failures.push(`design.theme must be one of ${MANIFEST_THEMES.join(", ")}.`);
  }
  if (!isOneOf(MANIFEST_RADII, value.radius)) {
    failures.push(`design.radius must be one of ${MANIFEST_RADII.join(", ")}.`);
  }
  if (!isUniqueStringArray(value.keywords)) {
    failures.push("design.keywords must be an array of unique non-empty strings.");
  }
}

/**
 * @param {unknown} value
 * @param {string[]} failures
 */
function collectRulesFailures(value, failures) {
  if (!isPlainObject(value)) {
    failures.push("rules must be an object.");
    return;
  }
  collectExactKeys(value, MANIFEST_RULE_KEYS, "rules.", failures);
  for (const key of MANIFEST_RULE_KEYS) {
    if (typeof value[key] !== "boolean") {
      failures.push(`rules.${key} must be a boolean.`);
    }
  }
}

/**
 * The platform a shipped manifest is for. Only a native manifest names its own.
 *
 * @param {unknown} manifest
 */
export function manifestPlatform(manifest) {
  return isNativeManifest(manifest) ? "native" : "web";
}

/**
 * The Showcase page of the design system. Both platforms of a system share it.
 *
 * @param {{ platform?: string, system?: string, id?: string }} manifest
 */
export function showcaseRoute(manifest) {
  return `/showcase/${isNativeManifest(manifest) ? manifest.system : manifest.id}`;
}

/**
 * The manifest schema version each platform currently ships.
 *
 * @param {unknown} manifest
 */
export function expectedSchemaVersion(manifest) {
  return isNativeManifest(manifest) ? NATIVE_MANIFEST_SCHEMA_VERSION : MANIFEST_SCHEMA_VERSION;
}

/**
 * Strict current-contract detection. A web manifest is recognized only as
 * `(schemaVersion: 5, contractVersion: 4)` and a native one, which marks itself
 * with `platform: "native"`, only as `(schemaVersion: 1, contractVersion: 4)`.
 * Every other combination (including missing fields and retired string
 * `contract` markers) returns `null` so callers can fail closed.
 *
 * @param {unknown} manifest
 */
export function detectManifestContract(manifest) {
  if (!isPlainObject(manifest)) return null;
  if (
    manifest.schemaVersion === expectedSchemaVersion(manifest) &&
    manifest.contractVersion === CONTRACT_VERSION
  ) {
    return CONTRACT_VERSION;
  }
  return null;
}

/**
 * @param {Record<string, unknown>} manifest
 */
function unsupportedManifestMessage(manifest) {
  /** @param {unknown} value */
  const show = (value) => (value === undefined ? "undefined" : JSON.stringify(value));
  return (
    `Unsupported manifest metadata (schemaVersion ${show(manifest.schemaVersion)}, ` +
    `contractVersion ${show(manifest.contractVersion)}); expected ` +
    `(schemaVersion ${expectedSchemaVersion(manifest)}, contractVersion ${CONTRACT_VERSION}).`
  );
}

/**
 * Every problem of a native manifest, with the same identity checks as a web one.
 *
 * @param {Record<string, unknown>} manifest
 * @param {{ packageName?: string, version?: string }} identity
 */
function collectNativeManifestFailures(manifest, { packageName, version }) {
  const failures = inspectNativeManifest(manifest).map((issue) => issue.message);
  for (const [field, expected] of Object.entries({ package: packageName, version })) {
    if (expected !== undefined && manifest[field] !== expected) {
      failures.push(
        `${field} ${JSON.stringify(manifest[field] ?? null)} does not match ` +
          `${JSON.stringify(expected)}.`,
      );
    }
  }
  return failures;
}

/**
 * Collect the component-map violations (all required names, known optionals only).
 *
 * @param {unknown} value
 * @param {string[]} failures
 */
function collectComponentFailures(value, failures) {
  if (!isPlainObject(value)) {
    failures.push("components must be an object.");
    return;
  }
  const declared = Object.keys(value);
  for (const name of REQUIRED_COMPONENTS) {
    if (!hasOwn(value, name)) failures.push(`components.${name} is required.`);
  }
  for (const name of declared) {
    if (!isComponentName(name)) {
      failures.push(`components.${name} is not allowed.`);
    }
  }
  for (const name of COMPONENT_NAMES) {
    if (!hasOwn(value, name)) continue;
    const component = value[name];
    if (!isPlainObject(component)) {
      failures.push(`components.${name} must be an object.`);
      continue;
    }
    collectAllowedKeys(
      component,
      COMPONENT_FIELDS,
      COMPONENT_REQUIRED_FIELDS,
      `components.${name}.`,
      failures,
    );
    for (const field of COMPONENT_REQUIRED_FIELDS) {
      if (!isUniqueStringArray(component[field])) {
        failures.push(`components.${name}.${field} must be an array of unique non-empty strings.`);
      }
    }
    for (const field of COMPONENT_OPTIONAL_FIELDS) {
      if (component[field] !== undefined && !isText(component[field])) {
        failures.push(`components.${name}.${field} must be a non-empty string.`);
      }
    }
    if (hasOwn(component, "effects")) {
      collectEffectsFailures(component.effects, `components.${name}.effects`, failures);
    }
  }
}

/**
 * True when two arrays are element-wise equal.
 *
 * @param {readonly string[]} left
 * @param {readonly string[]} right
 */
function arraysEqual(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/**
 * Collect one capability category name-array's violations: uniqueness, known
 * component names, required-vs-optional classification, and exact equality with
 * the approved inventory.
 *
 * @param {unknown} value
 * @param {{ pool: readonly string[], expected: readonly string[], label: string }} rule
 * @param {string[]} failures
 */
function collectCapabilityArrayFailures(value, { pool, expected, label }, failures) {
  if (!isUniqueStringArray(value)) {
    failures.push(`${label} must be an array of unique non-empty strings.`);
    return;
  }
  for (const name of value) {
    if (!isComponentName(name)) {
      failures.push(`${label} contains unknown component ${JSON.stringify(name)}.`);
      continue;
    }
    if (!pool.includes(name)) {
      failures.push(
        `${label} must contain only ${pool === REQUIRED_COMPONENTS ? "required" : "optional"} ` +
          `components; ${JSON.stringify(name)} is ${
            pool === REQUIRED_COMPONENTS ? "optional" : "required"
          }.`,
      );
    }
  }
  if (arraysEqual(value, expected)) return;
  failures.push(
    expected.length === 0
      ? `${label} must be an empty array.`
      : `${label} must be exactly [${expected.join(", ")}].`,
  );
}

/**
 * Collect the `capabilities.categories` violations: exact category keys and
 * order, exactly the approved `required`/`optional` name arrays, known names,
 * uniqueness, and required-vs-optional classification.
 *
 * Category membership is the fixed contract inventory, shared by every current
 * manifest. It never declares per-system availability: availability is derived
 * from the presence of a name in `components`, so any extra availability field
 * fails closed here.
 *
 * Exported so catalog readers can fail closed on the same rules as the full
 * manifest validation. Pass `failures` to append to an aggregate list; the
 * returned array is that same list.
 *
 * @param {unknown} value The manifest `capabilities` block.
 * @param {string[]} [failures] Aggregate list to append to.
 */
export function collectCapabilitiesFailures(value, failures = []) {
  if (!isPlainObject(value)) {
    failures.push("capabilities must be an object.");
    return failures;
  }
  collectExactKeys(value, ["categories"], "capabilities.", failures);
  if (!isPlainObject(value.categories)) {
    if (hasOwn(value, "categories")) {
      failures.push("capabilities.categories must be an object.");
    }
    return failures;
  }
  const categories = value.categories;
  const actualKeys = Object.keys(categories);
  for (const key of actualKeys) {
    if (!isOneOf(CAPABILITY_CATEGORY_KEYS, key)) {
      failures.push(`capabilities.categories.${key} is not allowed.`);
    }
  }
  for (const key of CAPABILITY_CATEGORY_KEYS) {
    if (!hasOwn(categories, key)) {
      failures.push(`capabilities.categories.${key} is required.`);
    }
  }
  if (
    actualKeys.length === CAPABILITY_CATEGORY_KEYS.length &&
    actualKeys.every((key) => isOneOf(CAPABILITY_CATEGORY_KEYS, key)) &&
    !arraysEqual(actualKeys, CAPABILITY_CATEGORY_KEYS)
  ) {
    failures.push(
      `capabilities.categories keys must be ordered: ${CAPABILITY_CATEGORY_KEYS.join(", ")}.`,
    );
  }
  for (const key of CAPABILITY_CATEGORY_KEYS) {
    if (!hasOwn(categories, key)) continue;
    const category = categories[key];
    const prefix = `capabilities.categories.${key}`;
    if (!isPlainObject(category)) {
      failures.push(`${prefix} must be an object.`);
      continue;
    }
    collectExactKeys(category, CAPABILITY_CATEGORY_FIELDS, `${prefix}.`, failures);
    for (const field of /** @type {const} */ (["required", "optional"])) {
      if (!hasOwn(category, field)) continue;
      collectCapabilityArrayFailures(
        category[field],
        {
          pool: field === "required" ? REQUIRED_COMPONENTS : OPTIONAL_COMPONENTS,
          expected: CAPABILITY_CATEGORIES[key][field],
          label: `${prefix}.${field}`,
        },
        failures,
      );
    }
  }
  return failures;
}

/**
 * Collect the `tokens` block violations (nine groups, three artifact paths, naming).
 *
 * @param {unknown} value
 * @param {string[]} failures
 */
function collectTokenFailures(value, failures) {
  if (!isPlainObject(value)) {
    failures.push("tokens must be an object.");
    return;
  }
  collectExactKeys(value, ["groups", "artifacts", "names"], "tokens.", failures);
  if (!isPlainObject(value.groups)) {
    failures.push("tokens.groups must be an object.");
  } else {
    collectExactKeys(value.groups, TOKEN_GROUP_KEYS, "tokens.groups.", failures);
    for (const key of TOKEN_GROUP_KEYS) {
      if (hasOwn(value.groups, key) && !isUniqueStringArray(value.groups[key])) {
        failures.push(`tokens.groups.${key} must be an array of unique non-empty strings.`);
      }
    }
  }
  if (!isPlainObject(value.artifacts)) {
    failures.push("tokens.artifacts must be an object.");
  } else {
    collectExactKeys(value.artifacts, TOKEN_ARTIFACT_FIELDS, "tokens.artifacts.", failures);
    for (const key of TOKEN_ARTIFACT_FIELDS) {
      if (hasOwn(value.artifacts, key) && !isPackagePath(value.artifacts[key])) {
        failures.push(
          `tokens.artifacts.${key} must be a package-relative path starting with "./".`,
        );
      }
    }
  }
  if (!isPlainObject(value.names)) {
    failures.push("tokens.names must be an object.");
  } else {
    collectExactKeys(value.names, TOKEN_NAME_FIELDS, "tokens.names.", failures);
    for (const key of TOKEN_NAME_FIELDS) {
      if (hasOwn(value.names, key) && !isSafeTokenNamespace(value.names[key])) {
        failures.push(`tokens.names.${key} must be a safe lower-kebab namespace.`);
      }
    }
  }
}

/**
 * Collect the `docs` block violations (readme/agents required, known keys only).
 *
 * @param {unknown} value
 * @param {string[]} failures
 */
function collectDocsFailures(value, failures) {
  if (!isPlainObject(value)) {
    failures.push("docs must be an object.");
    return;
  }
  collectAllowedKeys(value, DOC_FIELDS, REQUIRED_DOC_FIELDS, "docs.", failures);
  for (const key of DOC_FIELDS) {
    if (hasOwn(value, key) && !isPackagePath(value[key])) {
      failures.push(`docs.${key} must be a package-relative path starting with "./".`);
    }
  }
}

/**
 * Collect every current manifest violation as actionable strings.
 *
 * @param {Record<string, unknown>} manifest
 * @param {{ packageName?: string, version?: string }} identity
 */
function collectWebManifestFailures(manifest, { packageName, version }) {
  /** @type {string[]} */
  const failures = [];
  collectAllowedKeys(
    manifest,
    MANIFEST_TOP_LEVEL_KEYS,
    MANIFEST_REQUIRED_TOP_LEVEL_KEYS,
    "",
    failures,
  );
  if (!isText(manifest.$schema)) failures.push("$schema must be a non-empty string.");
  if (manifest.schemaVersion !== MANIFEST_SCHEMA_VERSION) {
    failures.push(`schemaVersion must be ${MANIFEST_SCHEMA_VERSION}.`);
  }
  if (manifest.generated !== MANIFEST_GENERATED_MARKER) {
    failures.push(`generated must be "${MANIFEST_GENERATED_MARKER}".`);
  }
  if (manifest.contractVersion !== CONTRACT_VERSION) {
    failures.push(`contractVersion must be the numeric ${CONTRACT_VERSION}.`);
  }
  if (typeof manifest.id !== "string" || !SYSTEM_ID_PATTERN.test(manifest.id)) {
    failures.push("id must be lower-kebab-case.");
  }
  if (!isText(manifest.name)) failures.push("name must be a non-empty string.");
  collectPackageNameFailures(manifest.package, failures);
  if (packageName !== undefined && manifest.package !== packageName) {
    failures.push(
      `package ${JSON.stringify(manifest.package ?? null)} does not match "${packageName}".`,
    );
  }
  if (!isExactSemver(manifest.version)) failures.push("version must be an exact semver.");
  if (version !== undefined && manifest.version !== version) {
    failures.push(
      `version ${JSON.stringify(manifest.version ?? null)} does not match ${JSON.stringify(version)}.`,
    );
  }
  if (!isPlainObject(manifest.exports) || Object.keys(manifest.exports).length === 0) {
    failures.push("exports must be a non-empty object.");
  }
  collectEntrypointsFailures(manifest.entrypoints, failures);
  // Entrypoint/export linkage is bijective for public code: every declared
  // entrypoint must be a real package export, and every actual public code
  // export must be declared. Known CSS/JSON asset exports stay legal and are
  // never entrypoints; unknown target shapes fail closed because they cannot be
  // proven to be assets. This mirrors the generator's export classification.
  if (isPlainObject(manifest.exports)) {
    if (isPlainObject(manifest.entrypoints)) {
      for (const key of Object.keys(manifest.entrypoints)) {
        if (!hasOwn(manifest.exports, key)) {
          failures.push(`exports[${JSON.stringify(key)}] is required for the declared entrypoint.`);
          continue;
        }
        if (classifyManifestExportTarget(manifest.exports[key]) === "asset") {
          failures.push(
            `exports[${JSON.stringify(key)}] resolves to a CSS/JSON asset export; only code ` +
              "entrypoints can be declared.",
          );
        }
      }
    }
    for (const [key, target] of Object.entries(manifest.exports)) {
      const classification = classifyManifestExportTarget(target);
      if (classification === "invalid") {
        failures.push(
          `exports[${JSON.stringify(key)}] must be a string or conditional export target object.`,
        );
        continue;
      }
      if (classification === "asset") continue;
      if (!isPlainObject(manifest.entrypoints) || !hasOwn(manifest.entrypoints, key)) {
        failures.push(
          `exports[${JSON.stringify(key)}] is a public code export; declare it in "entrypoints".`,
        );
      }
    }
  }
  collectPublicApiFailures(manifest.publicApi, manifest.entrypoints, failures);
  collectIconEntrypointFailures(
    { entrypoints: manifest.entrypoints, publicApi: manifest.publicApi },
    failures,
  );
  if (hasOwn(manifest, "extensions")) {
    collectExtensionsFailures(
      manifest.extensions,
      { entrypoints: manifest.entrypoints, publicApi: manifest.publicApi },
      failures,
    );
  }
  collectComponentFailures(manifest.components, failures);
  collectCapabilitiesFailures(manifest.capabilities, failures);
  collectDesignFailures(manifest.design, failures);
  collectRulesFailures(manifest.rules, failures);
  collectTokenFailures(manifest.tokens, failures);
  collectDocsFailures(manifest.docs, failures);
  return failures;
}

/**
 * Collect every schema violation for a manifest as actionable strings.
 *
 * Dispatch is strict on the current pair of versions of the manifest's platform
 * (see {@link detectManifestContract}); any other pair fails closed with a
 * single dispatch failure. The native shape is owned by `@prism-system/contract`.
 *
 * @param {unknown} manifest
 * @param {{ packageName?: string, version?: string }} [identity] When given, the exact
 *   package name and version the manifest must have.
 * @returns {string[]}
 */
export function collectManifestFailures(manifest, { packageName, version } = {}) {
  if (!isPlainObject(manifest)) return ["manifest must be a JSON object."];
  if (detectManifestContract(manifest) === null) return [unsupportedManifestMessage(manifest)];
  return isNativeManifest(manifest)
    ? collectNativeManifestFailures(manifest, { packageName, version })
    : collectWebManifestFailures(manifest, { packageName, version });
}

/**
 * Validate a manifest completely and return it, or throw with every failure
 * aggregated. `packageName`/`version` add exact identity checks; `label` lets
 * callers keep their own error context.
 *
 * @template T
 * @param {T} manifest
 * @param {{ packageName?: string, version?: string, label?: string }} [options]
 * @returns {T}
 */
export function validateDesignSystemManifest(manifest, { packageName, version, label } = {}) {
  const failures = collectManifestFailures(manifest, { packageName, version });
  if (failures.length > 0) {
    const context =
      label ??
      (packageName !== undefined && version !== undefined
        ? ` for "${packageName}@${version}"`
        : "");
    throw new Error(`Invalid design-system manifest${context}: ${failures.join(" ")}`);
  }
  return manifest;
}
