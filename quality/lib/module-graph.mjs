/**
 * Dependency-boundary check over packed packages.
 *
 * Starting from one public entrypoint, the walker follows relative imports and
 * other packed `@prism-system/*` packages, records every external package, and
 * compares the result with the rules of the entry's platform. It reads files
 * only; nothing is imported or executed.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, extname, join, relative, sep } from "node:path";

import ts from "typescript";

const BUILTINS = new Set([...builtinModules, ...builtinModules.map((name) => `node:${name}`)]);

/** Export conditions each platform's bundler applies, in priority order. */
export const PLATFORM_CONDITIONS = Object.freeze({
  web: Object.freeze(["browser", "import", "module", "default"]),
  native: Object.freeze(["react-native", "import", "module", "default"]),
  neutral: Object.freeze(["import", "module", "default"]),
});

/** Every module a source imports. Import text inside a string or template is not one. */
function moduleSpecifiers(source) {
  return ts.preProcessFile(source, true, true).importedFiles.map(({ fileName }) => fileName);
}

const NATIVE_ONLY = /^(?:react-native(?:$|[-/])|@react-native(?:-|\/)|expo(?:$|[-/])|@expo\/)/;
const WEB_ONLY =
  /^(?:react-dom(?:$|\/)|@radix-ui\/|next(?:$|\/)|lucide-react(?:$|\/)|@react-three\/fiber$)/;

/** What an entry of each platform must never reach, directly or transitively. */
export const PLATFORM_RULES = Object.freeze({
  web: Object.freeze({ forbidden: [NATIVE_ONLY], css: true, react: true, dom: true }),
  native: Object.freeze({ forbidden: [WEB_ONLY], css: false, react: true, dom: false }),
  neutral: Object.freeze({
    forbidden: [WEB_ONLY, NATIVE_ONLY],
    css: false,
    react: false,
    dom: false,
  }),
});

const DOM_GLOBALS =
  /(?<![\w$.])(?:(?:document|window)\s*\.|localStorage\b|sessionStorage\b|HTML[A-Z]\w*Element\b|MutationObserver\b|ResizeObserver\b|getComputedStyle\b)/g;

/** The first browser API a module uses. A module's own `const window` is not one. */
function browserApi(source) {
  return [...source.matchAll(DOM_GLOBALS)]
    .map(([match]) => match.replace(/\s/g, ""))
    .find((match) => !new RegExp(`\\bconst ${match.replace(".", "")} =`).test(source));
}

export function packageNameOf(specifier) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

/** Drop comments that start a line, so JSDoc examples are not read as imports. */
export function stripLeadingComments(source) {
  return source.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, "").replace(/^[ \t]*\/\/.*$/gm, "");
}

/** Resolve an `exports` target for a list of conditions. */
export function resolveExportTarget(target, conditions) {
  if (typeof target === "string") return target;
  if (Array.isArray(target)) {
    for (const candidate of target) {
      const resolved = resolveExportTarget(candidate, conditions);
      if (resolved) return resolved;
    }
    return null;
  }
  if (target === null || typeof target !== "object") return null;
  for (const [condition, nested] of Object.entries(target)) {
    if (!conditions.includes(condition)) continue;
    const resolved = resolveExportTarget(nested, conditions);
    if (resolved) return resolved;
  }
  return null;
}

function isFile(path) {
  return existsSync(path) && statSync(path).isFile();
}

function resolveRelative(fromFile, specifier, platform) {
  const base = join(dirname(fromFile), specifier);
  const stem = base.replace(/\.(?:m|c)?js$/, "");
  const suffixes = platform === "native" ? [".native.js", ".native.mjs"] : [];
  const candidates = [
    ...suffixes.map((suffix) => stem + suffix),
    base,
    ...[".js", ".mjs", ".cjs", ".json"].map((extension) => base + extension),
    join(base, "index.js"),
    join(base, "index.mjs"),
  ];
  return candidates.find(isFile) ?? null;
}

/**
 * Walk one entrypoint. `packages` maps a packed package name to
 * `{ dir, pkg }`. Returns `{ files, externals, failures }`.
 */
export function inspectEntry({ packages, packageName, entry, platform }) {
  const rules = PLATFORM_RULES[platform];
  const conditions = PLATFORM_CONDITIONS[platform];
  if (!rules) throw new Error(`Unknown platform: ${platform}`);
  const failures = [];
  const externals = new Set();
  const visited = new Set();
  const queue = [];

  const enqueueEntry = (name, key, importer) => {
    const target = packages.get(name);
    const resolved = resolveExportTarget(target.pkg.exports?.[key], conditions);
    const file = resolved ? join(target.dir, resolved) : null;
    if (!file || !isFile(file)) {
      failures.push(`${importer} → ${name} has no ${platform} file for export ${key}`);
      return;
    }
    queue.push({ file, name });
  };

  enqueueEntry(packageName, entry, "entry");
  while (queue.length > 0) {
    const { file, name } = queue.pop();
    if (visited.has(file)) continue;
    visited.add(file);
    const owner = packages.get(name);
    const label = `${name}/${relative(owner.dir, file).split(sep).join("/")}`;
    if (extname(file) === ".css") {
      if (!rules.css) failures.push(`${label}: a ${platform} entry must not load CSS`);
      continue;
    }
    if (extname(file) === ".json") continue;
    const source = stripLeadingComments(readFileSync(file, "utf8"));
    if (!rules.dom) {
      const dom = browserApi(source);
      if (dom) failures.push(`${label}: uses the browser API ${dom}`);
    }
    for (const specifier of new Set(moduleSpecifiers(source))) {
      if (specifier.startsWith(".")) {
        const resolved = resolveRelative(file, specifier, platform);
        if (resolved) queue.push({ file: resolved, name });
        else failures.push(`${label}: cannot resolve ${specifier}`);
        continue;
      }
      if (BUILTINS.has(specifier)) {
        failures.push(`${label}: imports the Node builtin ${specifier}`);
        continue;
      }
      const dependency = packageNameOf(specifier);
      if (dependency !== name && !isDeclared(owner.pkg, dependency)) {
        failures.push(`${label}: ${dependency} is imported but not declared in package.json`);
      }
      if (/^@prism-system\/ui-system-/.test(dependency) && dependency !== name) {
        failures.push(`${label}: imports another design system (${dependency})`);
      }
      if (packages.has(dependency)) {
        const subpath = specifier.slice(dependency.length);
        enqueueEntry(dependency, subpath === "" ? "." : `.${subpath}`, label);
        continue;
      }
      externals.add(dependency);
      if (rules.forbidden.some((pattern) => pattern.test(specifier))) {
        failures.push(`${label}: ${specifier} is not allowed in a ${platform} entry`);
      }
      if (!rules.react && dependency === "react") {
        failures.push(`${label}: a ${platform} entry must not depend on React`);
      }
    }
  }
  return { files: visited.size, externals: [...externals].sort(), failures };
}

function isDeclared(pkg, dependency) {
  return ["dependencies", "peerDependencies", "optionalDependencies"].some((field) =>
    Object.hasOwn(pkg[field] ?? {}, dependency),
  );
}

/**
 * Packages that the published types import without a declaration in
 * package.json. They resolve only where another package happens to hoist them.
 */
export function undeclaredTypeImports({ dir, pkg }) {
  const imported = readdirSync(dir, { recursive: true })
    .filter((file) => /\.d\.[mc]?ts$/.test(file) && !file.split(sep).includes("node_modules"))
    .flatMap((file) => moduleSpecifiers(readFileSync(join(dir, file), "utf8")));
  return [...new Set(imported.filter((name) => !name.startsWith(".")).map(packageNameOf))]
    .filter((name) => !BUILTINS.has(name) && name !== pkg.name && !isDeclared(pkg, name))
    .sort();
}

/**
 * Platforms one public entry must satisfy. Token entries are neutral, an entry
 * with a `react-native` condition or a native name is checked as native, and
 * anything else is a web entry. Assets and metadata are not code entries.
 */
export function platformsForEntry(packageName, key, target) {
  if (/\.(?:css|json)$/.test(key) || key === "./manifest") return [];
  if (typeof target === "string" && /\.(?:css|json)$/.test(target)) return [];
  if (/^\.\/tokens(?:\/|$)/.test(key)) return ["neutral"];
  if (packageName === "@prism-system/contract") {
    return key === "./react" ? ["web", "native"] : ["neutral"];
  }
  if (/\/native-|-native$/.test(packageName) || /^\.\/native(?:\/|$)/.test(key)) return ["native"];
  const conditional = target !== null && typeof target === "object" && "react-native" in target;
  return conditional ? ["web", "native"] : ["web"];
}
