/**
 * The shipped manifest of a React Native design-system package.
 *
 * A native package publishes `design-system.json` at `./manifest`, exactly like
 * a web package, and marks it with `platform: "native"`. The two shapes are
 * versioned independently: a web manifest (schema 5) has no `platform` field
 * and did not change, so every released web reader keeps working and rejects a
 * native manifest by its schema version.
 */
import { CONTRACT_VERSION } from "../components.js";
import { ICON_EXPORT_NAMES } from "../icons.js";
import { NATIVE_COMPONENTS, NATIVE_VERIFICATIONS } from "../platforms.js";
import { TOKEN_GROUP_KEYS } from "../tokens/source.js";
import { Checker, isPackagePath, isPlainObject, isText } from "./checks.js";

/** @import { CatalogIssue, NativeManifest } from "./types.js" */

/** Version of the native manifest shape. */
export const NATIVE_MANIFEST_SCHEMA_VERSION = 1;

export const NATIVE_MANIFEST_SCHEMA_URL =
  "https://github.com/maivand-rahmani/prism-system/schemas/native-design-system.schema.json";

/** The `generated` marker written into every manifest, on both platforms. */
export const MANIFEST_GENERATED_MARKER = "prism-system/design-system-manifest";

/** A native package is always named after its web package. */
export const NATIVE_PACKAGE_SUFFIX = "-native";

const SEMVER = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;
const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const ENTRYPOINT = /^\.(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
const EXTENSION_NAME = /^[A-Z][A-Za-z0-9]*$/;
const FINGERPRINT = /^fnv1a64-[0-9a-f]{16}$/;

/**
 * Whether a manifest describes a native package.
 *
 * @param {unknown} manifest
 * @returns {manifest is NativeManifest}
 */
export function isNativeManifest(manifest) {
  return isPlainObject(manifest) && manifest.platform === "native";
}

/**
 * @param {unknown} value
 * @param {string} path
 * @param {Checker} check
 */
function checkEffects(value, path, check) {
  if (value === undefined) return;
  const effects = check.object(value, path, {
    required: ["features", "rendering", "reducedMotion"],
    optional: ["fallback"],
  });
  if (!effects) return;
  check.names(effects.features, `${path}.features`, {
    allowed: ["depth", "motion", "3d"],
    nonEmpty: true,
  });
  check.expect(
    effects.rendering === "view" || effects.rendering === "canvas",
    `${path}.rendering`,
    'must be "view" or "canvas".',
  );
  check.expect(
    typeof effects.reducedMotion === "boolean",
    `${path}.reducedMotion`,
    "must be a boolean.",
  );
}

/**
 * @param {unknown} value
 * @param {string[]} rootExports
 * @param {Checker} check
 */
function checkComponents(value, rootExports, check) {
  if (!isPlainObject(value)) {
    check.add("components", "must be an object.");
    return;
  }
  check.names(Object.keys(value), "components", { allowed: NATIVE_COMPONENTS, ordered: true });
  for (const [name, raw] of Object.entries(value)) {
    const path = `components.${name}`;
    const component = check.object(raw, path, {
      required: ["variants", "sizes", "members", "verified"],
      optional: ["effects", "description", "docs", "example", "differences"],
    });
    if (!component) continue;
    for (const field of ["variants", "sizes", "members"]) {
      check.names(component[field], `${path}.${field}`);
    }
    check.names(component.verified, `${path}.verified`, {
      allowed: NATIVE_VERIFICATIONS,
      ordered: true,
    });
    check.names(component.differences, `${path}.differences`, { nonEmpty: true });
    checkEffects(component.effects, `${path}.effects`, check);
    check.expect(
      rootExports.includes(name),
      path,
      'is declared but not exported from "."; a component is available only when it is real.',
    );
  }
}

/**
 * @param {Record<string, unknown>} manifest
 * @param {Checker} check
 * @returns {Record<string, string[]>}
 */
function checkEntrypoints(manifest, check) {
  /** @type {Record<string, string[]>} */
  const publicApi = {};
  const entrypoints = isPlainObject(manifest.entrypoints) ? manifest.entrypoints : {};
  check.expect(isPlainObject(manifest.entrypoints), "entrypoints", "must be an object.");
  check.expect(isPlainObject(manifest.publicApi), "publicApi", "must be an object.");
  check.expect(isPlainObject(manifest.exports), "exports", "must be an object.");
  const api = isPlainObject(manifest.publicApi) ? manifest.publicApi : {};
  const exports = isPlainObject(manifest.exports) ? manifest.exports : {};
  for (const key of [".", "./tokens"]) {
    check.expect(key in entrypoints, `entrypoints["${key}"]`, "is required.");
  }
  for (const key of new Set([...Object.keys(entrypoints), ...Object.keys(api)])) {
    const path = `entrypoints["${key}"]`;
    check.expect(ENTRYPOINT.test(key), path, 'must be "." or a lower-kebab "./subpath".');
    check.expect(key in exports, `exports["${key}"]`, "is required for the declared entrypoint.");
    check.expect(key in api, `publicApi["${key}"]`, "is required for the declared entrypoint.");
    publicApi[key] = check.names(api[key], `publicApi["${key}"]`);
    const entry = check.object(entrypoints[key], path, { required: ["requirements"] });
    if (!entry) continue;
    if (!Array.isArray(entry.requirements)) {
      check.add(`${path}.requirements`, "must be an array.");
      continue;
    }
    entry.requirements.forEach((raw, index) => {
      const at = `${path}.requirements[${index}]`;
      const record = check.object(raw, at, { required: ["name", "kind", "range", "optional"] });
      if (!record) return;
      check.expect(isText(record.name), `${at}.name`, "must be a package name.");
      check.expect(isText(record.range), `${at}.range`, "must be a version range.");
      check.expect(
        record.kind === "dependency" || record.kind === "peer",
        `${at}.kind`,
        'must be "dependency" or "peer".',
      );
      check.expect(typeof record.optional === "boolean", `${at}.optional`, "must be a boolean.");
    });
  }
  if ("./icons" in publicApi) {
    check.names(publicApi["./icons"], 'publicApi["./icons"]', {
      allowed: ICON_EXPORT_NAMES,
      nonEmpty: true,
    });
  }
  return publicApi;
}

/**
 * @param {unknown} value
 * @param {Record<string, string[]>} publicApi
 * @param {Checker} check
 */
function checkExtensions(value, publicApi, check) {
  if (value === undefined) return;
  if (!isPlainObject(value) || Object.keys(value).length === 0) {
    check.add("extensions", "must be a non-empty object; omit it when there are none.");
    return;
  }
  for (const [name, raw] of Object.entries(value)) {
    const path = `extensions.${name}`;
    check.expect(
      EXTENSION_NAME.test(name) &&
        !(/** @type {readonly string[]} */ (NATIVE_COMPONENTS).includes(name)),
      path,
      "must be a PascalCase name outside the shared contract.",
    );
    const extension = check.object(raw, path, {
      required: ["apiVersion", "entrypoint", "description", "docs", "example"],
      optional: ["effects"],
    });
    if (!extension) continue;
    check.expect(
      Number.isInteger(extension.apiVersion) && Number(extension.apiVersion) >= 1,
      `${path}.apiVersion`,
      "must be a positive integer.",
    );
    check.expect(
      publicApi[String(extension.entrypoint)]?.includes(name) ?? false,
      `${path}.entrypoint`,
      "must name a declared entrypoint that exports the extension.",
    );
    check.expect(isText(extension.description), `${path}.description`, "must not be empty.");
    for (const field of ["docs", "example"]) {
      check.expect(
        isPackagePath(extension[field]),
        `${path}.${field}`,
        'must be a package-relative path starting with "./".',
      );
    }
    checkEffects(extension.effects, `${path}.effects`, check);
  }
}

/**
 * @param {unknown} value
 * @param {unknown} system
 * @param {Checker} check
 */
function checkTokens(value, system, check) {
  const tokens = check.object(value, "tokens", { required: ["groups", "artifacts", "source"] });
  if (!tokens) return;
  const groups = check.object(tokens.groups, "tokens.groups", { required: TOKEN_GROUP_KEYS });
  for (const key of TOKEN_GROUP_KEYS) check.names(groups?.[key], `tokens.groups.${key}`);
  const artifacts = check.object(tokens.artifacts, "tokens.artifacts", {
    required: ["typescript"],
  });
  if (artifacts) {
    check.expect(
      artifacts.typescript === "./tokens",
      "tokens.artifacts.typescript",
      'must be "./tokens".',
    );
  }
  const source = check.object(tokens.source, "tokens.source", {
    required: ["package", "version", "fingerprint"],
  });
  if (!source) return;
  check.expect(
    source.package === `@prism-system/ui-${String(system)}`,
    "tokens.source.package",
    "must be the web package of the same design system.",
  );
  check.expect(
    typeof source.version === "string" && SEMVER.test(source.version),
    "tokens.source.version",
    "must be an exact version.",
  );
  check.expect(
    typeof source.fingerprint === "string" && FINGERPRINT.test(source.fingerprint),
    "tokens.source.fingerprint",
    "must be a token fingerprint.",
  );
}

/**
 * Report every problem in a native manifest.
 *
 * @param {unknown} raw
 * @returns {CatalogIssue[]}
 */
export function inspectNativeManifest(raw) {
  const check = new Checker();
  const manifest = check.object(raw, "", {
    required: [
      "$schema",
      "schemaVersion",
      "generated",
      "platform",
      "contractVersion",
      "id",
      "system",
      "name",
      "package",
      "version",
      "exports",
      "publicApi",
      "entrypoints",
      "components",
      "tokens",
      "docs",
    ],
    optional: ["extensions"],
  });
  if (!manifest) return check.issues;
  check.expect(
    manifest.schemaVersion === NATIVE_MANIFEST_SCHEMA_VERSION,
    "schemaVersion",
    `must be ${NATIVE_MANIFEST_SCHEMA_VERSION}.`,
  );
  check.expect(
    manifest.generated === MANIFEST_GENERATED_MARKER,
    "generated",
    `must be "${MANIFEST_GENERATED_MARKER}".`,
  );
  check.expect(manifest.platform === "native", "platform", 'must be "native".');
  check.expect(
    manifest.contractVersion === CONTRACT_VERSION,
    "contractVersion",
    `must be ${CONTRACT_VERSION}.`,
  );
  const system = manifest.system;
  check.expect(typeof system === "string" && KEBAB.test(system), "system", "must be a system id.");
  check.expect(
    manifest.id === `${String(system)}${NATIVE_PACKAGE_SUFFIX}`,
    "id",
    `must be the system id followed by "${NATIVE_PACKAGE_SUFFIX}".`,
  );
  check.expect(
    manifest.package === `@prism-system/ui-${String(manifest.id)}`,
    "package",
    "must be the canonical package name of the id.",
  );
  check.expect(isText(manifest.name), "name", "must not be empty.");
  check.expect(
    typeof manifest.version === "string" && SEMVER.test(manifest.version),
    "version",
    "must be an exact version.",
  );
  const publicApi = checkEntrypoints(manifest, check);
  checkComponents(manifest.components, publicApi["."] ?? [], check);
  checkExtensions(manifest.extensions, publicApi, check);
  checkTokens(manifest.tokens, system, check);
  const docs = check.object(manifest.docs, "docs", {
    required: ["readme", "agents"],
    optional: ["components", "usage", "foundations"],
  });
  for (const [key, value] of Object.entries(docs ?? {})) {
    check.expect(
      isPackagePath(value),
      `docs.${key}`,
      'must be a package-relative path starting with "./".',
    );
  }
  return check.issues;
}

/**
 * Validate a native manifest, or throw with every problem.
 *
 * @param {unknown} raw
 * @returns {NativeManifest}
 */
export function parseNativeManifest(raw) {
  const issues = inspectNativeManifest(raw);
  if (issues.length > 0) {
    throw new Error(`Invalid native manifest: ${issues.map((issue) => issue.message).join(" ")}`);
  }
  return /** @type {NativeManifest} */ (raw);
}
