/**
 * The prop types of one component, copied from the declaration files that are
 * installed next to the design system.
 *
 * The shared contract is a graph of small `.d.ts` files with doc comments. This
 * module follows it from the entry of the foundation package and collects the
 * declarations a component needs. It parses text only: nothing is imported, run,
 * or type-checked, so the answer is always the installed version's own words.
 */

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

import { getTypeScript, readInstalledSystem } from "@prism-system/tools";

/** The interface whose members are the components, and the package that has it. */
const FOUNDATIONS = {
  web: { package: "@prism-system/ui-core", components: "DesignSystemComponents" },
  native: { package: "@prism-system/native-core", components: "NativeCoreComponents" },
};
const PRISM_SCOPE = "@prism-system/";

/** Declaration entry of a package seen from another file, or `null` without types. */
function typesEntry(specifier, fromFile) {
  const [scope, name, ...rest] = specifier.split("/");
  const packageJson = createRequire(fromFile).resolve(`${scope}/${name}/package.json`);
  const { exports } = JSON.parse(readFileSync(packageJson, "utf8"));
  const types = exports?.[[".", ...rest].join("/")]?.types;
  return types ? join(dirname(packageJson), types) : null;
}

/** The declaration file behind an import, when it belongs to Prism. */
function resolveImport(specifier, fromFile) {
  if (specifier.startsWith(PRISM_SCOPE)) return typesEntry(specifier, fromFile);
  if (!specifier.startsWith(".")) return null;
  const file = resolve(dirname(fromFile), specifier.replace(/\.js$/, ".d.ts"));
  return existsSync(file) ? file : null;
}

/** Every named type, interface, and alias reachable from one declaration file. */
function readDeclarations(ts, entry) {
  const declarations = new Map();
  const files = [entry];
  const seen = new Set(files);
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    for (const statement of source.statements) {
      if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) {
        declarations.set(statement.name.text, statement);
      }
      const specifier = statement.moduleSpecifier?.text;
      const next = specifier === undefined ? null : resolveImport(specifier, file);
      if (next !== null && !seen.has(next)) {
        seen.add(next);
        files.push(next);
      }
    }
  }
  return declarations;
}

/** Names of the collected declarations that a node mentions. */
function referencedNames(ts, node, declarations) {
  const names = new Set();
  const visit = (child) => {
    if (ts.isIdentifier(child) && declarations.has(child.text)) names.add(child.text);
    ts.forEachChild(child, visit);
  };
  ts.forEachChild(node, visit);
  return names;
}

const memberName = (member) => member.name?.getText();

/**
 * @param {{ cwd: string, platform: "web" | "native", name: string }} options
 * @returns {{ package: string, declarations: string } | null} `null` when the
 *   installed foundation declares no such component.
 */
export function readContractTypes({ cwd, platform, name }) {
  const foundation = FOUNDATIONS[platform];
  const { installed } = readInstalledSystem({ cwd, platform });
  const entry = typesEntry(foundation.package, join(installed.packageDir, "package.json"));
  if (entry === null) return null;
  const ts = getTypeScript();
  const declarations = readDeclarations(ts, entry);
  const component = declarations
    .get(foundation.components)
    ?.members.find((member) => memberName(member) === name);
  if (component === undefined) return null;

  const needed = [...referencedNames(ts, component, declarations)];
  const collected = new Set(needed);
  for (const reference of needed) {
    for (const next of referencedNames(ts, declarations.get(reference), declarations)) {
      if (!collected.has(next)) {
        collected.add(next);
        needed.push(next);
      }
    }
  }
  return {
    package: foundation.package,
    declarations: needed.map((key) => declarations.get(key).getFullText().trim()).join("\n\n"),
  };
}
