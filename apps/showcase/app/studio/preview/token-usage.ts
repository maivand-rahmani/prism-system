/**
 * Which components a token reaches, read from the CSS the browser loaded.
 *
 * Nothing here is a list someone maintains: the answer follows `var()` through
 * the package's own custom properties down to the rules that paint, so it is
 * right for a new component, an extension, and a project component alike.
 */
import { tokenCssVariable, type ResolvedTokens } from "@prism-system/contract/tokens";
import type { ThemeMode } from "../../showcase-ui/system-theme";
import type { TokenUsage, TokenUse } from "../channel";
import type { RootRules } from "./live-tokens";

export const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const variablesIn = (value: string) =>
  [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1] as string);

/** `:where(.x-ui).x-button-primary:hover::before` -> `.x-button-primary`. */
function paintedElements(selectorText: string, uiClass: string): string[] {
  const flat = selectorText.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, (group) =>
    group.replaceAll(",", " "),
  );
  return flat.split(",").flatMap((selector) => {
    const last =
      selector
        .trim()
        .split(/[\s>+~]+/)
        .at(-1) ?? "";
    const classes = [...last.replace(/:(?:not|has)\([^)]*\)/g, "").matchAll(/\.([\w-]+)/g)]
      .map((match) => match[1] as string)
      .filter((name) => name !== uiClass);
    return classes.length > 0 ? [`.${classes.join(".")}`] : [];
  });
}

type Reach = { components: Set<string>; selectors: Set<string> };

export function readTokenUsage(input: {
  rules: CSSStyleRule[];
  root: RootRules;
  uiClass: string;
  paths: string[];
  components: string[];
  projectComponents: string[];
}): TokenUsage {
  const { rules, root, uiClass, paths } = input;
  const prefix = uiClass.replace(/-ui$/, "");
  const owners = [
    ...input.components.map((name) => ({ name, stem: `${prefix}-${kebab(name)}` })),
    ...input.projectComponents.map((name) => ({ name, stem: kebab(name) })),
  ].sort((left, right) => right.stem.length - left.stem.length);
  const ownerOf = (selector: string) => {
    for (const className of selector.split(".").filter(Boolean)) {
      const owner = owners.find(
        ({ stem }) => className === stem || className.startsWith(`${stem}-`),
      );
      if (owner) return owner.name;
    }
    return null;
  };

  /** variable -> custom properties computed from it */
  const feeds = new Map<string, Set<string>>();
  const paints = new Map<string, Reach>();
  const pins = new Map<string, Set<ThemeMode>>();
  const generated = new Set<CSSStyleRule>([root.light, root.dark]);

  for (const rule of rules) {
    if (!rule.cssText.includes("var(") && !rule.cssText.includes("--")) continue;
    const elements = paintedElements(rule.selectorText, uiClass);
    const owner = elements.map(ownerOf).find((name) => name !== null) ?? null;
    const isRoot = /^(?::root|html)(?:\[data-prism-theme="(\w+)"\])?$/.exec(rule.selectorText);
    // `cssText` keeps shorthands that contain `var()`; the style map drops them.
    const body = rule.cssText.slice(rule.cssText.indexOf("{") + 1, rule.cssText.lastIndexOf("}"));
    for (const declaration of body.split(";")) {
      const at = declaration.indexOf(":");
      if (at === -1) continue;
      const property = declaration.slice(0, at).trim();
      const used = variablesIn(declaration.slice(at + 1));
      if (property.startsWith("--")) {
        for (const name of used) {
          if (!feeds.has(name)) feeds.set(name, new Set());
          feeds.get(name)?.add(property);
        }
        if (isRoot && !generated.has(rule) && rule.parentRule === null) {
          if (!pins.has(property)) pins.set(property, new Set());
          const themed = property.includes("-color-");
          for (const theme of ["light", "dark"] as const) {
            if (isRoot[1] === theme || (!isRoot[1] && (theme === "light" || !themed))) {
              pins.get(property)?.add(theme);
            }
          }
        }
        continue;
      }
      for (const name of used) {
        if (!paints.has(name)) paints.set(name, { components: new Set(), selectors: new Set() });
        const reach = paints.get(name);
        if (owner) reach?.components.add(owner);
        for (const selector of elements) if (ownerOf(selector)) reach?.selectors.add(selector);
      }
    }
  }

  const follow = (variable: string): TokenUse => {
    const seen = new Set([variable]);
    const components = new Set<string>();
    const selectors = new Set<string>();
    for (const name of seen) {
      paints.get(name)?.components.forEach((component) => components.add(component));
      paints.get(name)?.selectors.forEach((selector) => selectors.add(selector));
      feeds.get(name)?.forEach((property) => seen.add(property));
    }
    return {
      components: [...components].sort(),
      selectors: [...selectors],
      pinned: [...(pins.get(variable) ?? [])],
    };
  };
  return Object.fromEntries(paths.map((path) => [path, follow(tokenCssVariable(uiClass, path))]));
}

/**
 * Families this page cannot draw, found by measuring: `document.fonts.check`
 * answers "yes" for a family nobody has ever heard of.
 */
export function missingFonts(tokens: ResolvedTokens): string[] {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return [];
  const width = (family: string) => {
    context.font = `40px ${family}`;
    return context.measureText("mmmiiiWWW 0123 agQ").width;
  };
  const known =
    /^(?:-apple-system|system-ui|ui-.+|serif|sans-serif|monospace|cursive|SFMono-Regular)$/i;
  return Object.values(tokens.typography.family).flatMap((stack) => {
    const first =
      String(stack)
        .split(",")[0]
        ?.trim()
        .replace(/^["']|["']$/g, "") ?? "";
    if (!first || known.test(first)) return [];
    const quoted = JSON.stringify(first);
    const drawn = ["monospace", "serif"].some(
      (fallback) => width(`${quoted}, ${fallback}`) !== width(fallback),
    );
    return drawn ? [] : [first];
  });
}
