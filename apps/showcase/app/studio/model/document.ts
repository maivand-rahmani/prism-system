/**
 * Reading and changing one `tokens.source.json` document.
 *
 * The document is always the canonical format, never a Studio format: an edit
 * replaces one value in place, so an exported draft differs from the published
 * file only where someone changed it. Validation stays in the shared engine.
 */
import {
  TOKENS_SOURCE_SCHEMA_URL,
  TOKENS_SOURCE_SCHEMA_VERSION,
  TOKEN_SHAPE,
  inspectTokenSource,
  isTokenRefObject,
} from "@prism-system/contract/tokens";

export type TokenDocument = Record<string, unknown>;
export type TokenLiteral = string | number;
export type TokenValue = TokenLiteral | { $ref: string };
export type TokenChange = { path: string; value: TokenValue | undefined };

export type TokenKind =
  | "color"
  | "family"
  | "weight"
  | "lineHeight"
  | "letterSpacing"
  | "length"
  | "layer"
  | "shadow"
  | "duration"
  | "easing";

export type TokenSpec = {
  path: string;
  kind: TokenKind;
  optional: boolean;
  /** `null` when the literal is valid for this token, otherwise the engine's reason. */
  validate: (value: unknown) => string | null;
};

type Shape =
  | { leaf: true; validate: (value: unknown) => string | null }
  | { leaf: false; properties: Record<string, Shape>; required: string[] };

function kindOf(path: string): TokenKind {
  if (path.startsWith("themes.")) return "color";
  if (path.startsWith("typography.family.")) return "family";
  if (path.startsWith("typography.weight.")) return "weight";
  if (path.startsWith("typography.lineHeight.")) return "lineHeight";
  if (path.startsWith("typography.letterSpacing.")) return "letterSpacing";
  if (path.startsWith("layers.")) return "layer";
  if (path.startsWith("shadow.")) return "shadow";
  if (path.startsWith("motion.duration.")) return "duration";
  if (path.startsWith("motion.easing.")) return "easing";
  return "length";
}

function listSpecs(node: Shape, path: string, optional: boolean): TokenSpec[] {
  if (node.leaf) return [{ path, kind: kindOf(path), optional, validate: node.validate }];
  return Object.entries(node.properties).flatMap(([key, child]) =>
    listSpecs(child, `${path}.${key}`, optional || !node.required.includes(key)),
  );
}

/** Every token the canonical shape allows, in canonical order. */
export const TOKEN_SPECS: ReadonlyMap<string, TokenSpec> = new Map(
  Object.entries(TOKEN_SHAPE as unknown as Record<string, Shape>)
    .flatMap(([group, node]) => listSpecs(node, group, false))
    .map((spec) => [spec.path, spec]),
);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isLink = (value: unknown): value is { $ref: string } =>
  isTokenRefObject(value) && typeof value.$ref === "string";

export function valueAt(document: TokenDocument, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>((node, key) => (isObject(node) ? node[key] : undefined), document);
}

function withValue(
  node: Record<string, unknown>,
  [key = "", ...rest]: string[],
  value: TokenValue | undefined,
): Record<string, unknown> {
  if (rest.length === 0) {
    if (value !== undefined) return { ...node, [key]: value };
    return Object.fromEntries(Object.entries(node).filter(([name]) => name !== key));
  }
  const child = node[key];
  const next = withValue(isObject(child) ? child : {}, rest, value);
  // Removing the last optional token of a group removes the empty group with it.
  if (value === undefined && Object.keys(next).length === 0) {
    return Object.fromEntries(Object.entries(node).filter(([name]) => name !== key));
  }
  return { ...node, [key]: next };
}

/** Apply changes without touching any other value or the key order. */
export function applyChanges(document: TokenDocument, changes: TokenChange[]): TokenDocument {
  return changes.reduce(
    (next, { path, value }) => withValue(next, path.split("."), value),
    document,
  );
}

/** The literal behind a value, following links; `undefined` when a link is broken. */
export function literalAt(document: TokenDocument, path: string): TokenLiteral | undefined {
  const seen = new Set<string>();
  for (let target = path; !seen.has(target);) {
    seen.add(target);
    const value = valueAt(document, target);
    if (typeof value === "string" || typeof value === "number") return value;
    if (!isLink(value)) return undefined;
    target = value.$ref.trim();
  }
  return undefined;
}

/** Tokens that follow `path` through links, directly or through another token. */
export function followersOf(document: TokenDocument, path: string): string[] {
  const links = [...TOKEN_SPECS.keys()].flatMap((from) => {
    const value = valueAt(document, from);
    return isLink(value) ? [{ from, to: value.$ref.trim() }] : [];
  });
  const found = new Set<string>();
  const queue = [path];
  for (let target = queue.shift(); target !== undefined; target = queue.shift()) {
    for (const link of links) {
      if (link.to !== target || found.has(link.from) || link.from === path) continue;
      found.add(link.from);
      queue.push(link.from);
    }
  }
  return [...found];
}

/** Tokens that `path` may link to: same kind, present, valid here, and no cycle. */
export function linkTargets(document: TokenDocument, path: string): string[] {
  const spec = TOKEN_SPECS.get(path);
  if (!spec) return [];
  const excluded = new Set([path, ...followersOf(document, path)]);
  return [...TOKEN_SPECS.values()]
    .filter((target) => target.kind === spec.kind && !excluded.has(target.path))
    .filter((target) => {
      const literal = literalAt(document, target.path);
      return literal !== undefined && spec.validate(literal) === null;
    })
    .map((target) => target.path);
}

/** A link stays on one line, as the repository writes it. */
const LINK_BLOCK = /\{\n\s*"\$ref": ("(?:[^"\\]|\\.)*")\n\s*\}/g;

/** Byte-for-byte what the repository stores for the same document. */
export function serializeDocument(document: TokenDocument): string {
  const { $schema, schemaVersion, ...groups } = document;
  const ordered = {
    $schema: $schema ?? TOKENS_SOURCE_SCHEMA_URL,
    schemaVersion: schemaVersion ?? TOKENS_SOURCE_SCHEMA_VERSION,
    ...groups,
  };
  return `${JSON.stringify(ordered, null, 2).replace(LINK_BLOCK, '{ "$ref": $1 }')}\n`;
}

export type ImportResult =
  { ok: true; document: TokenDocument; problems: number } | { ok: false; reasons: string[] };

/**
 * Read an imported file. A wrong value can be repaired in the editor, so it is
 * let in and reported there; a wrong structure cannot, so it is refused whole.
 */
export function importDocument(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    return { ok: false, reasons: [`This is not valid JSON: ${(error as Error).message}`] };
  }
  const { issues } = inspectTokenSource(raw);
  const structural = issues.filter((issue) => {
    if (!TOKEN_SPECS.has(issue.path)) return true;
    const value = valueAt(raw as TokenDocument, issue.path);
    return value === undefined || (isObject(value) && !isLink(value)) || Array.isArray(value);
  });
  if (structural.length > 0) {
    return { ok: false, reasons: structural.map((issue) => issue.message) };
  }
  return { ok: true, document: raw as TokenDocument, problems: issues.length };
}
