/**
 * CSS leakage check for a shipped design-system stylesheet.
 *
 * A system may style only what it owns: selectors that contain its own class
 * prefix, or document-level roots that do nothing but declare its own custom
 * properties. Everything else would restyle the consuming product.
 */

/** `maivand-a-ui` → `maivand-a-`: the class and custom-property prefix. */
export function classPrefix(uiClass) {
  if (typeof uiClass !== "string" || !/^[a-z][a-z0-9-]*-ui$/.test(uiClass)) {
    throw new Error(`Unsupported uiClass: ${JSON.stringify(uiClass)}`);
  }
  return uiClass.slice(0, -"ui".length);
}

/** Split at top-level occurrences of a separator, honoring brackets and strings. */
export function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === "\\") {
      index += 1;
    } else if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === "(" || char === "[" || char === "{") {
      depth += 1;
    } else if (char === ")" || char === "]" || char === "}") {
      depth -= 1;
    } else if (char === separator && depth === 0) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter((part) => part !== "");
}

function stripComments(css) {
  return css.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[\s\S]*?\*\//g, (_all, string) =>
    string === undefined ? " " : string,
  );
}

/**
 * Parse a stylesheet into a flat list of `{ prelude, body, context }` blocks.
 * Conditional group rules (`@media`, `@supports`, `@layer`, `@container`) are
 * descended into; every other at-rule is returned as one block.
 */
export function parseBlocks(css, context = []) {
  const source = context.length === 0 ? stripComments(css) : css;
  const blocks = [];
  let index = 0;
  let start = 0;
  let quote = null;
  while (index < source.length) {
    const char = source[index];
    if (char === "\\") {
      index += 2;
      continue;
    }
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ";") {
      const statement = source.slice(start, index).trim();
      if (statement !== "") blocks.push({ prelude: statement, body: null, context });
      start = index + 1;
    } else if (char === "{") {
      const end = matchingBrace(source, index);
      const prelude = source.slice(start, index).trim().replace(/\s+/g, " ");
      const body = source.slice(index + 1, end);
      if (/^@(media|supports|layer|container|scope)\b/.test(prelude)) {
        blocks.push(...parseBlocks(body, [...context, prelude]));
      } else {
        blocks.push({ prelude, body: body.trim(), context });
      }
      index = end;
      start = end + 1;
    }
    index += 1;
  }
  return blocks;
}

function matchingBrace(source, open) {
  let depth = 0;
  let quote = null;
  for (let index = open; index < source.length; index += 1) {
    const char = source[index];
    if (char === "\\") index += 1;
    else if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  throw new Error("Unbalanced braces in stylesheet");
}

const DOCUMENT_ROOT =
  /^(?::root|html)?(?:\[data-prism-[a-z-]+(?:=(?:"[^"]*"|'[^']*'|[\w-]+))?\]|:dir\((?:ltr|rtl)\))*$/;

/**
 * System-neutral token aliases. Each may only point at the system's own
 * variable, so the last loaded system answers for components outside any system.
 */
const isNeutralAlias = (declaration, prefix) =>
  new RegExp(`^--prism-([\\w-]+)\\s*:\\s*var\\(\\s*--${prefix}\\1\\s*\\)$`).test(declaration);

/** A theme owns the document color scheme: native pickers and scrollbars follow it. */
const DOCUMENT_PROPERTIES = /^color-scheme\s*:/;

/**
 * Collect every rule that could affect elements the system does not own.
 * Returns human-readable failures; an empty list means the CSS is contained.
 */
export function collectCssLeaks(css, { uiClass }) {
  const prefix = classPrefix(uiClass);
  const owned = new RegExp(`\\.${prefix}[\\w-]+`);
  const failures = [];
  for (const { prelude, body, context } of parseBlocks(css)) {
    const where = context.length > 0 ? ` inside ${context.join(" / ")}` : "";
    if (prelude.startsWith("@")) {
      const keyframes = /^@(?:-webkit-)?keyframes\s+["']?([^"'\s]+)/.exec(prelude);
      if (keyframes) {
        if (!keyframes[1].startsWith(prefix)) {
          failures.push(`@keyframes ${keyframes[1]} does not use the ${prefix} prefix`);
        }
        continue;
      }
      if (/^@property\s+/.test(prelude)) {
        if (!prelude.includes(`--${prefix}`)) failures.push(`${prelude} is not owned`);
        continue;
      }
      if (/^@(font-face|charset)\b/.test(prelude)) continue;
      failures.push(`unexpected at-rule ${prelude}${where}`);
      continue;
    }
    for (const selector of splitTopLevel(prelude, ",")) {
      if (owned.test(selector)) continue;
      if (selector !== "" && DOCUMENT_ROOT.test(selector)) {
        const foreign = splitTopLevel(body, ";").filter(
          (declaration) =>
            !declaration.startsWith(`--${prefix}`) &&
            !isNeutralAlias(declaration, prefix) &&
            !DOCUMENT_PROPERTIES.test(declaration),
        );
        if (foreign.length > 0) {
          failures.push(`${selector}${where} sets ${foreign.join("; ")} on the whole document`);
        }
        continue;
      }
      failures.push(`selector ${selector}${where} is not scoped to .${prefix}*`);
    }
  }
  return failures;
}
