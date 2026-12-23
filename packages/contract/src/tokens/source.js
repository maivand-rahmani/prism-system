/**
 * The token source engine: validation and reference resolution for
 * `tokens.source.json`.
 *
 * This is the single validation authority. The manifest generator, Studio, and
 * the CLI all call it, so a draft accepted in the browser is exactly a draft
 * the generator accepts. It is pure: no file system, no DOM.
 */

/** @import { TokenIssue, ResolvedTokens } from "./types.js" */
/** @typedef {Record<string, unknown>} JsonObject */
/** @typedef {{ leaf: true, validate: (value: unknown) => string | null, describe: string }} LeafNode */
/** @typedef {{ leaf: false, properties: Record<string, ShapeNode>, required: string[] }} ObjectNode */
/** @typedef {LeafNode | ObjectNode} ShapeNode */
/** @typedef {{ node: LeafNode, ref?: string, literal?: unknown }} TokenLeaf */

/** The canonical package-relative token source filename. */
export const TOKENS_SOURCE_FILENAME = "tokens.source.json";

/** Token source schema version. */
export const TOKENS_SOURCE_SCHEMA_VERSION = 1;

/** `$schema` reference written into a token source. */
export const TOKENS_SOURCE_SCHEMA_URL =
  "https://github.com/maivand-rahmani/prism-system/schemas/tokens.source.schema.json";

/** Token group keys, in canonical order. */
export const TOKEN_GROUP_KEYS = Object.freeze(
  /** @type {const} */ ([
    "themes",
    "typography",
    "spacing",
    "containers",
    "breakpoints",
    "layers",
    "radius",
    "shadow",
    "motion",
  ]),
);

const DIMENSION_UNITS = Object.freeze(["px", "rem", "em", "ch", "vw", "vh", "%"]);
const ABSOLUTE_UNITS = Object.freeze(["px", "rem", "em"]);
const NONNEGATIVE_DIMENSION_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)(px|rem|em|ch|vw|vh|%)$/;
const SIGNED_DIMENSION_PATTERN = /^-?(?:\d+(?:\.\d+)?|\.\d+)(px|rem|em|ch|vw|vh|%)$/;
const NONNEGATIVE_ABSOLUTE_DIMENSION_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)(px|rem|em)$/;
const TIME_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)(ms|s)$/;
const DECLARATION_DELIMITERS = /[;{}<>!]/;

/**
 * @param {unknown} value
 * @returns {value is JsonObject}
 */
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {LeafNode["validate"]} validate
 * @param {string} describe
 * @returns {LeafNode}
 */
function tokenLeaf(validate, describe) {
  return { leaf: true, validate, describe };
}

/**
 * @param {Record<string, ShapeNode>} properties
 * @param {string[]} [required]
 * @returns {ObjectNode}
 */
function tokenObject(properties, required) {
  return { leaf: false, properties, required: required ?? Object.keys(properties) };
}

/**
 * An object whose keys all share one leaf factory.
 *
 * @param {readonly string[]} keys
 * @param {() => LeafNode} leaf
 */
function uniformObject(keys, leaf) {
  return tokenObject(Object.fromEntries(keys.map((key) => [key, leaf()])));
}

/** @param {unknown} value */
function isSafeDeclarationValue(value) {
  return (
    typeof value === "string" && value.trim().length > 0 && !DECLARATION_DELIMITERS.test(value)
  );
}

function colorLeaf() {
  return tokenLeaf(
    (value) =>
      isSafeDeclarationValue(value)
        ? null
        : `must be a safe CSS color literal with no declaration delimiters (received ${JSON.stringify(
            value,
          )}).`,
    "a color literal",
  );
}

/**
 * A finite CSS length leaf. Dimensions are non-negative by default; only
 * `typography.letterSpacing` opts into signed values. `absoluteOnly` narrows
 * the allowed units to px/rem/em (breakpoints) and is always non-negative.
 */
function dimensionLeaf({ absoluteOnly = false, signed = false } = {}) {
  const units = absoluteOnly ? ABSOLUTE_UNITS : DIMENSION_UNITS;
  const unitList = `${units.slice(0, -1).join(", ")}, or ${units[units.length - 1]}`;
  const pattern = absoluteOnly
    ? NONNEGATIVE_ABSOLUTE_DIMENSION_PATTERN
    : signed
      ? SIGNED_DIMENSION_PATTERN
      : NONNEGATIVE_DIMENSION_PATTERN;
  return tokenLeaf(
    (value) =>
      typeof value === "string" && pattern.test(value)
        ? null
        : `must be a valid length using ${unitList} (received ${JSON.stringify(value)}).`,
    absoluteOnly ? "an absolute length (px, rem, em)" : "a length",
  );
}

function timeLeaf() {
  return tokenLeaf(
    (value) =>
      typeof value === "string" && TIME_PATTERN.test(value)
        ? null
        : `must be a valid duration using ms or s (received ${JSON.stringify(value)}).`,
    "a time duration",
  );
}

function layerLeaf() {
  const describe = "an integer";
  return tokenLeaf(
    (value) =>
      Number.isInteger(value) && Number(value) >= 0
        ? null
        : `must be ${describe} (received ${JSON.stringify(value)}).`,
    describe,
  );
}

function lineHeightLeaf() {
  return tokenLeaf((value) => {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) return null;
    if (typeof value === "string" && NONNEGATIVE_DIMENSION_PATTERN.test(value)) return null;
    return `must be a positive number or a valid length (received ${JSON.stringify(value)}).`;
  }, "a line height (positive number or length)");
}

function fontWeightLeaf() {
  return tokenLeaf(
    (value) =>
      Number.isInteger(value) && Number(value) >= 100 && Number(value) <= 900
        ? null
        : `must be a font weight between 100 and 900 (received ${JSON.stringify(value)}).`,
    "a font weight",
  );
}

/** @param {string} describe */
function safeStringLeaf(describe) {
  return tokenLeaf(
    (value) =>
      isSafeDeclarationValue(value)
        ? null
        : `must be ${describe} (received ${JSON.stringify(value)}).`,
    describe,
  );
}

/** The optional categorical hues; each declares a solid, vivid, and soft tone. */
export const ACCENT_HUES = Object.freeze(
  /** @type {const} */ (["forest", "sky", "clay", "honey", "plum", "teal", "rose", "slate"]),
);

const COLOR_SHAPE = tokenObject(
  {
    text: uniformObject(["primary", "secondary", "muted", "inverse"], colorLeaf),
    surface: uniformObject(["canvas", "raised", "sunken", "inverse"], colorLeaf),
    border: uniformObject(["default", "strong", "focus"], colorLeaf),
    action: uniformObject(
      ["primary", "primaryHover", "primaryText", "secondary", "secondaryHover", "secondaryText"],
      colorLeaf,
    ),
    status: uniformObject(["info", "success", "warning", "danger"], colorLeaf),
    accent: uniformObject(
      ACCENT_HUES.flatMap((hue) => [hue, `${hue}Vivid`, `${hue}Soft`]),
      colorLeaf,
    ),
  },
  ["text", "surface", "border", "action", "status"],
);

const FAMILY_LEAF = () => safeStringLeaf("a font family list");
const EASING_LEAF = () => safeStringLeaf("an easing function");

/**
 * The canonical token shape. `schemas/tokens.source.schema.json` mirrors it for
 * editors and is compared with it by a test.
 *
 * @type {Readonly<Record<(typeof TOKEN_GROUP_KEYS)[number], ObjectNode>>}
 */
export const TOKEN_SHAPE = Object.freeze({
  themes: tokenObject({
    light: tokenObject({ color: COLOR_SHAPE }),
    dark: tokenObject({ color: COLOR_SHAPE }),
  }),
  typography: tokenObject({
    family: tokenObject(
      {
        sans: FAMILY_LEAF(),
        display: FAMILY_LEAF(),
        mono: FAMILY_LEAF(),
        handwriting: FAMILY_LEAF(),
      },
      ["sans", "mono"],
    ),
    size: uniformObject(["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"], dimensionLeaf),
    weight: uniformObject(["light", "normal", "medium", "semibold", "bold"], fontWeightLeaf),
    lineHeight: uniformObject(["tight", "normal", "relaxed"], lineHeightLeaf),
    letterSpacing: uniformObject(["tight", "normal", "wide"], () =>
      dimensionLeaf({ signed: true }),
    ),
  }),
  spacing: tokenObject({
    scale: uniformObject(["0", "1", "2", "3", "4", "6", "8", "12", "16", "24"], dimensionLeaf),
    semantic: uniformObject(["inline", "inset", "stack", "section"], dimensionLeaf),
  }),
  containers: uniformObject(["narrow", "content", "wide", "full"], dimensionLeaf),
  breakpoints: uniformObject(["sm", "md", "lg", "xl"], () => dimensionLeaf({ absoluteOnly: true })),
  layers: uniformObject(
    ["base", "dropdown", "sticky", "overlay", "modal", "toast", "tooltip"],
    layerLeaf,
  ),
  radius: uniformObject(["none", "sm", "md", "lg", "full"], dimensionLeaf),
  shadow: uniformObject(["sm", "md", "lg", "focus"], () => safeStringLeaf("a shadow literal")),
  motion: tokenObject({
    duration: uniformObject(["fast", "normal", "slow", "reduced"], timeLeaf),
    easing: tokenObject(
      {
        standard: EASING_LEAF(),
        entrance: EASING_LEAF(),
        exit: EASING_LEAF(),
        spring: EASING_LEAF(),
      },
      ["standard", "entrance", "exit"],
    ),
  }),
});

/**
 * @param {ShapeNode} node
 * @param {string} path
 * @param {boolean} optional
 * @returns {{ path: string, optional: boolean }[]}
 */
function listShapePaths(node, path, optional) {
  if (node.leaf) return [{ path, optional }];
  return Object.entries(node.properties).flatMap(([key, child]) =>
    listShapePaths(child, path ? `${path}.${key}` : key, optional || !node.required.includes(key)),
  );
}

/**
 * Every token a component may read, as theme-independent paths such as
 * `color.text.primary` or `spacing.scale.4`. An optional token exists only in
 * systems that declare it, so a component that needs one must say so.
 *
 * @type {readonly { path: string, optional: boolean }[]}
 */
export const SEMANTIC_TOKENS = Object.freeze(
  Object.entries(TOKEN_SHAPE).flatMap(([group, node]) =>
    group === "themes"
      ? listShapePaths(COLOR_SHAPE, "color", false)
      : listShapePaths(node, group, false),
  ),
);

/**
 * Whether a value is exactly `{"$ref": "dot.path"}`-shaped.
 *
 * @param {unknown} value
 * @returns {value is { $ref: unknown }}
 */
export function isTokenRefObject(value) {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 1 && keys[0] === "$ref";
}

/** @typedef {{ leaves: Map<string, TokenLeaf>, invalid: Set<string>, issues: TokenIssue[] }} WalkState */

/**
 * @param {ShapeNode} node
 * @param {unknown} value
 * @param {string} path
 * @param {WalkState} state
 */
function walkTokenNode(node, value, path, state) {
  /** @param {string} message */
  const report = (message) => {
    state.invalid.add(path);
    state.issues.push({ path, message });
  };
  if (node.leaf) {
    if (isPlainObject(value)) {
      if (
        isTokenRefObject(value) &&
        typeof value.$ref === "string" &&
        value.$ref.trim().length > 0
      ) {
        state.leaves.set(path, { node, ref: value.$ref.trim() });
        return;
      }
      report(`"${path}" must be a literal value or exactly {"$ref": "dot.separated.path"}.`);
      return;
    }
    const error = node.validate(value);
    if (error) report(`"${path}" ${error}`);
    else state.leaves.set(path, { node, literal: value });
    return;
  }
  if (!isPlainObject(value)) {
    report(`Expected "${path}" to be an object.`);
    return;
  }
  for (const key of Object.keys(value)) {
    if (!(key in node.properties)) {
      state.issues.push({
        path: `${path}.${key}`,
        message: `"${path}" has unknown field "${key}".`,
      });
    }
  }
  for (const key of node.required) {
    if (!(key in value)) {
      state.invalid.add(`${path}.${key}`);
      state.issues.push({
        path: `${path}.${key}`,
        message: `"${path}" is missing required field "${key}".`,
      });
    }
  }
  for (const key of Object.keys(value)) {
    const child = node.properties[key];
    if (child) walkTokenNode(child, value[key], `${path}.${key}`, state);
  }
}

/**
 * Check one reference chain: a missing target, a cycle, or a resolved literal
 * that is not valid for the referring slot.
 *
 * @param {string} path
 * @param {TokenLeaf & { ref: string }} entry
 * @param {WalkState} state
 * @returns {string | null}
 */
function findRefProblem(path, entry, state) {
  const chain = [path];
  const seen = new Set(chain);
  let target = entry.ref;
  for (;;) {
    const next = state.leaves.get(target);
    if (!next) {
      // A target that exists but failed its own check is already reported.
      if (state.invalid.has(target)) return null;
      return `"${path}" $ref target "${target}" does not exist in ${TOKENS_SOURCE_FILENAME}.`;
    }
    chain.push(target);
    if (seen.has(target)) {
      return `${TOKENS_SOURCE_FILENAME} token $ref cycle detected: ${chain.join(" -> ")}.`;
    }
    seen.add(target);
    if (next.ref === undefined) {
      if (entry.node.validate(next.literal) === null) return null;
      return (
        `"${path}" has an incompatible $ref to "${target}": expected ` +
        `${entry.node.describe}, resolved to ${next.node.describe}.`
      );
    }
    target = next.ref;
  }
}

/**
 * Both themes must publish the same color names: they share one CSS variable
 * and one native path, so a name present in one theme only would silently fall
 * back to the other theme.
 *
 * @param {WalkState} state
 */
function reportThemeMismatch(state) {
  for (const [from, to] of [
    ["light", "dark"],
    ["dark", "light"],
  ]) {
    const prefix = `themes.${from}.`;
    for (const path of state.leaves.keys()) {
      if (!path.startsWith(prefix)) continue;
      const mirrored = `themes.${to}.${path.slice(prefix.length)}`;
      if (state.leaves.has(mirrored) || state.invalid.has(mirrored)) continue;
      state.issues.push({
        path: mirrored,
        message: `"${path}" is declared but "${mirrored}" is not; both themes must declare the same colors.`,
      });
    }
  }
}

/**
 * Inspect a token source and report every problem at once, in document order.
 *
 * @param {unknown} raw
 * @returns {{ issues: TokenIssue[], leaves: Map<string, TokenLeaf> }}
 */
export function inspectTokenSource(raw) {
  /** @type {WalkState} */
  const state = { leaves: new Map(), invalid: new Set(), issues: [] };
  const { issues, leaves } = state;
  if (!isPlainObject(raw)) {
    issues.push({ path: "", message: `${TOKENS_SOURCE_FILENAME} must be a JSON object.` });
    return { issues, leaves };
  }
  const allowed = ["$schema", "schemaVersion", ...TOKEN_GROUP_KEYS];
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) {
      issues.push({
        path: key,
        message: `${TOKENS_SOURCE_FILENAME} has unknown field "${key}"; allowed fields are ${allowed.join(", ")}.`,
      });
    }
  }
  if (raw.schemaVersion !== TOKENS_SOURCE_SCHEMA_VERSION) {
    issues.push({
      path: "schemaVersion",
      message:
        `${TOKENS_SOURCE_FILENAME} has schemaVersion ${JSON.stringify(raw.schemaVersion)}; ` +
        `expected ${TOKENS_SOURCE_SCHEMA_VERSION}.`,
    });
  }
  for (const key of TOKEN_GROUP_KEYS) {
    if (key in raw) {
      walkTokenNode(TOKEN_SHAPE[key], raw[key], key, state);
    } else {
      issues.push({
        path: key,
        message: `${TOKENS_SOURCE_FILENAME} is missing required group "${key}".`,
      });
    }
  }
  for (const [path, entry] of leaves) {
    if (entry.ref === undefined) continue;
    const message = findRefProblem(path, { ...entry, ref: entry.ref }, state);
    if (message) issues.push({ path, message });
  }
  reportThemeMismatch(state);
  return { issues, leaves };
}

/**
 * Validate a token source and return it unchanged, or throw the first problem.
 *
 * @param {unknown} raw
 * @returns {JsonObject}
 */
export function parseTokenSource(raw) {
  const [issue] = inspectTokenSource(raw).issues;
  if (issue) throw new Error(issue.message);
  return /** @type {JsonObject} */ (raw);
}

/**
 * Assign `value` at a path, creating intermediate objects.
 *
 * @param {JsonObject} target
 * @param {string[]} path
 * @param {unknown} value
 */
function setAtPath(target, path, value) {
  let cursor = target;
  for (const key of path.slice(0, -1)) {
    const existing = cursor[key];
    if (isPlainObject(existing)) {
      cursor = existing;
    } else {
      /** @type {JsonObject} */
      const created = {};
      cursor[key] = created;
      cursor = created;
    }
  }
  cursor[/** @type {string} */ (path[path.length - 1])] = value;
}

/**
 * Validate a token source and return a deep copy in which every `$ref` is
 * replaced by its ultimate literal. Key order follows the source document.
 *
 * @param {unknown} raw
 * @returns {ResolvedTokens}
 */
export function resolveTokenSource(raw) {
  const { issues, leaves } = inspectTokenSource(raw);
  if (issues[0]) throw new Error(issues[0].message);
  /** @type {JsonObject} */
  const resolved = {};
  for (const [path, entry] of leaves) {
    let current = entry;
    while (current.ref !== undefined) {
      current = /** @type {TokenLeaf} */ (leaves.get(current.ref));
    }
    setAtPath(resolved, path.split("."), current.literal);
  }
  return /** @type {ResolvedTokens} */ (/** @type {unknown} */ (resolved));
}

/**
 * Flatten a token subtree into dot-separated leaf names, never values.
 *
 * @param {unknown} value
 * @param {string} [prefix]
 * @returns {string[]}
 */
export function flattenTokenNames(value, prefix = "") {
  if (!isPlainObject(value) || isTokenRefObject(value)) return [prefix];
  return Object.keys(value).flatMap((key) =>
    flattenTokenNames(value[key], prefix ? `${prefix}.${key}` : key),
  );
}

/**
 * Flatten a resolved token tree into `{ path, value }` leaves in source order.
 *
 * @param {unknown} value
 * @param {string[]} [prefix]
 * @returns {{ path: string[], value: string | number }[]}
 */
export function flattenTokenLeaves(value, prefix = []) {
  if (!isPlainObject(value)) {
    return [{ path: prefix, value: /** @type {string | number} */ (value) }];
  }
  return Object.keys(value).flatMap((key) => flattenTokenLeaves(value[key], [...prefix, key]));
}

/**
 * The leaves whose resolved value differs between two token trees, including
 * leaves present on one side only.
 *
 * @param {ResolvedTokens} before
 * @param {ResolvedTokens} after
 * @returns {{ path: string, before?: string | number, after?: string | number }[]}
 */
export function diffTokens(before, after) {
  /** @param {ResolvedTokens} tokens */
  const index = (tokens) =>
    new Map(flattenTokenLeaves(tokens).map((leaf) => [leaf.path.join("."), leaf.value]));
  const left = index(before);
  const right = index(after);
  return [...new Set([...left.keys(), ...right.keys()])]
    .filter((path) => left.get(path) !== right.get(path))
    .map((path) => ({
      path,
      ...(left.has(path) ? { before: left.get(path) } : {}),
      ...(right.has(path) ? { after: right.get(path) } : {}),
    }));
}

/**
 * A short, stable identity of a resolved token tree. Two packages built from
 * the same token decisions carry the same fingerprint regardless of key order.
 * It detects drift; it is not a security hash (64-bit FNV-1a).
 *
 * @param {ResolvedTokens} tokens
 * @returns {string}
 */
export function tokenFingerprint(tokens) {
  const canonical = flattenTokenLeaves(tokens)
    .map((leaf) => `${leaf.path.join(".")}=${JSON.stringify(leaf.value)}`)
    .sort()
    .join("\n");
  let hash = 0xcbf29ce484222325n;
  for (const char of canonical) {
    hash ^= BigInt(/** @type {number} */ (char.codePointAt(0)));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return `fnv1a64-${hash.toString(16).padStart(16, "0")}`;
}
