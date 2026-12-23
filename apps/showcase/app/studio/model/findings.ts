/**
 * Everything Studio warns about, in one list.
 *
 * Validity, contrast, and native conversion are the shared engine's answers.
 * Only the order checks live here: they compare steps the engine treats as
 * independent, so they are advice and never block an export.
 */
import {
  CONTRAST_PAIRS,
  checkTokenContrast,
  convertTokensToNative,
  diffTokens,
  inspectTokenSource,
  parseColor,
  resolveTokenSource,
  type ResolvedTokens,
} from "@prism-system/contract/tokens";
import { formatColor, nearestLegible } from "./color";
import { literalAt, type TokenChange, type TokenDocument } from "./document";
import { toPixels, splitUnit } from "./scale";

export type Severity = "error" | "warning" | "note";
export type Finding = {
  id: string;
  severity: Severity;
  topic: "Invalid value" | "Contrast" | "Order" | "React Native" | "Public names";
  /** The token to open. */
  path: string;
  message: string;
  /** True when the version the draft started from has the same problem. */
  existing: boolean;
  fix?: { label: string; changes: TokenChange[] };
};

export type Analysis = {
  /** The last word on whether this document can be exported and generated. */
  valid: boolean;
  resolved: ResolvedTokens | null;
  findings: Finding[];
};

/** `themes.light.color.text.muted` -> `text.muted`, `spacing.scale.4` unchanged. */
export const shortName = (path: string) => path.replace(/^themes\.(?:light|dark)\.color\./, "");

export const themeOf = (path: string): "light" | "dark" | null =>
  path.startsWith("themes.light.") ? "light" : path.startsWith("themes.dark.") ? "dark" : null;

function suggestContrastFix(
  tokens: ResolvedTokens,
  theme: "light" | "dark",
  foreground: string,
  background: string,
): Finding["fix"] {
  const read = (name: string) => {
    const [group = "", key = ""] = name.split(".");
    const groups = tokens.themes[theme].color as unknown as Record<string, Record<string, string>>;
    return parseColor(groups[group]?.[key] ?? "");
  };
  const propose = (name: string, role: "foreground" | "background") => {
    const color = read(name);
    if (!color) return null;
    const expectations = CONTRAST_PAIRS.flatMap(([front, back, required]) => {
      const other = front === name ? back : back === name ? front : null;
      const against = other ? read(other) : null;
      if (!against) return [];
      return [
        { against, required, role: front === name ? ("foreground" as const) : "background" },
      ] as { against: typeof against; required: number; role: "foreground" | "background" }[];
    });
    const legible = nearestLegible(color, expectations);
    if (!legible || !expectations.some((item) => item.role === role)) return null;
    const value = formatColor(legible);
    return {
      label: `Use ${value} for ${name}`,
      changes: [{ path: `themes.${theme}.color.${name}`, value }],
    };
  };
  return propose(foreground, "foreground") ?? propose(background, "background") ?? undefined;
}

function contrastFindings(tokens: ResolvedTokens): Finding[] {
  return checkTokenContrast(tokens)
    .filter((result) => !result.passes)
    .map(({ theme, foreground, background, ratio, required }) => ({
      id: `contrast:${theme}:${foreground}:${background}`,
      severity: "warning" as const,
      topic: "Contrast" as const,
      path: `themes.${theme}.color.${foreground}`,
      message:
        ratio === null
          ? `${foreground} on ${background} (${theme}) cannot be measured: use hex, rgb(), hsl(), hwb(), oklab(), or oklch().`
          : `${foreground} on ${background} (${theme}) is ${ratio.toFixed(2)}:1. WCAG AA asks for ${required}:1.`,
      existing: false,
      ...(ratio === null ? {} : { fix: suggestContrastFix(tokens, theme, foreground, background) }),
    }));
}

const ascending = (prefix: string, steps: string[]) => steps.map((step) => `${prefix}.${step}`);
const ORDERED: { paths: string[]; strict: boolean }[] = [
  {
    paths: ascending("typography.size", ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"]),
    strict: true,
  },
  {
    paths: ascending("typography.weight", ["light", "normal", "medium", "semibold", "bold"]),
    strict: false,
  },
  { paths: ascending("typography.lineHeight", ["tight", "normal", "relaxed"]), strict: false },
  { paths: ascending("typography.letterSpacing", ["tight", "normal", "wide"]), strict: false },
  {
    paths: ascending("spacing.scale", ["0", "1", "2", "3", "4", "6", "8", "12", "16", "24"]),
    strict: true,
  },
  { paths: ascending("containers", ["narrow", "content", "wide"]), strict: true },
  { paths: ascending("breakpoints", ["sm", "md", "lg", "xl"]), strict: true },
  { paths: ascending("radius", ["none", "sm", "md", "lg", "full"]), strict: false },
  { paths: ascending("motion.duration", ["fast", "normal", "slow"]), strict: false },
  { paths: ["motion.duration.reduced", "motion.duration.fast"], strict: false },
  { paths: ["layers.base", "layers.sticky", "layers.overlay", "layers.modal"], strict: true },
  { paths: ["layers.modal", "layers.toast"], strict: false },
  { paths: ["layers.modal", "layers.tooltip"], strict: false },
];

/** A number comparable within one ordered list, or `null` when units do not mix. */
function magnitude(literal: unknown): number | null {
  if (typeof literal === "number") return literal;
  const pixels = toPixels(literal);
  if (pixels !== null) return pixels;
  const parts = splitUnit(literal);
  if (!parts) return null;
  if (parts.unit === "ms") return parts.amount;
  if (parts.unit === "s") return parts.amount * 1000;
  return parts.unit === "em" || parts.unit === "" ? parts.amount : null;
}

function orderFindings(document: TokenDocument): Finding[] {
  return ORDERED.flatMap(({ paths, strict }) =>
    paths.slice(1).flatMap((path, index) => {
      const lower = paths[index] as string;
      const [low, high] = [
        magnitude(literalAt(document, lower)),
        magnitude(literalAt(document, path)),
      ];
      if (low === null || high === null || (strict ? low < high : low <= high)) return [];
      const relation = low === high ? "is the same as" : "is less than";
      return [
        {
          id: `order:${path}`,
          severity: "warning" as const,
          topic: "Order" as const,
          path,
          message: `${path} (${literalAt(document, path)}) ${relation} ${lower} (${literalAt(document, lower)}), so the steps no longer grow.`,
          existing: false,
        },
      ];
    }),
  );
}

function nativeFindings(tokens: ResolvedTokens, shipsNative: boolean): Finding[] {
  return convertTokensToNative(tokens).issues.map((issue) => ({
    id: `native:${issue.path}`,
    severity: shipsNative ? ("error" as const) : ("note" as const),
    topic: "React Native" as const,
    path: issue.path,
    message: shipsNative
      ? `${issue.message} This system ships a React Native package, so generation will stop here.`
      : issue.message,
    existing: false,
  }));
}

function nameFindings(base: ResolvedTokens, tokens: ResolvedTokens): Finding[] {
  return diffTokens(base, tokens).flatMap(({ path, before, after }) =>
    after === undefined && before !== undefined
      ? [
          {
            id: `removed:${path}`,
            severity: "warning" as const,
            topic: "Public names" as const,
            path,
            message: `${path} is no longer published. A product that reads it breaks, so this needs a major version.`,
            existing: false,
          },
        ]
      : [],
  );
}

const SEVERITY_ORDER: Record<Severity, number> = { error: 0, warning: 1, note: 2 };

function inspect(document: TokenDocument, shipsNative: boolean): Analysis {
  const { issues } = inspectTokenSource(document);
  if (issues.length > 0) {
    return {
      valid: false,
      resolved: null,
      findings: [
        ...issues.map((issue) => ({
          id: `invalid:${issue.path}:${issue.message}`,
          severity: "error" as const,
          topic: "Invalid value" as const,
          path: issue.path,
          message: issue.message,
          existing: false,
        })),
        ...orderFindings(document),
      ],
    };
  }
  const resolved = resolveTokenSource(document);
  return {
    valid: true,
    resolved,
    findings: [
      ...contrastFindings(resolved),
      ...orderFindings(document),
      ...nativeFindings(resolved, shipsNative),
    ],
  };
}

/** Judge a draft, marking what the version it started from already has. */
export function analyze(
  document: TokenDocument,
  base: TokenDocument,
  { shipsNative }: { shipsNative: boolean },
): Analysis {
  const now = inspect(document, shipsNative);
  const then = inspect(base, shipsNative);
  const known = new Set(then.findings.map((finding) => finding.id));
  const removed = now.resolved && then.resolved ? nameFindings(then.resolved, now.resolved) : [];
  return {
    ...now,
    findings: [...removed, ...now.findings]
      .map((finding) => ({ ...finding, existing: known.has(finding.id) }))
      .sort((left, right) => SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity]),
  };
}
