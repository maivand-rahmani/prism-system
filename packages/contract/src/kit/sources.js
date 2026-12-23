/**
 * Compares a component kit with the files it names.
 *
 * It reads source text only and never runs it, so the CLI, MCP, and a
 * continuous-integration step can use it on any project. It finds the ways an
 * additional component usually stops being portable: a missing export or test, a
 * literal color, a variable of one particular system, an undeclared package, or
 * an import that belongs to the other platform.
 */
import { SEMANTIC_TOKENS } from "../tokens/source.js";
import { NEUTRAL_TOKEN_PREFIX, neutralTokenVariable } from "../tokens/render.js";
import { Checker } from "../catalog/checks.js";

/** @import { CatalogIssue } from "../catalog/types.js" */
/** @import { Platform } from "../platforms.js" */
/** @import { ComponentKit, KitComponent, KitTarget, ReadKitFile } from "./types.js" */

const SOURCE_SUFFIXES = Object.freeze({
  web: ["", ".tsx", ".ts", ".jsx", ".js", "/index.tsx", "/index.ts", "/index.js"],
  native: [
    "",
    ".native.tsx",
    ".native.ts",
    ".tsx",
    ".ts",
    ".jsx",
    ".js",
    "/index.native.ts",
    "/index.tsx",
    "/index.ts",
    "/index.js",
  ],
});

const IMPORT_PATTERN =
  /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*|@import\s+(?:url\(\s*)?)["']([^"']+)["']/g;
const COLOR_PATTERN =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*(?!from\b)[\d.]/gi;
const VARIABLE_USE_PATTERN = /var\(\s*(--[\w-]+)/g;
const VARIABLE_DEFINITION_PATTERN = /(--[\w-]+)["'\]]*\s*:/g;

/** Imports that exist only on the other platform. */
const FOREIGN_IMPORTS = Object.freeze({
  web: [
    /^react-native(?:$|\/|-)/,
    /^expo(?:$|\/|-)/,
    /^@prism-system\/(?:native-core|.*-native)(?:$|\/)/,
  ],
  native: [
    /^react-dom(?:$|\/)/,
    /^next(?:$|\/)/,
    /^@radix-ui\//,
    /\.css$/,
    /^@prism-system\/(?:ui-core|ui-system-(?!.*-native(?:$|\/)).*)(?:$|\/)/,
  ],
});

/** Path aliases of the application, such as `@/components/ring`; they are not packages. */
const APPLICATION_ALIAS = /^(?:@|~|#[\w-]*)\//;

/** Packages every implementation may import without declaring them. */
const IMPLICIT_PACKAGES = Object.freeze({
  web: ["react", "react-dom"],
  native: ["react", "react-native"],
});

/** @type {ReadonlyMap<string, { path: string, optional: boolean }>} */
const TOKENS_BY_VARIABLE = new Map(
  SEMANTIC_TOKENS.map((token) => [neutralTokenVariable(token.path), token]),
);

/**
 * Blank out comments, so documentation inside a file is never read as code.
 *
 * @param {string} source
 */
function withoutComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
}

/**
 * Resolve a relative import inside the kit.
 *
 * @param {string} from
 * @param {string} specifier
 */
function joinPath(from, specifier) {
  const segments = from.split("/").slice(1, -1);
  for (const part of specifier.split("/")) {
    if (part === "..") {
      if (segments.length === 0) return null;
      segments.pop();
    } else if (part !== "." && part !== "") {
      segments.push(part);
    }
  }
  return `./${segments.join("/")}`;
}

/**
 * @param {string} specifier
 */
function packageNameOf(specifier) {
  const [scope = "", name = ""] = specifier.split("/");
  return scope.startsWith("@") ? `${scope}/${name}` : scope;
}

/**
 * Read a module and every kit file it reaches through relative imports.
 *
 * @param {string} entry
 * @param {Platform} platform
 * @param {ReadKitFile} readFile
 */
function collectSources(entry, platform, readFile) {
  /** @type {Map<string, string>} */
  const files = new Map();
  /** @type {Set<string>} */
  const packages = new Set();
  /** @type {{ from: string, specifier: string }[]} */
  const unresolved = [];
  const queue = [entry];
  for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
    if (files.has(path)) continue;
    const text = readFile(path);
    if (text === null) continue;
    const source = withoutComments(text);
    files.set(path, source);
    for (const [, specifier = ""] of source.matchAll(IMPORT_PATTERN)) {
      if (!specifier.startsWith(".")) {
        packages.add(specifier);
        continue;
      }
      const base = joinPath(path, specifier);
      // A TypeScript source may name its compiled `.js` file.
      const bases = base === null ? [] : [base, base.replace(/\.jsx?$/, "")];
      const found = bases
        .flatMap((candidate) => SOURCE_SUFFIXES[platform].map((suffix) => candidate + suffix))
        .find((candidate) => readFile(candidate) !== null);
      if (found) queue.push(found);
      else unresolved.push({ from: path, specifier });
    }
  }
  return { files, packages, unresolved };
}

/**
 * @param {string} source
 * @param {string} name
 */
function exportsName(source, name) {
  const direct = new RegExp(
    `\\bexport\\s+(?:async\\s+)?(?:const|let|function|class)\\s+${name}\\b`,
  );
  const listed = new RegExp(`\\bexport\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`);
  return direct.test(source) || listed.test(source);
}

/**
 * Design values must come from tokens of whichever system is installed.
 *
 * @param {ReadonlyMap<string, string>} files
 * @param {KitTarget} target
 * @param {string} path
 * @param {Checker} check
 */
function checkDesignValues(files, target, path, check) {
  const defined = new Set(
    [...files.values()].flatMap((source) =>
      [...source.matchAll(VARIABLE_DEFINITION_PATTERN)].map(([, name = ""]) => name),
    ),
  );
  for (const [file, source] of files) {
    const colors = new Set([...source.matchAll(COLOR_PATTERN)].map(([color]) => color));
    if (colors.size > 0) {
      check.add(`${path}.module`, `uses literal colors in ${file}. Read a color token instead.`);
    }
    const used = new Set([...source.matchAll(VARIABLE_USE_PATTERN)].map(([, name = ""]) => name));
    for (const name of used) {
      const token = TOKENS_BY_VARIABLE.get(name);
      if (token?.optional && !target.tokens.includes(token.path)) {
        check.add(
          `${path}.tokens`,
          `must list "${token.path}", because ${file} reads ${name} and only some systems have it.`,
        );
      }
      if (token || defined.has(name)) continue;
      check.add(
        `${path}.module`,
        name.startsWith(`--${NEUTRAL_TOKEN_PREFIX}-`)
          ? `reads the unknown token ${name} in ${file}.`
          : `reads ${name} in ${file}, which ties it to one system or application. ` +
              `Use a --${NEUTRAL_TOKEN_PREFIX}-* token.`,
      );
    }
  }
}

/**
 * @param {string} name
 * @param {KitComponent} component
 * @param {Platform} platform
 * @param {KitTarget} target
 * @param {ReadKitFile} readFile
 * @param {Checker} check
 */
function checkTargetSources(name, component, platform, target, readFile, check) {
  const path = `components.${name}.platforms.${platform}`;
  const source = readFile(target.module);
  if (source === null) {
    check.add(`${path}.module`, `names a missing file: ${target.module}.`);
    return;
  }
  check.expect(
    exportsName(withoutComments(source), name),
    `${path}.module`,
    `does not export "${name}" from ${target.module}.`,
  );

  const { files, packages, unresolved } = collectSources(target.module, platform, readFile);
  for (const { from, specifier } of unresolved) {
    check.add(`${path}.module`, `imports a missing file from ${from}: ${specifier}.`);
  }
  const text = [...files.values()].join("\n");
  for (const [field, values] of /** @type {const} */ ([
    ["variants", component.variants],
    ["sizes", component.sizes],
    ["members", component.members],
  ])) {
    const missing = values.filter((value) => !new RegExp(`\\b${value}\\b`).test(text));
    check.expect(
      missing.length === 0,
      `components.${name}.${field}`,
      `declares value(s) that the ${platform} source never mentions: ${missing.join(", ")}.`,
    );
  }

  const declared = new Set(target.dependencies.map((dependency) => dependency.name));
  for (const specifier of packages) {
    if (APPLICATION_ALIAS.test(specifier)) continue;
    if (FOREIGN_IMPORTS[platform].some((pattern) => pattern.test(specifier))) {
      check.add(`${path}.module`, `imports "${specifier}", which does not exist on ${platform}.`);
      continue;
    }
    const packageName = packageNameOf(specifier);
    check.expect(
      IMPLICIT_PACKAGES[platform].includes(packageName) ||
        packageName.startsWith("@prism-system/") ||
        declared.has(packageName),
      `${path}.dependencies`,
      `must list "${packageName}", which the source imports.`,
    );
  }
  checkDesignValues(files, target, path, check);

  target.examples.forEach((example, index) => {
    const at = `${path}.examples[${index}]`;
    const text = readFile(example.module);
    if (text === null) {
      check.add(`${at}.module`, `names a missing file: ${example.module}.`);
      return;
    }
    const code = withoutComments(text);
    check.expect(
      exportsName(code, example.export),
      `${at}.export`,
      `is not exported by ${example.module}.`,
    );
    check.expect(
      new RegExp(`<${name}\\b`).test(code),
      `${at}.module`,
      `never renders <${name}> in ${example.module}.`,
    );
  });
  for (const test of target.tests) {
    const text = readFile(test);
    if (text === null) check.add(`${path}.tests`, `names a missing file: ${test}.`);
    else check.expect(text.includes(name), `${path}.tests`, `never mentions ${name} in ${test}.`);
  }
}

/**
 * Report every difference between a valid kit and the files it names.
 *
 * @param {ComponentKit} kit A document that `parseComponentKit` accepted.
 * @param {ReadKitFile} readFile
 * @returns {CatalogIssue[]}
 */
export function inspectKitSources(kit, readFile) {
  const check = new Checker();
  for (const [name, component] of Object.entries(kit.components)) {
    const docs = readFile(component.docs);
    if (docs === null) {
      check.add(`components.${name}.docs`, `names a missing file: ${component.docs}.`);
    } else {
      check.expect(docs.includes(name), `components.${name}.docs`, `never mentions ${name}.`);
    }
    for (const [platform, target] of Object.entries(component.platforms)) {
      if (!target) continue;
      checkTargetSources(
        name,
        component,
        /** @type {Platform} */ (platform),
        target,
        readFile,
        check,
      );
    }
  }
  return check.issues;
}
