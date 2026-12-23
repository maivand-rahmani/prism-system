#!/usr/bin/env node
/**
 * Package validation tests (Node built-in test runner, no dependency).
 *
 * Run directly:
 *   node --test scripts/validate-design-system.test.mjs
 *
 * These tests exercise the `validateDesignSystem` entry point
 * through the real validation path. Fixtures are generated into an isolated temporary
 * repository root so the tests never read or mutate the real packages; the
 * valid fixture is built from the same `buildManifest` helper the validator
 * uses, so a passing case proves the generated manifest is fresh.
 */

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  ICON_NAMES,
  OPTIONAL_COMPONENTS,
  REQUIRED_COMPONENTS,
  buildManifest,
  renderTokenArtifactFiles,
  serializeManifest,
} from "./design-system-manifest.mjs";
import { validateDesignSystem } from "./validate-design-system.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TOKENS_FIXTURE = join(repoRoot, "schemas", "fixtures", "valid", "tokens.source.json");

const ID = "alpha";
const NAME = "Alpha";
const VERSION = "2.0.0";
const PACKAGE_NAME = "@prism-system/ui-alpha";
const UI_CLASS = "maivand-alpha-ui";
const TOKENS_EXPORT = "alphaTokens";

/** Declared compound members per component; unlisted components have none. */
const MEMBERS = Object.freeze({
  Card: ["Header", "Title", "Description", "Content", "Footer"],
  RadioGroup: ["Item", "Indicator"],
  Switch: ["Thumb"],
  Select: ["Trigger", "Value", "Content", "Group", "Label", "Item", "Separator"],
  Tabs: ["List", "Trigger", "Content"],
  Dialog: [
    "Trigger",
    "Close",
    "Portal",
    "Overlay",
    "Content",
    "Header",
    "Footer",
    "Title",
    "Description",
  ],
  DropdownMenu: [
    "Trigger",
    "Portal",
    "Content",
    "Group",
    "Label",
    "Item",
    "CheckboxItem",
    "RadioGroup",
    "RadioItem",
    "ItemIndicator",
    "Separator",
    "Arrow",
    "Sub",
    "SubTrigger",
    "SubContent",
  ],
  Tooltip: ["Provider", "Trigger", "Portal", "Content", "Arrow"],
  FormField: ["Label", "Control", "Description", "Error"],
  Alert: ["Title", "Description"],
});

function toKebabCase(name) {
  return name
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}

function ensureDir(path) {
  mkdirSync(path, { recursive: true });
}

function writeFile(root, relativePath, content) {
  const target = join(root, relativePath);
  ensureDir(dirname(target));
  writeFileSync(target, content, "utf8");
}

function writeJson(root, relativePath, value) {
  writeFile(root, relativePath, `${JSON.stringify(value, null, 2)}\n`);
}

/** The descriptor `components` map in canonical order. */
function buildComponents(optional) {
  const names = [...REQUIRED_COMPONENTS, ...optional];
  const components = {};
  for (const name of names) {
    components[name] = { variants: [], sizes: [], members: [...(MEMBERS[name] ?? [])] };
  }
  return components;
}

/**
 * Build a valid package fixture under a fresh temporary root. `mutate`
 * receives `{ root, pkgDir, components }` and may change files before the
 * caller runs validation.
 */
function makeRepo({ optional = ["Grid", "Alert"], mutate } = {}) {
  const root = mkdtempSync(join(tmpdir(), "prism-v4-validate-"));
  const pkgDir = join(root, "packages", ID);
  const components = buildComponents(optional);
  const declared = Object.keys(components);

  writeJson(root, join("config", "design-systems.json"), {
    version: 3,
    designSystems: [
      {
        id: ID,
        name: NAME,
        packageName: PACKAGE_NAME,
        packagePath: `packages/${ID}`,
        version: VERSION,
        uiClass: UI_CLASS,
        tokensExport: TOKENS_EXPORT,
        contractVersion: 4,
      },
    ],
  });

  writeJson(root, join("packages", ID, "package.json"), {
    name: PACKAGE_NAME,
    version: VERSION,
    private: true,
    prismSystem: { name: NAME, uiClass: UI_CLASS, tokensExport: TOKENS_EXPORT },
    exports: {
      ".": { types: "./dist/index.d.ts", import: "./dist/index.mjs" },
      "./styles.css": "./dist/index.css",
      "./tokens": {
        types: "./dist/tokens/index.d.ts",
        import: "./dist/tokens/index.mjs",
        require: "./dist/tokens/index.js",
      },
      "./tailwind.css": "./dist/tailwind.css",
      "./manifest": "./design-system.json",
    },
    files: ["dist", "README.md", "AGENTS.md", "design-system.json", "design-brief.json", "LICENSE"],
  });

  writeJson(root, join("packages", ID, "design-system.source.json"), {
    $schema:
      "https://github.com/maivand-rahmani/prism-system/schemas/design-system.source.schema.json",
    schemaVersion: 4,
    contractVersion: 4,
    name: NAME,
    components,
    design: { density: "comfortable", theme: "dual", radius: "medium", keywords: ["calm"] },
    rules: {
      allowArbitraryColors: false,
      allowArbitraryRadius: false,
      allowArbitraryShadows: false,
      allowPrimitiveDuplication: false,
    },
    docs: { readme: "./README.md", agents: "./AGENTS.md" },
  });

  writeFile(pkgDir, "tokens.source.json", readFileSync(TOKENS_FIXTURE, "utf8"));
  writeJson(pkgDir, "design-brief.json", { project: NAME, summary: "Fixture." });
  writeFile(pkgDir, "README.md", `# ${NAME}\n\nInstall with \`pnpm add ${PACKAGE_NAME}\`.\n`);
  writeFile(pkgDir, "AGENTS.md", `# ${NAME}\n\n${PACKAGE_NAME} uses the current contract.\n`);
  writeFile(pkgDir, "LICENSE", "UNLICENSED\n");
  writeJson(pkgDir, "tsconfig.json", { compilerOptions: { strict: true } });

  // Generated manifest, built with the same helper the validator calls.
  const manifest = buildManifest({ id: ID, packageDir: pkgDir });
  writeFile(pkgDir, "design-system.json", serializeManifest(manifest));

  writeFile(
    pkgDir,
    "src/index.ts",
    [
      'import "./styles/index.css";',
      "",
      'export * from "./components/index.js";',
      'export * from "./tokens/index.js";',
      'export * from "./design-system.js";',
      "",
    ].join("\n"),
  );

  const runtimeImports = declared.join(",\n  ");
  writeFile(
    pkgDir,
    "src/design-system.ts",
    [
      'import { defineDesignSystem } from "@prism-system/ui-core";',
      "import {",
      `  ${runtimeImports},`,
      '} from "./components/index.js";',
      "",
      "export const DesignSystem = defineDesignSystem({",
      `  id: ${JSON.stringify(ID)},`,
      `  name: ${JSON.stringify(NAME)},`,
      `  packageName: ${JSON.stringify(PACKAGE_NAME)},`,
      `  version: ${JSON.stringify(VERSION)},`,
      "  contractVersion: 4,",
      "  components: {",
      ...declared.map((name) => `    ${name},`),
      "  },",
      "});",
      "",
    ].join("\n"),
  );

  writeFile(
    pkgDir,
    "src/components/index.ts",
    `${declared.map((name) => `export { ${name} } from "./${toKebabCase(name)}/index.js";`).join("\n")}\n`,
  );

  for (const name of declared) {
    const kebab = toKebabCase(name);
    const members = MEMBERS[name] ?? [];
    const tsx =
      members.length === 0
        ? [
            `const ui = ${JSON.stringify(UI_CLASS)};`,
            `export const ${name} = () => null;`,
            "",
          ].join("\n")
        : [
            `const ui = ${JSON.stringify(UI_CLASS)};`,
            `const ${name}Root = () => null;`,
            ...members.map((member) => `const ${member} = () => null;`),
            `export const ${name} = Object.assign(${name}Root, {`,
            ...members.map((member) => `  ${member}: ${member},`),
            "});",
            "",
          ].join("\n");
    writeFile(pkgDir, `src/components/${kebab}/${name}.tsx`, tsx);
    writeFile(
      pkgDir,
      `src/components/${kebab}/${kebab}.css`,
      `.${UI_CLASS} .maivand-alpha-${kebab} { color: inherit; }\n`,
    );
    writeFile(
      pkgDir,
      `src/components/${kebab}/index.ts`,
      `export { ${name} } from "./${name}.js";\n`,
    );
  }

  writeFile(
    pkgDir,
    "src/styles/index.css",
    [
      '@import "./tokens.css";',
      ...declared.map(
        (name) => `@import "../components/${toKebabCase(name)}/${toKebabCase(name)}.css";`,
      ),
      "",
    ].join("\n"),
  );
  // Generate the three token artifacts with the same renderer the manifest
  // tooling uses, so the drift check is exercised against real output.
  for (const artifact of renderTokenArtifactFiles(pkgDir)) {
    writeFile(pkgDir, artifact.relativePath, artifact.content);
  }

  if (mutate) mutate({ root, pkgDir, components, declared });

  return root;
}

/** Run validation, assert `ok`, and clean up the temporary root. */
function run(root, id = ID) {
  try {
    return validateDesignSystem({ id, root, runCommands: false });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function failureText(result) {
  return result.failures.join("\n");
}

test("a valid package passes all checks", () => {
  const result = run(makeRepo());
  assert.equal(result.ok, true, failureText(result));
  const names = result.checks.map((check) => check.name);
  for (const expected of [
    "manifest entry",
    "package metadata",
    "required package files",
    "package naming and exports",
    "package files field",
    "contract metadata",
    "generated manifest",
    "entrypoint artifacts",
    "version consistency",
    "component folders",
    "component barrel exports",
    "compound members",
    "stylesheet entry",
    "runtime design system",
    "package boundaries",
    "documentation",
  ]) {
    assert.ok(names.includes(expected), `expected check "${expected}"`);
  }
});

test("a package with no optional components is valid", () => {
  const result = run(makeRepo({ optional: [] }));
  assert.equal(result.ok, true, failureText(result));
});

test("a static const components map is accepted", () => {
  const declared = [...REQUIRED_COMPONENTS, "Grid", "Alert"];
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        writeFile(
          pkgDir,
          "src/design-system.ts",
          [
            'import { defineDesignSystem } from "@prism-system/ui-core";',
            "const COMPONENTS = {",
            ...declared.map((name) => `  ${name},`),
            "};",
            "",
            "export const DesignSystem = defineDesignSystem({",
            `  id: ${JSON.stringify(ID)},`,
            `  name: ${JSON.stringify(NAME)},`,
            `  packageName: ${JSON.stringify(PACKAGE_NAME)},`,
            `  version: ${JSON.stringify(VERSION)},`,
            "  contractVersion: 4,",
            "  components: COMPONENTS,",
            "});",
            "",
          ].join("\n"),
        );
      },
    }),
  );
  assert.equal(result.ok, true, failureText(result));
});

test("a shorthand static components map is accepted", () => {
  const declared = [...REQUIRED_COMPONENTS, "Grid", "Alert"];
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        writeFile(
          pkgDir,
          "src/design-system.ts",
          [
            'import { defineDesignSystem } from "@prism-system/ui-core";',
            "const components = {",
            ...declared.map((name) => `  ${name},`),
            "};",
            "",
            "export const DesignSystem = defineDesignSystem({",
            `  id: ${JSON.stringify(ID)},`,
            `  name: ${JSON.stringify(NAME)},`,
            `  packageName: ${JSON.stringify(PACKAGE_NAME)},`,
            `  version: ${JSON.stringify(VERSION)},`,
            "  contractVersion: 4,",
            "  components,",
            "});",
            "",
          ].join("\n"),
        );
      },
    }),
  );
  assert.equal(result.ok, true, failureText(result));
});

test("omitting a declared optional component from the runtime map fails", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "design-system.ts");
        writeFileSync(path, readFileSync(path, "utf8").replace(/^ {4}Grid,\n/m, ""), "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /component map does not match .*Missing: Grid\./s);
});

test("declaring an undeclared optional component in the runtime map fails", () => {
  const result = run(
    makeRepo({
      optional: ["Alert"],
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "design-system.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace("  components: {", "  components: {\n    Grid,"),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /component map does not match .*Undeclared: Grid\./s);
});

test("an unknown component in the runtime map fails", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "design-system.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace("  components: {", "  components: {\n    Widget,"),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Undeclared: Widget\./);
});

test("the runtime map missing a required component fails", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "design-system.ts");
        writeFileSync(path, readFileSync(path, "utf8").replace(/^ {4}Heading,\n/m, ""), "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Missing: Heading\./);
});

test("a dynamic runtime version is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "design-system.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(
            `version: ${JSON.stringify(VERSION)},`,
            'version: "2.0.0" + "",',
          ),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /property "version" must be exactly one static string literal/);
});

test("a mismatched runtime version is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "design-system.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(
            `version: ${JSON.stringify(VERSION)},`,
            'version: "9.9.9",',
          ),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Runtime DesignSystem\.version "9\.9\.9" does not match/);
});

test("a mismatched runtime id is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "design-system.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(`id: ${JSON.stringify(ID)},`, 'id: "other",'),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /src\/design-system\.ts id "other" does not match/);
});

test("a missing component folder module is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        rmSync(join(pkgDir, "src", "components", "button", "Button.tsx"));
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /Missing component module: src\/components\/button\/Button\.tsx\./,
  );
});

test("the legacy monolithic components module is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        writeFile(pkgDir, "src/components/index.tsx", "export const Button = () => null;\n");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /src\/components\/index\.tsx .*not allowed/);
});

test("a component stylesheet not scoped under the UI class is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        writeFile(pkgDir, "src/components/button/button.css", ".button { color: red; }\n");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /is not scoped under "\.maivand-alpha-ui"/);
});

test("a component module not referencing the system class is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        writeFile(
          pkgDir,
          "src/components/button/Button.tsx",
          "export const Button = () => null;\n",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /Button\.tsx does not reference the system class "maivand-alpha"/,
  );
});

test("the component barrel missing a declared export is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "components", "index.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(/^export \{ Heading \}.*\n/m, ""),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /missing declared component exports: Heading\./);
});

test("the component barrel exporting an undeclared optional component is rejected", () => {
  const result = run(
    makeRepo({
      optional: ["Alert"],
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "components", "index.ts");
        writeFileSync(
          path,
          `${readFileSync(path, "utf8")}export { Grid } from "./grid/index.js";\n`,
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /exports undeclared component\(s\): Grid\./);
});

test("a compound member mismatch is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "components", "card", "Card.tsx");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(/^ {2}Description: Description,\n/m, ""),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Compound members for "Card".*Missing: Description\./s);
});

test("a component attaching undeclared members is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "components", "button", "Button.tsx");
        writeFileSync(
          path,
          [
            `const ui = ${JSON.stringify(UI_CLASS)};`,
            "const ButtonRoot = () => null;",
            "const Icon = () => null;",
            "export const Button = Object.assign(ButtonRoot, { Icon });",
            "",
          ].join("\n"),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Component "Button" declares no members.*attaches: Icon/s);
});

test("the stylesheet missing the generated tokens import is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "styles", "index.css");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace('@import "./tokens.css";\n', ""),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /must import the generated "\.\/tokens\.css"/);
});

test("the stylesheet missing a component import is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "styles", "index.css");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(/^@import "\.\.\/components\/button.*\n/m, ""),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /component stylesheets in canonical order.*Missing: \.\.\/components\/button/s,
  );
});

test("the stylesheet with component imports out of canonical order is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "styles", "index.css");
        const lines = readFileSync(path, "utf8").split("\n");
        const [tokens, first, second, ...rest] = lines;
        writeFileSync(path, [tokens, second, first, ...rest].join("\n"), "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /component stylesheets in canonical order/);
});

test("a missing generated token artifact is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        rmSync(join(pkgDir, "src", "styles", "tokens.css"));
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Missing required file: src\/styles\/tokens\.css/);
});

test("a missing tailwind bridge artifact is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        rmSync(join(pkgDir, "src", "styles", "tailwind.css"));
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Missing required file: src\/styles\/tailwind\.css/);
});

test("a missing required export subpath is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "package.json");
        const pkg = JSON.parse(readFileSync(path, "utf8"));
        delete pkg.exports["./tailwind.css"];
        writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /exports is missing "\.\/tailwind\.css"/);
});

test("an incorrect ./styles.css export target is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "package.json");
        const pkg = JSON.parse(readFileSync(path, "utf8"));
        pkg.exports["./styles.css"] = "./dist/styles.css";
        writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /exports\["\.\/styles\.css"\] must be exactly "\.\/dist\/index\.css"/,
  );
});

test("an incorrect ./tailwind.css export target is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "package.json");
        const pkg = JSON.parse(readFileSync(path, "utf8"));
        pkg.exports["./tailwind.css"] = "./dist/styles/tailwind.css";
        writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /exports\["\.\/tailwind\.css"\] must be exactly "\.\/dist\/tailwind\.css"/,
  );
});

test("an incorrect ./tokens export target is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "package.json");
        const pkg = JSON.parse(readFileSync(path, "utf8"));
        pkg.exports["./tokens"] = { types: "./dist/tokens.d.ts", import: "./dist/tokens.mjs" };
        writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /exports\["\.\/tokens"\] must be exactly/);
});

test("a src/index.ts that only side-effect imports the runtime is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "index.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(
            'export * from "./design-system.js";',
            'import "./design-system.js";',
          ),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /src\/index\.ts must re-export the runtime "DesignSystem" symbol from "\.\/design-system\.js"\./,
  );
});

test("a src/index.ts re-exporting the wrong design-system symbol is rejected", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir }) => {
        const path = join(pkgDir, "src", "index.ts");
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace(
            'export * from "./design-system.js";',
            'export { designSystem } from "./design-system.js";',
          ),
          "utf8",
        );
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /must re-export the runtime "DesignSystem" symbol/);
});

test("a descriptor missing a required component fails the manifest check", () => {
  const result = run(
    makeRepo({
      mutate: ({ pkgDir, components }) => {
        delete components.Heading;
        writeJson(pkgDir, "design-system.source.json", {
          $schema:
            "https://github.com/maivand-rahmani/prism-system/schemas/design-system.source.schema.json",
          schemaVersion: 4,
          contractVersion: 4,
          name: NAME,
          components,
          design: { density: "comfortable", theme: "dual", radius: "medium", keywords: ["calm"] },
          rules: {
            allowArbitraryColors: false,
            allowArbitraryRadius: false,
            allowArbitraryShadows: false,
            allowPrimitiveDuplication: false,
          },
        });
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /must declare all 29 required components.*Missing: Heading\./s);
});

test("the registry entry must be canonical for the id", () => {
  const result = run(
    makeRepo({
      mutate: ({ root }) => {
        const path = join(root, "config", "design-systems.json");
        const manifest = JSON.parse(readFileSync(path, "utf8"));
        manifest.designSystems[0].uiClass = "maivand-wrong-ui";
        writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
      },
    }),
  );
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Manifest uiClass "maivand-wrong-ui" is not canonical/);
});

test("optional components are never required when the descriptor omits them", () => {
  // Sanity: a package with no optional capability must not mention any optional
  // component and must still pass, proving absence means "unavailable".
  const result = run(makeRepo({ optional: [] }));
  assert.equal(result.ok, true, failureText(result));
  const manifest = JSON.parse(
    readFileSync(
      join(repoRoot, "schemas", "fixtures", "valid", "design-system.source.json"),
      "utf8",
    ),
  );
  // Guard the fixture contract: the optional list is a real subset.
  assert.deepEqual(
    OPTIONAL_COMPONENTS.filter((name) => name in manifest.components),
    ["Grid", "Alert"],
  );
  assert.equal(existsSync(TOKENS_FIXTURE), true);
});

/* -------------------------------------------------------------------------- */
/* Declared entrypoints: source and built-artifact verification               */
/* -------------------------------------------------------------------------- */

/**
 * Add a declared `./custom/reveal` entrypoint + `Reveal` extension to a
 * generated fixture repo, regenerate its manifest, and optionally write the
 * matching built artifacts. Returns the pkgDir for further mutation.
 */
function addRevealEntrypoint({ pkgDir }) {
  const pkgPath = join(pkgDir, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.exports["./custom/reveal"] = {
    types: "./dist/custom/reveal/index.d.ts",
    import: "./dist/custom/reveal/index.mjs",
    require: "./dist/custom/reveal/index.js",
  };
  pkg.files.push("docs", "examples");
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");

  const sourcePath = join(pkgDir, "design-system.source.json");
  const source = JSON.parse(readFileSync(sourcePath, "utf8"));
  source.entrypoints = {
    "./custom/reveal": { source: "./src/custom/reveal/index.ts", requires: [] },
  };
  source.extensions = {
    Reveal: {
      apiVersion: 1,
      entrypoint: "./custom/reveal",
      description: "Animated entrance wrapper.",
      docs: "./docs/reveal.md",
      example: "./examples/reveal.tsx",
      effects: { features: ["motion"], rendering: "dom", reducedMotion: true },
    },
  };
  writeFileSync(sourcePath, `${JSON.stringify(source, null, 2)}\n`, "utf8");

  writeFile(pkgDir, "src/custom/reveal/index.ts", 'export { Reveal } from "./Reveal.js";\n');
  writeFile(pkgDir, "src/custom/reveal/Reveal.tsx", "export function Reveal() { return null; }\n");
  writeFile(pkgDir, "docs/reveal.md", "# Reveal\n\nRunnable example.\n");
  writeFile(pkgDir, "examples/reveal.tsx", "export const example = null;\n");

  const manifest = buildManifest({ id: ID, packageDir: pkgDir });
  writeFileSync(join(pkgDir, "design-system.json"), serializeManifest(manifest));
  return pkgDir;
}

/** Write the three matching built artifacts for the declared entrypoint. */
function writeRevealArtifacts(pkgDir) {
  writeFile(
    pkgDir,
    "dist/custom/reveal/index.d.ts",
    "declare function Reveal(): null;\nexport { Reveal };\n",
  );
  writeFile(
    pkgDir,
    "dist/custom/reveal/index.mjs",
    "function Reveal() {\n  return null;\n}\nexport { Reveal };\n",
  );
  writeFile(
    pkgDir,
    "dist/custom/reveal/index.js",
    '"use strict";\nfunction Reveal() {\n  return null;\n}\n0 && (module.exports = { Reveal });\n',
  );
}

const iconExportName = (name) => `${name}Icon`;

/**
 * Add a real `./icons` catalog to a generated fixture repo, regenerate its
 * manifest, and optionally write matching built `dist/icons` artifacts.
 */
function addIconCatalog({ pkgDir }, names = [...ICON_NAMES]) {
  const pkgPath = join(pkgDir, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.exports["./icons"] = {
    types: "./dist/icons/index.d.ts",
    webpack: "./dist/icons/client.mjs",
    import: "./dist/icons/index.mjs",
    require: "./dist/icons/index.js",
  };
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");

  const sourcePath = join(pkgDir, "design-system.source.json");
  const source = JSON.parse(readFileSync(sourcePath, "utf8"));
  source.entrypoints = {
    ...(source.entrypoints ?? {}),
    "./icons": { source: "./src/icons/index.ts", requires: [] },
  };
  source.icons = { entrypoint: "./icons", names: [...names] };
  writeFileSync(sourcePath, `${JSON.stringify(source, null, 2)}\n`, "utf8");

  writeFile(
    pkgDir,
    "src/icons/index.ts",
    `${names.map((name) => `export { ${iconExportName(name)} } from "./${name}.js";`).join("\n")}\n`,
  );
  for (const name of names) {
    writeFile(
      pkgDir,
      `src/icons/${name}.tsx`,
      `export const ${iconExportName(name)} = () => null;\n`,
    );
  }
  writeFile(
    pkgDir,
    "src/icons/icons.css",
    `.${UI_CLASS} .maivand-alpha-icon { color: inherit; }\n`,
  );

  const stylesPath = join(pkgDir, "src", "styles", "index.css");
  const styles = readFileSync(stylesPath, "utf8");
  writeFileSync(stylesPath, `${styles}@import "../icons/icons.css";\n`, "utf8");

  const manifest = buildManifest({ id: ID, packageDir: pkgDir });
  writeFileSync(join(pkgDir, "design-system.json"), serializeManifest(manifest));
  return pkgDir;
}

/** Write matching `dist/icons` JS/DTS artifacts for the supplied icon names. */
function writeIconArtifacts(pkgDir, names) {
  const exports = names.map(iconExportName);
  writeFile(
    pkgDir,
    "dist/icons/index.d.ts",
    `${exports.map((name) => `declare const ${name}: unknown;`).join("\n")}\nexport { ${exports.join(", ")} };\n`,
  );
  for (const file of ["index.mjs", "client.mjs"]) {
    writeFile(
      pkgDir,
      `dist/icons/${file}`,
      `${exports.map((name) => `const ${name} = () => null;`).join("\n")}\nexport { ${exports.join(", ")} };\n`,
    );
  }
  writeFile(
    pkgDir,
    "dist/icons/index.js",
    `"use strict";\nmodule.exports = { ${exports.join(", ")} };\n`,
  );
}

test("a declared entrypoint with matching built JS and DTS passes", () => {
  const root = makeRepo({ mutate: (context) => addRevealEntrypoint(context) });
  writeRevealArtifacts(join(root, "packages", ID));
  const result = run(root);
  assert.equal(result.ok, true, failureText(result));
});

test("a declared entrypoint without a build passes on source checks alone", () => {
  const result = run(makeRepo({ mutate: (context) => addRevealEntrypoint(context) }));
  assert.equal(result.ok, true, failureText(result));
});

test("built artifacts missing a declared export fail closed", () => {
  const root = makeRepo({
    mutate: ({ pkgDir }) => {
      addRevealEntrypoint({ pkgDir });
      writeRevealArtifacts(pkgDir);
      writeFile(pkgDir, "dist/custom/reveal/index.mjs", "function Reveal() {\n  return null;\n}\n");
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /Entrypoint "\.\/custom\/reveal" artifact \.\/dist\/custom\/reveal\/index\.mjs does not match the declared source exports\. Missing: Reveal\./,
  );
});

test("built artifacts with an undeclared export fail closed", () => {
  const root = makeRepo({
    mutate: ({ pkgDir }) => {
      addRevealEntrypoint({ pkgDir });
      writeRevealArtifacts(pkgDir);
      writeFile(
        pkgDir,
        "dist/custom/reveal/index.d.ts",
        "declare function Reveal(): null;\ndeclare function RevealExtra(): null;\nexport { Reveal, RevealExtra };\n",
      );
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /Entrypoint "\.\/custom\/reveal" artifact \.\/dist\/custom\/reveal\/index\.d\.ts does not match the declared source exports\. Extra: RevealExtra\./,
  );
});

test("partially built artifacts are incomplete and fail closed", () => {
  const root = makeRepo({
    mutate: ({ pkgDir }) => {
      addRevealEntrypoint({ pkgDir });
      writeFile(pkgDir, "dist/custom/reveal/index.d.ts", "declare function Reveal(): null;\n");
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /Entrypoint "\.\/custom\/reveal" artifacts are incomplete; missing: \.\/dist\/custom\/reveal\/index\.mjs, \.\/dist\/custom\/reveal\/index\.js\./,
  );
});

/* -------------------------------------------------------------------------- */
/* Icon catalog: source, export map, stylesheet, and built artifacts          */
/* -------------------------------------------------------------------------- */

test("a system declaring all fifty icons passes", () => {
  const result = run(makeRepo({ mutate: (context) => addIconCatalog(context) }));
  assert.equal(result.ok, true, failureText(result));
  assert.ok(result.checks.some((check) => check.name === "icon catalog"));
});

test("a system may declare any canonical icon subset", () => {
  const names = ICON_NAMES.filter((name) => ["ArrowLeft", "Close", "Search"].includes(name));
  const result = run(makeRepo({ mutate: (context) => addIconCatalog(context, names) }));
  assert.equal(result.ok, true, failureText(result));
});

test("a declared icon missing from the source entrypoint fails closed", () => {
  const root = makeRepo({
    mutate: (context) => {
      addIconCatalog(context);
      const names = ICON_NAMES.filter((name) => name !== "Search");
      writeFile(
        context.pkgDir,
        "src/icons/index.ts",
        `${names.map((name) => `export { ${iconExportName(name)} } from "./${name}.js";`).join("\n")}\n`,
      );
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(failureText(result), /SearchIcon/);
});

test("an icon catalog missing from package.json exports fails closed", () => {
  const root = makeRepo({
    mutate: (context) => {
      addIconCatalog(context);
      const pkgPath = join(context.pkgDir, "package.json");
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      delete pkg.exports["./icons"];
      writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /Declared entrypoint "\.\/icons" is missing from package\.json exports/,
  );
});

test("an incorrect ./icons export target is rejected", () => {
  const root = makeRepo({
    mutate: (context) => {
      addIconCatalog(context);
      const pkgPath = join(context.pkgDir, "package.json");
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      pkg.exports["./icons"].import = "./dist/icons/other.mjs";
      writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
      const manifest = buildManifest({ id: ID, packageDir: context.pkgDir });
      writeFileSync(join(context.pkgDir, "design-system.json"), serializeManifest(manifest));
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /package\.json exports\["\.\/icons"\] must be exactly \{"types":"\.\/dist\/icons\/index\.d\.ts","webpack":"\.\/dist\/icons\/client\.mjs","import":"\.\/dist\/icons\/index\.mjs","require":"\.\/dist\/icons\/index\.js"\}/,
  );
});

test("the stylesheet missing the icon catalog import is rejected", () => {
  const root = makeRepo({
    mutate: (context) => {
      addIconCatalog(context);
      const stylesPath = join(context.pkgDir, "src", "styles", "index.css");
      const styles = readFileSync(stylesPath, "utf8");
      writeFileSync(stylesPath, styles.replace('@import "../icons/icons.css";\n', ""), "utf8");
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /src\/styles\/index\.css must import "\.\.\/icons\/icons\.css"/,
  );
});

test("built icon artifacts matching the declared catalog pass", () => {
  const root = makeRepo({
    mutate: (context) => {
      addIconCatalog(context);
      writeIconArtifacts(context.pkgDir, ICON_NAMES);
    },
  });
  const result = run(root);
  assert.equal(result.ok, true, failureText(result));
});

test("built icon artifacts missing a declared export fail closed", () => {
  const root = makeRepo({
    mutate: (context) => {
      addIconCatalog(context);
      writeIconArtifacts(
        context.pkgDir,
        ICON_NAMES.filter((name) => name !== "LogOut"),
      );
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(failureText(result), /Entrypoint "\.\/icons" artifact .* Missing: LogOutIcon/);
});

test("extension docs and examples must exist before validation passes", () => {
  const root = makeRepo({
    mutate: ({ pkgDir }) => {
      addRevealEntrypoint({ pkgDir });
      rmSync(join(pkgDir, "docs", "reveal.md"));
      const sourcePath = join(pkgDir, "design-system.source.json");
      const source = JSON.parse(readFileSync(sourcePath, "utf8"));
      source.extensions.Reveal.docs = "./docs/other.md";
      writeFileSync(sourcePath, `${JSON.stringify(source, null, 2)}\n`, "utf8");
    },
  });
  const result = run(root);
  assert.equal(result.ok, false);
  assert.match(
    failureText(result),
    /Extension "Reveal" docs does not exist: \.\/docs\/other\.md\./,
  );
});
