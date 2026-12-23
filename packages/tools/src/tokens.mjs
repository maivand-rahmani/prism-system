#!/usr/bin/env node
/**
 * Offline token catalog for installed design systems (`prism-ds tokens`).
 *
 * This is the read-only, offline counterpart of the registry `info` path for
 * the semantic token catalog. It resolves the design system already installed
 * in a consumer and reports the token names declared by its public `./manifest`
 * export, mapped to the CSS custom properties and Tailwind theme names the
 * system's generated bridge actually emits. It never:
 *
 *   - installs, mutates, or writes anything;
 *   - executes installed package code, imports package internals, or reads the
 *     generated CSS/TypeScript token artifacts;
 *   - accesses the network;
 *   - reads the design-systems source repository;
 *   - reads `package.json` metadata to invent a token prefix (the prefixes come
 *     only from the validated `manifest.tokens.names`).
 *
 * A manifest must declare `tokens.names.cssVariablePrefix` and
 * `tokens.names.tailwindUtilityPrefix`; a missing or invalid prefix fails
 * closed with an actionable error.
 *
 * Name derivation mirrors `scripts/design-system-tokens.mjs` exactly:
 *
 *   CSS   `--<cssVariablePrefix>-<kebab semantic path>`; for theme colors the
 *         `light`/`dark` segment is omitted, so both themes share one variable.
 *   TW    the generated `@theme` bridge namespace: `--color-*`, `--font-*`,
 *         `--text-*`, `--font-weight-*`, `--leading-*`, `--tracking-*`,
 *         `--spacing-*` (scale/semantic subgroup dropped), `--container-*`,
 *         `--radius-*`, `--shadow-*`, `--ease-*`, and static `--breakpoint-*`.
 *
 * Theme colors are the one namespace where the bridge variable alone does not
 * name the class: `--color-*` generates the whole Tailwind color family, so
 * every role has many valid classes. Each theme color therefore reports one
 * deterministic, semantically representative class selected from its role:
 *
 *   text    -> `text-<prefix>-<path>`
 *   surface -> `bg-<prefix>-<path>`
 *   border  -> `border-<prefix>-<path>`
 *   action  -> `bg-<prefix>-<path>`
 *   status  -> `text-<prefix>-<path>`
 *
 * An unrecognized role falls back to the universal `bg-<prefix>-<path>`. Light
 * and dark share both the `--color-*` variable and its class. These are real
 * generated classes, never fabricated: a path with no `--color-*` variable (a
 * non-`color` theme subtree) still reports `tailwind: null`.
 *
 * Namespaces with no named bridge mapping (`layers`, motion `duration`) report
 * `tailwind: null`; they are never turned into fabricated utility classes.
 * Breakpoints are reported as variants, not utility classes.
 *
 * A native manifest has no CSS and no Tailwind names. Its tokens report `null`
 * for both and carry `native` instead: the expression a component reads from
 * `usePrismTheme()`, such as `colors.text.primary` or `tokens.spacing.scale[2]`.
 */

import { CONTRACT_VERSION, TOKEN_NAMESPACE_PATTERN, TOKEN_GROUP_KEYS } from "./constants.mjs";
import { readInstalledSystem } from "./consumer.mjs";
import {
  detectManifestContract,
  expectedSchemaVersion,
  isUniqueStringArray,
  manifestPlatform,
} from "./manifest.mjs";
import { ERROR_CODES, codedError } from "./outcome.mjs";
import { didYouMean } from "./suggest.mjs";

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function requireNonEmptyString(value, label) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Expected a non-empty string for "${label}".`);
  }
  return value.trim();
}

/** `primaryHover` -> `primary-hover`, `2xl` -> `2xl`, `lineHeight` -> `line-height`. */
function toKebab(segment) {
  return segment.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

function kebabPath(path) {
  return path.map(toKebab).join("-");
}

/** Validate and normalize one required token prefix. Fails closed with a label. */
function normalizePrefix(value, label) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Manifest ${label} must be a non-empty string.`);
  }
  const prefix = value.trim();
  if (!TOKEN_NAMESPACE_PATTERN.test(prefix)) {
    throw new Error(
      `Manifest ${label} ${JSON.stringify(prefix)} is not a safe lower-kebab namespace.`,
    );
  }
  return prefix;
}

/** `["scale", "0.5"]` -> `.scale["0.5"]`, the way JavaScript reads the same path. */
function accessorPath(segments) {
  return segments
    .map((segment) => {
      if (/^[A-Za-z_$][\w$]*$/.test(segment)) return `.${segment}`;
      return /^(?:0|[1-9]\d*)$/.test(segment) ? `[${segment}]` : `[${JSON.stringify(segment)}]`;
    })
    .join("");
}

/** What native code reads after `const { colors, tokens } = usePrismTheme();`. */
function nativeAccessor({ group, segments }) {
  return group === "themes"
    ? `colors${accessorPath(segments.slice(2))}`
    : `tokens.${group}${accessorPath(segments)}`;
}

/** Read the required `tokens.names` prefixes, or throw a clear failure. */
function readTokenPrefixes(manifest) {
  const tokens = isPlainObject(manifest.tokens) ? manifest.tokens : {};
  const names = tokens.names;
  if (!isPlainObject(names)) {
    throw new Error(
      'Manifest is missing "tokens.names"; the token catalog requires ' +
        "tokens.names.cssVariablePrefix and tokens.names.tailwindUtilityPrefix.",
    );
  }
  return {
    css: normalizePrefix(names.cssVariablePrefix, "tokens.names.cssVariablePrefix"),
    tailwind: normalizePrefix(names.tailwindUtilityPrefix, "tokens.names.tailwindUtilityPrefix"),
  };
}

/**
 * Pick one representative Tailwind color class for a theme color path. The
 * generated `--color-*` bridge variable lives in the Tailwind color theme
 * namespace, so the entire color utility family (`text-*`, `bg-*`, `border-*`,
 * `ring-*`, …) is generated and any member is valid. The color role selects the
 * family a consumer reaches for first; an unrecognized role falls back to the
 * universal `bg-*` family. This never invents a class for a path that has no
 * color variable — the caller only reaches here for `color` subtrees.
 */
function colorUtility({ twPrefix, colorPath }) {
  const key = kebabPath(colorPath);
  switch (colorPath[0]) {
    case "text":
      return `text-${twPrefix}-${key}`;
    case "surface":
    case "action":
      return `bg-${twPrefix}-${key}`;
    case "border":
      return `border-${twPrefix}-${key}`;
    case "status":
      return `text-${twPrefix}-${key}`;
    default:
      return `bg-${twPrefix}-${key}`;
  }
}

/**
 * Map one token path to its generated Tailwind bridge entry, mirroring
 * `scripts/design-system-tokens.mjs`. Returns `null` when the group/subgroup has
 * no named bridge mapping (layers, motion duration, unknown subsets). Never
 * fabricates a class.
 */
function computeTailwind({ group, segments, twPrefix }) {
  switch (group) {
    case "themes": {
      // `light.color.text.primary` -> `--color-prism-text-primary`. The bridge
      // only aliases the shared `color` subtree; any other theme subtree has no
      // named mapping.
      if (segments[1] !== "color" || segments.length < 3) return null;
      const colorPath = segments.slice(2);
      return {
        namespace: "color",
        variable: `--color-${twPrefix}-${kebabPath(colorPath)}`,
        utility: colorUtility({ twPrefix, colorPath }),
        variant: null,
      };
    }
    case "typography": {
      const [kind, ...rest] = segments;
      if (rest.length === 0) return null;
      const key = kebabPath(rest);
      switch (kind) {
        case "family":
          return {
            namespace: "font",
            variable: `--font-${twPrefix}-${key}`,
            utility: `font-${twPrefix}-${key}`,
            variant: null,
          };
        case "size":
          return {
            namespace: "text",
            variable: `--text-${twPrefix}-${key}`,
            utility: `text-${twPrefix}-${key}`,
            variant: null,
          };
        case "weight":
          return {
            namespace: "font-weight",
            variable: `--font-weight-${twPrefix}-${key}`,
            utility: `font-${twPrefix}-${key}`,
            variant: null,
          };
        case "lineHeight":
          return {
            namespace: "leading",
            variable: `--leading-${twPrefix}-${key}`,
            utility: `leading-${twPrefix}-${key}`,
            variant: null,
          };
        case "letterSpacing":
          return {
            namespace: "tracking",
            variable: `--tracking-${twPrefix}-${key}`,
            utility: `tracking-${twPrefix}-${key}`,
            variant: null,
          };
        default:
          return null;
      }
    }
    case "spacing": {
      // The bridge drops the `scale`/`semantic` subgroup: `--spacing-prism-4`.
      if (segments.length < 2) return null;
      const key = toKebab(segments[1]);
      return {
        namespace: "spacing",
        variable: `--spacing-${twPrefix}-${key}`,
        utility: `p-${twPrefix}-${key}`,
        variant: null,
      };
    }
    case "containers": {
      const key = kebabPath(segments);
      return {
        namespace: "container",
        variable: `--container-${twPrefix}-${key}`,
        utility: `max-w-${twPrefix}-${key}`,
        variant: null,
      };
    }
    case "radius": {
      const key = kebabPath(segments);
      return {
        namespace: "radius",
        variable: `--radius-${twPrefix}-${key}`,
        utility: `rounded-${twPrefix}-${key}`,
        variant: null,
      };
    }
    case "shadow": {
      const key = kebabPath(segments);
      return {
        namespace: "shadow",
        variable: `--shadow-${twPrefix}-${key}`,
        utility: `shadow-${twPrefix}-${key}`,
        variant: null,
      };
    }
    case "motion": {
      // Only `easing` has a named bridge mapping; `duration` intentionally not.
      const [kind, ...rest] = segments;
      if (kind === "easing" && rest.length > 0) {
        const key = kebabPath(rest);
        return {
          namespace: "ease",
          variable: `--ease-${twPrefix}-${key}`,
          utility: `ease-${twPrefix}-${key}`,
          variant: null,
        };
      }
      return null;
    }
    case "breakpoints": {
      // Static build-time breakpoints: variants, not fabricated utility classes.
      const key = kebabPath(segments);
      return {
        namespace: "breakpoint",
        variable: `--breakpoint-${twPrefix}-${key}`,
        utility: null,
        variant: `${twPrefix}-${key}`,
      };
    }
    case "layers":
    default:
      return null;
  }
}

/**
 * Build one token entry: the semantic name, its CSS custom property, and its
 * generated Tailwind mapping (or `null` when there is no named mapping).
 * `prefixes` is `null` for a native package.
 */
function buildTokenEntry({ group, path, prefixes }) {
  const raw = requireNonEmptyString(path, `tokens.groups.${group} entry`);
  const segments = raw.split(".");
  if (segments.some((segment) => segment.length === 0)) {
    throw new Error(`Token path ${JSON.stringify(raw)} contains an empty segment.`);
  }

  let theme = null;
  let cssSegments;
  if (group === "themes") {
    // Manifest paths are group-relative: `light.color.text.primary`. The
    // generated CSS omits both the `themes` group and the theme segment, so
    // light and dark share one `--<prefix>-color-…` variable.
    if (segments.length < 2 || (segments[0] !== "light" && segments[0] !== "dark")) {
      throw new Error(
        `Unsupported theme token path ${JSON.stringify(raw)}; expected ` + '"<light|dark>.<...>".',
      );
    }
    theme = segments[0];
    cssSegments = segments.slice(1);
  } else {
    cssSegments = [group, ...segments];
  }

  return {
    name: cssSegments.join("."),
    path: raw,
    group,
    theme,
    ...(prefixes === null
      ? { cssVariable: null, tailwind: null, native: nativeAccessor({ group, segments }) }
      : {
          cssVariable: `--${prefixes.css}-${kebabPath(cssSegments)}`,
          tailwind: computeTailwind({ group, segments, twPrefix: prefixes.tailwind }),
        }),
  };
}

/** Select a requested group, or throw a clear unknown-group error. */
function selectRequestedGroup({ requested, groups }) {
  const group = requireNonEmptyString(requested, "token group").toLowerCase();
  if (!TOKEN_GROUP_KEYS.includes(group)) {
    throw codedError(
      ERROR_CODES.unknownName,
      `Unknown token group ${JSON.stringify(group)}; known groups are: ` +
        `${TOKEN_GROUP_KEYS.join(", ")}.${didYouMean(group, TOKEN_GROUP_KEYS)}`,
    );
  }
  const found = groups.find((entry) => entry.group === group);
  return found ?? { group, tokens: [] };
}

/**
 * Build the deterministic token catalog for an already-resolved manifest.
 *
 * Pure and offline: it reads only the manifest object it is given. Kept separate
 * from {@link listDesignSystemTokens} so the mapping rules can be exercised
 * against manifest data without any consumer or filesystem access.
 *
 * A web manifest requires `tokens.names.cssVariablePrefix` and
 * `tokens.names.tailwindUtilityPrefix` and fails closed when either is missing
 * or invalid. A native manifest has neither and reports `prefixes: null`.
 *
 * @param {{ manifest: object, group?: string }} [options]
 * @returns {{
 *   contractVersion: 4,
 *   supported: boolean,
 *   reason: string | null,
 *   id: string,
 *   name: string,
 *   prefixes: { css: string, tailwind: string } | null,
 *   groupNames: string[],
 *   groups: object[],
 *   counts: { groups: number, tokens: number },
 *   requested: object | null,
 * }}
 */
export function buildTokenCatalog({ manifest, group } = {}) {
  if (!isPlainObject(manifest)) {
    throw new Error("A design-system manifest object is required.");
  }
  if (detectManifestContract(manifest) === null) {
    throw new Error(
      `Unsupported design-system manifest; expected schemaVersion ${expectedSchemaVersion(manifest)} ` +
        `and contractVersion ${CONTRACT_VERSION}.`,
    );
  }

  const platform = manifestPlatform(manifest);
  const prefixes = platform === "native" ? null : readTokenPrefixes(manifest);
  const tokenGroups = isPlainObject(manifest.tokens.groups) ? manifest.tokens.groups : null;
  if (tokenGroups === null) {
    throw new Error('Manifest is missing "tokens.groups".');
  }
  for (const key of Object.keys(tokenGroups)) {
    if (!TOKEN_GROUP_KEYS.includes(key)) {
      throw new Error(
        `Unsupported token group ${JSON.stringify(key)}; known groups are: ` +
          `${TOKEN_GROUP_KEYS.join(", ")}.`,
      );
    }
  }

  const groups = TOKEN_GROUP_KEYS.filter((key) => hasOwn(tokenGroups, key)).map((key) => {
    const paths = tokenGroups[key];
    if (!Array.isArray(paths) || !isUniqueStringArray(paths)) {
      throw new Error(`tokens.groups.${key} must be an array of unique non-empty strings.`);
    }
    return {
      group: key,
      tokens: paths.map((path) => buildTokenEntry({ group: key, path, prefixes })),
    };
  });

  const requested =
    group === undefined || group === null
      ? null
      : selectRequestedGroup({ requested: group, groups });

  return {
    contractVersion: CONTRACT_VERSION,
    platform,
    supported: true,
    reason: null,
    id: manifest.id,
    name: manifest.name,
    prefixes,
    groupNames: groups.map((entry) => entry.group),
    groups,
    counts: {
      groups: groups.length,
      tokens: groups.reduce((total, entry) => total + entry.tokens.length, 0),
    },
    requested,
  };
}

/**
 * Offline token catalog for the design system installed in a consumer.
 *
 * Resolves the consumer root, discovers the design system, resolves the
 * installed package through Node package resolution, and verifies it through the
 * public `./manifest` export with exact version/identity invariants. The token
 * prefixes are read only from `manifest.tokens.names`; no package.json metadata,
 * CSS artifact, code execution, write, or network access is used.
 *
 * @param {{ cwd?: string, group?: string, platform?: "web" | "native" }} [options] `cwd` is the required
 *   consumer root (it never falls back to a repository root); `group` optionally
 *   selects one of the nine token groups.
 * @returns {{
 *   ok: true,
 *   supported: boolean,
 *   contractVersion: 4,
 *   package: string,
 *   version: string,
 *   id: string,
 *   name: string,
 *   reason: string | null,
 *   prefixes: object | null,
 *   groupNames: string[],
 *   groups: object[],
 *   counts: object,
 *   requested: object | null,
 * }}
 */
export function listDesignSystemTokens({ cwd, group, platform } = {}) {
  const { packageName, version, manifest } = readInstalledSystem({ cwd, platform });
  const catalog = buildTokenCatalog({ manifest, group });
  return {
    ok: true,
    supported: catalog.supported,
    contractVersion: catalog.contractVersion,
    platform: catalog.platform,
    package: packageName,
    version,
    id: catalog.id,
    name: catalog.name,
    reason: catalog.reason,
    prefixes: catalog.prefixes,
    groupNames: catalog.groupNames,
    groups: catalog.groups,
    counts: catalog.counts,
    requested: catalog.requested,
  };
}
