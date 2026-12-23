/**
 * What a recipe stylesheet may say.
 *
 * A recipe places components; how they look belongs to the design system. So a
 * recipe sets layout properties, reads sizes from `--prism-*` tokens, and may
 * give a structural bar a surface and a border from color tokens. Anything else
 * would survive a system switch and look foreign in the next one.
 */
const LAYOUT =
  /^(?:display|position|inset|top|bottom|z-index|order|gap|row-gap|column-gap|float|clear|overflow|overflow-wrap|overscroll-behavior|white-space|text-overflow|text-align|text-wrap|font-variant-numeric|list-style|box-sizing|visibility|isolation|clip-path|content|container|container-type|container-name|aspect-ratio|object-fit|flex|grid|place|align|justify|margin|padding|width|height|min|max|inline-size|block-size|scroll)(?:-|$)/;
const SURFACE = /^(?:background|background-color|border(?:-block|-inline)?(?:-start|-end)?)$/;
const LENGTH = /(?<![\w.-])(\d*\.?\d+)(px|em|rem)\b/g;
const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\(/i;

/** Every declaration that decides appearance, one sentence each. */
export function inspectRecipeCss(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const problems = [];
  for (const [, property, rawValue] of source.matchAll(/[{;]\s*([\w-]+)\s*:\s*([^;{}]+)/g)) {
    const value = rawValue.trim();
    if (property.startsWith("--")) {
      problems.push(`${property}: recipes do not declare variables.`);
    } else if (SURFACE.test(property)) {
      if (!/^(?:none|0|transparent)$/.test(value) && !value.includes("var(--prism-color-")) {
        problems.push(`${property}: ${value} must use a --prism-color-* token.`);
      }
    } else if (!LAYOUT.test(property)) {
      problems.push(`${property} is appearance and belongs to the design system.`);
    }
    if (COLOR.test(value)) problems.push(`${property}: ${value} is a literal color.`);
    for (const [, name] of value.matchAll(/var\((--[\w-]+)/g)) {
      if (!name.startsWith("--prism-")) problems.push(`${name} ties the recipe to one system.`);
    }
    if (/^(?:gap|row-gap|column-gap|padding|margin)/.test(property)) {
      const literal = [...value.matchAll(LENGTH)].filter(([, size]) => Number(size) !== 0);
      if (literal.length > 0) problems.push(`${property}: ${value} must use a spacing token.`);
    }
  }
  return problems;
}
