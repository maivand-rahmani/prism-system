/**
 * `prism.components.json`: the components a project adds to Prism.
 *
 * The contract's own names stay closed, because every system promises them. A
 * component that only some products need is declared here instead, by whoever
 * owns it: an application, a shared package, or a design system. The record says
 * the same things a built-in component's manifest says, so every catalog reader
 * treats both alike.
 */
import { CONTRACT_VERSION, COMPONENT_NAMES, isComponentName } from "../components.js";
import { ICON_NAMES, isCanonicalIconExportName } from "../icons.js";
import { NATIVE_COMPONENTS, NATIVE_VERIFICATIONS, PLATFORMS } from "../platforms.js";
import { SEMANTIC_TOKENS } from "../tokens/source.js";
import { Checker, isPackagePath, isPlainObject, isText } from "../catalog/checks.js";

/** @import { CatalogIssue } from "../catalog/types.js" */
/** @import { Platform } from "../platforms.js" */
/** @import { ComponentKit } from "./types.js" */

/** Version of the `prism.components.json` shape. */
export const COMPONENT_KIT_SCHEMA_VERSION = 1;

/** The file a project declares its additional components in. */
export const COMPONENT_KIT_FILENAME = "prism.components.json";

export const COMPONENT_KIT_SCHEMA_URL =
  "https://github.com/maivand-rahmani/prism-system/schemas/component-kit.schema.json";

export const KIT_STATUSES = Object.freeze(/** @type {const} */ (["experimental", "stable"]));

/** Checks a kit component or a recipe can record on each platform, in canonical order. */
export const TARGET_VERIFICATIONS = Object.freeze({
  web: Object.freeze(/** @type {const} */ (["types", "render", "visual", "a11y"])),
  native: NATIVE_VERIFICATIONS,
});

/** Tokens that only some systems declare. */
export const OPTIONAL_TOKENS = Object.freeze(
  SEMANTIC_TOKENS.filter(({ optional }) => optional).map(({ path }) => path),
);

const EFFECT_FEATURES = Object.freeze(["depth", "motion", "3d"]);
const EFFECT_RENDERINGS = Object.freeze(["dom", "webgl", "mixed", "native"]);
const EFFECT_FALLBACKS = Object.freeze(["static", "none"]);

const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const EXPORT_NAME = /^[A-Z][A-Za-z0-9]*$/;

/**
 * Why a name cannot be used for an additional component, or `null` when it can.
 *
 * @param {string} name
 * @returns {string | null}
 */
export function additionalNameProblem(name) {
  if (!EXPORT_NAME.test(name)) return "must be a PascalCase component name.";
  if (isComponentName(name)) {
    return `is a contract component. Implement it in the design system, or choose another name.`;
  }
  if (isCanonicalIconExportName(name)) return "is reserved for a canonical icon.";
  if (name === "DesignSystem") return "is reserved for the design-system object.";
  return null;
}

/**
 * The id of an additional component across owners, e.g. `habit-kit#WeekStreak`.
 *
 * @param {string} owner
 * @param {string} name
 */
export function additionalComponentId(owner, name) {
  return `${owner}#${name}`;
}

/**
 * @param {unknown} raw
 * @param {string} path
 * @param {Checker} check
 */
export function checkDependencies(raw, path, check) {
  if (!Array.isArray(raw)) {
    check.add(path, "must be an array.");
    return;
  }
  raw.forEach((item, index) => {
    const at = `${path}[${index}]`;
    const dependency = check.object(item, at, { required: ["name", "range"] });
    if (!dependency) return;
    check.expect(isText(dependency.name), `${at}.name`, "must be a package name.");
    check.expect(isText(dependency.range), `${at}.range`, "must be a version range.");
  });
}

/**
 * @param {unknown} value
 * @param {string} path
 * @param {Checker} check
 */
function checkPath(value, path, check) {
  check.expect(isPackagePath(value), path, 'must be a path inside the kit starting with "./".');
}

/**
 * @param {unknown} raw
 * @param {string} path
 * @param {Checker} check
 */
function checkExamples(raw, path, check) {
  if (!Array.isArray(raw) || raw.length === 0) {
    check.add(path, "must list at least one example.");
    return;
  }
  raw.forEach((item, index) => {
    const at = `${path}[${index}]`;
    const example = check.object(item, at, { required: ["id", "title", "module", "export"] });
    if (!example) return;
    check.expect(
      typeof example.id === "string" && KEBAB.test(example.id),
      `${at}.id`,
      "must be lower-kebab-case.",
    );
    check.expect(isText(example.title), `${at}.title`, "must not be empty.");
    checkPath(example.module, `${at}.module`, check);
    check.expect(
      typeof example.export === "string" && EXPORT_NAME.test(example.export),
      `${at}.export`,
      "must be a PascalCase named export.",
    );
  });
  check.names(
    raw.map((example) => (isPlainObject(example) ? example.id : undefined)),
    path,
  );
}

/**
 * @param {unknown} raw
 * @param {Platform} platform
 * @param {string} path
 * @param {Checker} check
 */
function checkEffects(raw, platform, path, check) {
  const effects = check.object(raw, path, {
    required: ["features", "rendering", "reducedMotion"],
    optional: ["fallback"],
  });
  if (!effects) return;
  check.names(effects.features, `${path}.features`, { allowed: EFFECT_FEATURES, nonEmpty: true });
  check.names([effects.rendering], `${path}.rendering`, { allowed: EFFECT_RENDERINGS });
  check.expect(
    (effects.rendering === "native") === (platform === "native"),
    `${path}.rendering`,
    `does not match the ${platform} platform.`,
  );
  check.expect(
    typeof effects.reducedMotion === "boolean",
    `${path}.reducedMotion`,
    "must be a boolean.",
  );
  if (effects.fallback !== undefined) {
    check.names([effects.fallback], `${path}.fallback`, { allowed: EFFECT_FALLBACKS });
  }
}

/**
 * @param {unknown} raw
 * @param {Platform} platform
 * @param {string} path
 * @param {boolean} stable
 * @param {Checker} check
 */
function checkTarget(raw, platform, path, stable, check) {
  const target = check.object(raw, path, {
    required: [
      "module",
      "import",
      "examples",
      "components",
      "icons",
      "tokens",
      "dependencies",
      "tests",
      "verified",
    ],
    optional: ["effects"],
  });
  if (!target) return;
  checkPath(target.module, `${path}.module`, check);
  check.expect(isText(target.import), `${path}.import`, "must be a module specifier.");
  checkExamples(target.examples, `${path}.examples`, check);
  check.names(target.components, `${path}.components`, {
    allowed: platform === "native" ? NATIVE_COMPONENTS : COMPONENT_NAMES,
    ordered: true,
  });
  check.names(target.icons, `${path}.icons`, { allowed: ICON_NAMES, ordered: true });
  check.names(target.tokens, `${path}.tokens`, { allowed: OPTIONAL_TOKENS, ordered: true });
  checkDependencies(target.dependencies, `${path}.dependencies`, check);
  const tests = check.names(target.tests, `${path}.tests`, { nonEmpty: stable });
  tests.forEach((test, index) => checkPath(test, `${path}.tests[${index}]`, check));
  check.names(target.verified, `${path}.verified`, {
    allowed: TARGET_VERIFICATIONS[platform],
    ordered: true,
    nonEmpty: stable,
  });
  if (target.effects !== undefined) {
    checkEffects(target.effects, platform, `${path}.effects`, check);
  }
}

/**
 * @param {string} name
 * @param {unknown} raw
 * @param {Checker} check
 */
function checkComponent(name, raw, check) {
  const path = `components.${name}`;
  const problem = additionalNameProblem(name);
  if (problem) check.add(path, problem);
  const component = check.object(raw, path, {
    required: [
      "apiVersion",
      "status",
      "summary",
      "category",
      "variants",
      "sizes",
      "members",
      "accessibility",
      "docs",
      "platforms",
    ],
  });
  if (!component) return;
  check.expect(
    Number.isInteger(component.apiVersion) && Number(component.apiVersion) > 0,
    `${path}.apiVersion`,
    "must be a positive integer.",
  );
  check.names([component.status], `${path}.status`, { allowed: KIT_STATUSES });
  check.expect(isText(component.summary), `${path}.summary`, "must not be empty.");
  check.expect(
    typeof component.category === "string" && KEBAB.test(component.category),
    `${path}.category`,
    "must be lower-kebab-case.",
  );
  for (const field of ["variants", "sizes", "members"]) {
    check.names(component[field], `${path}.${field}`);
  }
  check.names(component.accessibility, `${path}.accessibility`, { nonEmpty: true });
  checkPath(component.docs, `${path}.docs`, check);
  if (!isPlainObject(component.platforms) || Object.keys(component.platforms).length === 0) {
    check.add(`${path}.platforms`, "must declare at least one implemented platform.");
    return;
  }
  check.names(Object.keys(component.platforms), `${path}.platforms`, { allowed: PLATFORMS });
  for (const platform of PLATFORMS) {
    if (platform in component.platforms) {
      checkTarget(
        component.platforms[platform],
        platform,
        `${path}.platforms.${platform}`,
        component.status === "stable",
        check,
      );
    }
  }
}

/**
 * Report every problem in a `prism.components.json` document. This reads only
 * the document; `inspectKitSources` compares it with the files it names.
 *
 * @param {unknown} raw
 * @returns {CatalogIssue[]}
 */
export function inspectComponentKit(raw) {
  const check = new Checker();
  const kit = check.object(raw, "", {
    required: ["$schema", "schemaVersion", "contractVersion", "id", "name", "components"],
  });
  if (!kit) return check.issues;
  check.expect(
    kit.schemaVersion === COMPONENT_KIT_SCHEMA_VERSION,
    "schemaVersion",
    `must be ${COMPONENT_KIT_SCHEMA_VERSION}.`,
  );
  check.expect(
    kit.contractVersion === CONTRACT_VERSION,
    "contractVersion",
    `must be ${CONTRACT_VERSION}.`,
  );
  check.expect(typeof kit.id === "string" && KEBAB.test(kit.id), "id", "must be lower-kebab-case.");
  check.expect(isText(kit.name), "name", "must not be empty.");
  if (!isPlainObject(kit.components)) {
    check.add("components", "must be an object keyed by component name.");
    return check.issues;
  }
  for (const [name, component] of Object.entries(kit.components)) {
    checkComponent(name, component, check);
  }
  return check.issues;
}

/**
 * Validate a `prism.components.json` document, or throw with every problem.
 *
 * @param {unknown} raw
 * @returns {ComponentKit}
 */
export function parseComponentKit(raw) {
  const issues = inspectComponentKit(raw);
  if (issues.length > 0) {
    throw new Error(`Invalid component kit: ${issues.map((issue) => issue.message).join(" ")}`);
  }
  return /** @type {ComponentKit} */ (raw);
}
