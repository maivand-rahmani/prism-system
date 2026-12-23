/**
 * Reads a folder of recipes and derives everything the index states about them.
 *
 * A recipe lives in `recipes/<id>/`: `recipe.json` holds what only an author can
 * say, `<platform>/<id>.tsx` is the source, and `<platform>/example.tsx` renders
 * it with sample data. Components, icons, additional components, packages, and
 * files come from the imports, so the index cannot drift from the code.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import ts from "typescript";

import { COMPONENT_NAMES, ICON_NAMES, PLATFORMS } from "@prism-system/contract";
import {
  RECIPE_CATEGORIES,
  RECIPE_INDEX_SCHEMA_URL,
  RECIPE_INDEX_SCHEMA_VERSION,
  parseRecipeIndex,
} from "@prism-system/contract/catalog";
import { CONTRACT_VERSION } from "@prism-system/contract";
import { additionalComponentId, parseComponentKit } from "@prism-system/contract/kit";

import { inspectRecipeCss } from "./css-rules.mjs";

export const SYSTEM = "prism:system";
export const SYSTEM_ICONS = `${SYSTEM}/icons`;
/** Packages that come with the platform and any system on it, so no recipe lists them. */
const IMPLICIT = {
  web: ["react"],
  native: ["react", "react-native", "@prism-system/native-core"],
};

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const byLengthDescending = [...COMPONENT_NAMES].sort((a, b) => b.length - a.length);

/** `CardHeader` and `Card` both mean the contract component `Card`. */
function componentOf(name) {
  if (COMPONENT_NAMES.includes(name)) return name;
  return byLengthDescending.find((component) => name.startsWith(component)) ?? null;
}

/** Value imports of one module: `{ specifier, names }`, types left out. */
function importsOf(path) {
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
  return file.statements.flatMap((statement) => {
    if (ts.isExportDeclaration(statement) && statement.moduleSpecifier && !statement.isTypeOnly) {
      return [{ specifier: statement.moduleSpecifier.text, names: [] }];
    }
    if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) return [];
    const specifier = statement.moduleSpecifier.text;
    const bindings = statement.importClause?.namedBindings;
    const named = bindings && ts.isNamedImports(bindings) ? bindings.elements : [];
    const names = named
      .filter((element) => !element.isTypeOnly)
      .map((element) => (element.propertyName ?? element.name).text);
    if (specifier.startsWith(SYSTEM) && named.length === 0) {
      throw new Error(`${path}: import components from "${specifier}" by name.`);
    }
    return named.length > 0 && names.length === 0 ? [] : [{ specifier, names }];
  });
}

function resolveImport(from, specifier) {
  const base = resolve(dirname(from), specifier);
  const found = ["", ".tsx", ".ts"].map((suffix) => base + suffix).find((path) => existsSync(path));
  if (!found) throw new Error(`${from}: cannot find ${specifier}.`);
  return found;
}

/** Everything a module uses, directly or through its own files. */
function usageOf(entry) {
  const files = [];
  const names = new Map();
  const queue = [entry];
  for (let path = queue.shift(); path; path = queue.shift()) {
    if (files.includes(path)) continue;
    files.push(path);
    if (!/\.tsx?$/.test(path)) continue;
    for (const { specifier, names: imported } of importsOf(path)) {
      if (specifier.startsWith(".")) queue.push(resolveImport(path, specifier));
      else names.set(specifier, new Set([...(names.get(specifier) ?? []), ...imported]));
    }
  }
  return { files, names };
}

/** The kit component behind an import such as `@prism-examples/habit-kit`. */
function additionalOf(kits, platform, specifier, name) {
  for (const kit of kits) {
    if (kit.components[name]?.platforms[platform]?.import === specifier) {
      return additionalComponentId(kit.id, name);
    }
  }
  return null;
}

function describeUsage({ names }, { kits, pkg, platform, label }) {
  const components = new Set();
  const icons = new Set();
  const additional = new Set();
  const dependencies = [];
  for (const [specifier, imported] of names) {
    if (specifier === SYSTEM) {
      for (const name of imported) {
        const component = componentOf(name);
        if (!component) throw new Error(`${label}: "${name}" is not a contract component.`);
        components.add(component);
      }
    } else if (specifier === SYSTEM_ICONS) {
      for (const name of imported) icons.add(name.replace(/Icon$/, ""));
    } else {
      const ids = [...imported].map((name) => additionalOf(kits, platform, specifier, name));
      if (ids.length > 0 && ids.every(Boolean)) {
        ids.forEach((id) => additional.add(id));
        continue;
      }
      const name = specifier
        .split("/")
        .slice(0, specifier.startsWith("@") ? 2 : 1)
        .join("/");
      if (IMPLICIT[platform].includes(name)) continue;
      const range = pkg.dependencies?.[name] ?? pkg.peerDependencies?.[name];
      if (!range) throw new Error(`${label}: declare "${name}" in package.json.`);
      dependencies.push({ name, range });
    }
  }
  return {
    components: COMPONENT_NAMES.filter((name) => components.has(name)),
    icons: ICON_NAMES.filter((name) => icons.has(name)),
    additional: [...additional].sort(),
    dependencies: dependencies.sort((left, right) => (left.name < right.name ? -1 : 1)),
  };
}

const pascalCase = (id) =>
  id.replace(/(?:^|-)([a-z0-9])/g, (_match, letter) => letter.toUpperCase());

/** The example may only use what the source already needs; otherwise the index would lie. */
function assertExampleFits(label, source, example) {
  for (const key of ["components", "icons", "additional"]) {
    const extra = example[key].filter((name) => !source[key].includes(name));
    if (extra.length > 0) {
      throw new Error(`${label}: the example uses ${extra.join(", ")}, the source does not.`);
    }
  }
}

function collectTarget({ root, id, platform, verified, kits, pkg }) {
  const directory = join(root, "recipes", id, platform);
  const source = join(directory, `${id}.tsx`);
  const example = join(directory, "example.tsx");
  const label = `${id}/${platform}`;
  for (const file of [source, example]) {
    if (!existsSync(file)) throw new Error(`${label}: ${relative(root, file)} is missing.`);
  }
  const context = { kits, pkg, platform, label };
  const usage = usageOf(source);
  const described = describeUsage(usage, context);
  assertExampleFits(label, described, describeUsage(usageOf(example), context));

  const problems = usage.files
    .filter((file) => file.endsWith(".css"))
    .flatMap((file) => inspectRecipeCss(readFileSync(file, "utf8")));
  if (problems.length > 0) throw new Error(`${label} CSS:\n- ${problems.join("\n- ")}`);

  const name = pascalCase(id);
  if (!new RegExp(`export function ${name}\\b`).test(readFileSync(source, "utf8"))) {
    throw new Error(`${label}: the source must export function ${name}.`);
  }
  const files = usage.files.map((file) => `./${relative(root, file).split(sep).join("/")}`);
  return {
    source: files[0],
    ...(files.length > 1 ? { files } : {}),
    export: name,
    components: described.components,
    icons: described.icons,
    ...(described.additional.length > 0 ? { additional: described.additional } : {}),
    dependencies: described.dependencies,
    verified,
  };
}

/** Component kits next to the recipes: a project's own recipe may use its own components. */
function readKits(root) {
  const path = join(root, "prism.components.json");
  return existsSync(path) ? [parseComponentKit(readJson(path))] : [];
}

/**
 * Build the validated index of every recipe under `<root>/recipes`.
 *
 * @param {string} root A package or project folder with a `package.json`.
 */
export function collectRecipes(root) {
  const pkg = readJson(join(root, "package.json"));
  const kits = readKits(root);
  const directory = join(root, "recipes");
  const recipes = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name: id }) => {
      const { verified, ...meta } = readJson(join(directory, id, "recipe.json"));
      const platforms = PLATFORMS.filter((platform) => existsSync(join(directory, id, platform)));
      return {
        id,
        ...meta,
        platforms: Object.fromEntries(
          platforms.map((platform) => [
            platform,
            collectTarget({ root, id, platform, verified: verified[platform] ?? [], kits, pkg }),
          ]),
        ),
      };
    })
    .sort(
      (left, right) =>
        RECIPE_CATEGORIES.indexOf(left.category) - RECIPE_CATEGORIES.indexOf(right.category) ||
        (left.id < right.id ? -1 : 1),
    );
  return parseRecipeIndex({
    $schema: RECIPE_INDEX_SCHEMA_URL,
    schemaVersion: RECIPE_INDEX_SCHEMA_VERSION,
    generated: "prism-system/recipes",
    contractVersion: CONTRACT_VERSION,
    package: pkg.name,
    version: pkg.version,
    recipes,
  });
}

/** Import specifiers a compiled example leaves to its host, for one recipe target. */
export function hostModules(target, kits, platform) {
  return [
    ...IMPLICIT[platform],
    "react/jsx-runtime",
    SYSTEM,
    SYSTEM_ICONS,
    ...target.dependencies.map(({ name }) => name),
    ...kits.flatMap((kit) =>
      Object.values(kit.components).flatMap(({ platforms }) => platforms[platform]?.import ?? []),
    ),
  ];
}

export { readKits };
