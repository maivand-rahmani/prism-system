/**
 * Put a draft's tokens into the package CSS that is already loaded.
 *
 * The generated `tokens.css` comes first in a package stylesheet, and later
 * rules of the same package may replace a token with a value of their own.
 * Adding a stylesheet on top would win over those rules and show a result the
 * real package never produces. So the draft is rendered by the shared renderer
 * and written into the exact rules the generated file occupies.
 */
import { renderTokensCss, type ResolvedTokens } from "@prism-system/contract/tokens";

export type RootRules = { light: CSSStyleRule; dark: CSSStyleRule; aliases: CSSStyleRule };

export function* styleRules(rules: CSSRuleList): Generator<CSSStyleRule> {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule) yield rule;
    else if ("cssRules" in rule) yield* styleRules(rule.cssRules as CSSRuleList);
  }
}

export function documentRules(): CSSStyleRule[] {
  return [...document.styleSheets].flatMap((sheet) => {
    try {
      return [...styleRules(sheet.cssRules)];
    } catch {
      return []; // A cross-origin sheet, for example one a browser extension adds.
    }
  });
}

/** The three blocks `renderTokensCss` writes, as the loaded page holds them. */
export function findRootRules(rules: CSSStyleRule[], uiClass: string): RootRules | null {
  const color = `--${uiClass.replace(/-ui$/, "")}-color-text-primary`;
  const declares = (rule: CSSStyleRule, name: string) => rule.style.getPropertyValue(name) !== "";
  const light = rules.find((rule) => rule.selectorText === ":root" && declares(rule, color));
  const dark = rules.find(
    (rule) => rule.selectorText.includes('[data-prism-theme="dark"]') && declares(rule, color),
  );
  const aliases = rules.find(
    (rule) =>
      rule.selectorText.includes(`.${uiClass}`) && declares(rule, "--prism-color-text-primary"),
  );
  return light && dark && aliases ? { light, dark, aliases } : null;
}

function render(uiClass: string, tokens: ResolvedTokens): CSSStyleDeclaration[] {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(renderTokensCss({ uiClass, resolvedTokens: tokens }));
  return [...styleRules(sheet.cssRules)].map((rule) => rule.style);
}

/** Returns a function that shows a token tree; it touches only what changed. */
export function createTokenWriter(uiClass: string, target: RootRules, shipped: ResolvedTokens) {
  const blocks = [target.light, target.dark, target.aliases].map((rule) => rule.style);
  let current = render(uiClass, shipped);
  return (tokens: ResolvedTokens) => {
    const next = render(uiClass, tokens);
    blocks.forEach((block, index) => {
      const [before, after] = [current[index], next[index]];
      if (!before || !after) return;
      for (const name of before) {
        if (after.getPropertyValue(name) === "") block.removeProperty(name);
      }
      for (const name of after) {
        const value = after.getPropertyValue(name);
        if (before.getPropertyValue(name) !== value) block.setProperty(name, value);
      }
    });
    current = next;
  };
}
