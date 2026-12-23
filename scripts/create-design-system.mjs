#!/usr/bin/env node
/**
 * create-design-system.mjs
 *
 * Deterministic design-system package generator. Renders
 * `templates/design-system/**` into `packages/<id>` and, for React Native,
 * `templates/design-system-native/**` into `packages/<id>-native`, preserves the
 * normalized design brief, and registers the new system in
 * `config/design-systems.json`. Both packages get their tokens from the one
 * `tokens.source.json` of the web package.
 *
 * The generated package's contract comes from the canonical template
 * and its package-owned `design-system.source.json`; the generator never
 * hardcodes or relabels it, so a generated package always declares the current
 * numeric `contractVersion: 4`.
 *
 * Creative decisions belong to the agent; every repetitive engineering step
 * (ids, names, paths, placeholders, registration, rollback) is deterministic.
 *
 * CLI: pnpm ds:create <id> [--platforms web,native] [--name <display name>]
 *      [--brief <path>] [--tokens <path>] [--output <root>] [--dry-run]
 *      [--no-register]
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  MANIFEST_RELATIVE_PATH,
  PACKAGE_DIRECTORY,
  assertSystemId,
  assertWithin,
  readJsonFile,
  registerDesignSystem,
  repoRoot,
  toDisplayName,
  toPackageName,
  toSystemClass,
  toTokensExport,
  toUiClass,
} from "./register-design-system.mjs";
import {
  DESIGN_SYSTEM_BRIEF_FILENAME,
  DESIGN_SYSTEM_MANIFEST_FILENAME,
  checkDesignSystemManifest,
  writeDesignSystemManifest,
} from "./design-system-manifest.mjs";
import { NATIVE_PACKAGE_SUFFIX } from "./native-design-system-manifest.mjs";

import { PLATFORMS } from "../packages/contract/src/platforms.js";
import {
  TOKENS_SOURCE_FILENAME,
  parseTokenSource,
} from "../packages/contract/src/tokens/source.js";

/** The template of each platform's package, in the order the packages are made. */
const TEMPLATES = Object.freeze({
  web: join("templates", "design-system"),
  native: join("templates", "design-system-native"),
});
const TEMPLATE_SUFFIX = ".template";
const DESIGN_BRIEF_FILENAME = DESIGN_SYSTEM_BRIEF_FILENAME;

const PLACEHOLDER_PATTERN = /\{\{([A-Z_][A-Z0-9_]*)\}\}/g;
const ALLOWED_PLACEHOLDERS = Object.freeze([
  "SYSTEM_ID",
  "PACKAGE_NAME",
  "SYSTEM_NAME",
  "SYSTEM_CLASS",
  "TOKENS_EXPORT",
  "NATIVE_PACKAGE_NAME",
  "NATIVE_TOKENS_EXPORT",
  "BRIEF_SUMMARY",
  "VISUAL_DIRECTION",
  "AVOID_LIST",
]);

const DEFAULT_VISUAL_DIRECTION = "restrained, systematic, accessible";
const DEFAULT_AVOID_LIST = "arbitrary colors, oversized radii, inconsistent spacing";

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/* -------------------------------------------------------------------------- */
/* Design brief                                                               */
/* -------------------------------------------------------------------------- */

function asString(value, label) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") {
    throw new Error(`Design brief field "${label}" must be a string.`);
  }
  return value.trim();
}

function asStringArray(value, label) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new Error(`Design brief field "${label}" must be an array of strings.`);
  }
  return value
    .map((item, index) => {
      if (typeof item !== "string") {
        throw new Error(`Design brief field "${label}[${index}]" must be a string.`);
      }
      return item.trim();
    })
    .filter((item) => item.length > 0);
}

function asPlainObject(value, label) {
  if (value === undefined || value === null) return {};
  if (!isPlainObject(value)) {
    throw new Error(`Design brief field "${label}" must be an object.`);
  }
  return { ...value };
}

/** Normalize a brief with safe defaults while preserving unknown extra fields. */
export function normalizeBrief(raw, fallbackName) {
  if (raw !== undefined && raw !== null && !isPlainObject(raw)) {
    throw new Error("Design brief must be a JSON object.");
  }
  const source = raw ?? {};
  const brief = { ...source };
  brief.project = asString(source.project, "project") || fallbackName;
  brief.product = asString(source.product, "product");
  brief.direction = asStringArray(source.direction, "direction");
  brief.references = asStringArray(source.references, "references");
  brief.foundations = asPlainObject(source.foundations, "foundations");
  brief.components = asStringArray(source.components, "components");
  brief.avoid = asStringArray(source.avoid, "avoid");
  return brief;
}

/** Recursively sort object keys so equivalent briefs serialize identically. */
function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (isPlainObject(value)) {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortKeysDeep(value[key]);
    }
    return sorted;
  }
  return value;
}

function readBrief(briefPath) {
  if (!briefPath) return null;
  const resolvedPath = resolve(briefPath);
  if (!existsSync(resolvedPath)) {
    throw new Error(`Design brief not found: ${resolvedPath}`);
  }
  try {
    return readJsonFile(resolvedPath);
  } catch (error) {
    throw new Error(`Invalid JSON in design brief ${resolvedPath}: ${error.message}`);
  }
}

function briefPlaceholders(brief) {
  const summary = brief.product
    ? `${brief.project} — ${brief.product}`
    : `${brief.project} design system`;
  return {
    BRIEF_SUMMARY: summary,
    VISUAL_DIRECTION:
      brief.direction.length > 0 ? brief.direction.join(", ") : DEFAULT_VISUAL_DIRECTION,
    AVOID_LIST: brief.avoid.length > 0 ? brief.avoid.join(", ") : DEFAULT_AVOID_LIST,
  };
}

/* -------------------------------------------------------------------------- */
/* Templates                                                                  */
/* -------------------------------------------------------------------------- */

function resolveTemplateRoot(outputRoot, platform) {
  const template = TEMPLATES[platform];
  const candidates = [join(outputRoot, template), join(repoRoot(), template)];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return resolve(candidate);
  }
  throw new Error(
    `Template directory not found. Expected ${join(repoRoot(), template)} ` +
      `(or ${join(outputRoot, template)} when using --output).`,
  );
}

function collectTemplateFiles(templateRoot) {
  const resolvedRoot = resolve(templateRoot);
  const files = [];
  const walk = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      assertWithin(resolvedRoot, fullPath, "Template path");
      if (entry.isSymbolicLink()) {
        throw new Error(
          `Template contains a symbolic link (${fullPath}); symbolic links are not allowed.`,
        );
      }
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith(TEMPLATE_SUFFIX)) continue;

      const relativePath = relative(resolvedRoot, fullPath).split("\\").join("/");
      const outputRelative = relativePath.slice(0, -TEMPLATE_SUFFIX.length);
      if (
        outputRelative.length === 0 ||
        outputRelative.startsWith("..") ||
        isAbsolute(outputRelative)
      ) {
        throw new Error(`Template path is not renderable: ${relativePath}.`);
      }
      files.push({ templatePath: fullPath, relative: relativePath, outputRelative });
    }
  };
  walk(resolvedRoot);
  return files;
}

const STRING_LITERAL_EXTENSIONS = Object.freeze([
  ".json",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
]);

function templateExtension(outputRelative) {
  const base = outputRelative.split("/").pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot === -1 ? "" : base.slice(dot).toLowerCase();
}

/** True when a placeholder sits inside a JSON or JS/TS string literal. */
function isStringLiteralContext(outputRelative) {
  return STRING_LITERAL_EXTENSIONS.includes(templateExtension(outputRelative));
}

/**
 * Escape a value so it stays inside an existing JSON/JS string literal. Quotes
 * and backslashes are escaped in place; surrounding quotes are never added.
 */
function encodeStringLiteral(value) {
  let encoded = "";
  for (const char of value) {
    const code = char.codePointAt(0);
    if (char === '"') encoded += '\\"';
    else if (char === "\\") encoded += "\\\\";
    else if (char === "\n") encoded += "\\n";
    else if (char === "\r") encoded += "\\r";
    else if (char === "\t") encoded += "\\t";
    else if (char === "\b") encoded += "\\b";
    else if (char === "\f") encoded += "\\f";
    else if (code < 0x20) encoded += `\\u${code.toString(16).padStart(4, "0")}`;
    else encoded += char;
  }
  return encoded;
}

/**
 * Flatten a value for Markdown/text templates so embedded line breaks or
 * control characters cannot restructure the document.
 */
function encodeText(value) {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
}

/** Encode a placeholder value according to the rendered file's context. */
function encodePlaceholder(value, outputRelative) {
  return isStringLiteralContext(outputRelative) ? encodeStringLiteral(value) : encodeText(value);
}

/**
 * What a broken placeholder looks like. In code `{{` also opens an object inside
 * JSX, so there only a name in capitals counts as a mistake.
 */
const MALFORMED = /\{\{/;
const MALFORMED_IN_CODE = /\{\{\s*[A-Z][A-Z0-9_]*\b/;

function renderTemplate(content, values, file) {
  // Inspect the template (not the rendered output) so a free-text value that
  // happens to contain `{{` is never mistaken for an unreplaced placeholder.
  const withoutValidPlaceholders = content.replace(PLACEHOLDER_PATTERN, "");
  const malformed = /\.tsx?$/.test(file.outputRelative) ? MALFORMED_IN_CODE : MALFORMED;
  if (malformed.test(withoutValidPlaceholders)) {
    throw new Error(
      `Unreplaced or malformed placeholder in ${file.relative}. Allowed placeholders: ${ALLOWED_PLACEHOLDERS.join(", ")}.`,
    );
  }
  return content.replace(PLACEHOLDER_PATTERN, (match, token) => {
    if (!Object.prototype.hasOwnProperty.call(values, token)) {
      throw new Error(
        `Unknown placeholder ${match} in ${file.relative}. Allowed placeholders: ${ALLOWED_PLACEHOLDERS.join(", ")}.`,
      );
    }
    return encodePlaceholder(values[token], file.outputRelative);
  });
}

/** Read a token source, for example a Studio export, through the shared validator. */
function readTokens(tokensPath) {
  if (tokensPath === undefined) return undefined;
  const resolvedPath = resolve(tokensPath);
  let raw;
  try {
    raw = JSON.parse(readFileSync(resolvedPath, "utf8"));
  } catch (error) {
    throw new Error(`Cannot read token source ${resolvedPath}: ${error.message}`);
  }
  return parseTokenSource(raw);
}

/* -------------------------------------------------------------------------- */
/* Package creation                                                           */
/* -------------------------------------------------------------------------- */

/** `pulseTokens` -> `pulseNativeTokens` */
const toNativeTokensExport = (id) => toTokensExport(id).replace(/Tokens$/, "NativeTokens");

function placeholderValues({ id, displayName, brief }) {
  return {
    SYSTEM_ID: id,
    PACKAGE_NAME: toPackageName(id),
    SYSTEM_NAME: displayName,
    SYSTEM_CLASS: toSystemClass(id),
    TOKENS_EXPORT: toTokensExport(id),
    NATIVE_PACKAGE_NAME: toPackageName(`${id}${NATIVE_PACKAGE_SUFFIX}`),
    NATIVE_TOKENS_EXPORT: toNativeTokensExport(id),
    ...briefPlaceholders(brief),
  };
}

/**
 * Names of different lengths move line breaks, so a rendered file is formatted with
 * the repository's settings; `pnpm format:check` then passes for a new system.
 */
async function writeFormatted(path, content) {
  const module = await import("prettier");
  const prettier = module.default ?? module;
  const config = await prettier.resolveConfig(join(repoRoot(), "package.json"));
  const { inferredParser } = await prettier.getFileInfo(path);
  const formatted = inferredParser
    ? await prettier.format(content, { ...config, filepath: path })
    : content;
  writeFileSync(path, formatted, "utf8");
}

async function renderFiles({ templateFiles, values, directory }) {
  for (const file of templateFiles) {
    const rendered = renderTemplate(readFileSync(file.templatePath, "utf8"), values, file);
    const outputPath = assertWithin(
      directory,
      join(directory, file.outputRelative),
      `Output path for ${file.relative}`,
    );
    mkdirSync(dirname(outputPath), { recursive: true });
    await writeFormatted(outputPath, rendered);
  }
}

/** The packages to make, each with its final directory, template files, and planned output. */
function planPackages({ id, platforms, outputRoot }) {
  const packagesDir = join(outputRoot, PACKAGE_DIRECTORY);
  return platforms.map((platform) => {
    const name = platform === "native" ? `${id}${NATIVE_PACKAGE_SUFFIX}` : id;
    const packageDir = assertWithin(
      packagesDir,
      join(packagesDir, name),
      `Package path for "${name}"`,
    );
    const templateFiles = collectTemplateFiles(resolveTemplateRoot(outputRoot, platform));
    const rendered = templateFiles.map((file) => file.outputRelative);
    const generated =
      platform === "native"
        ? [DESIGN_SYSTEM_MANIFEST_FILENAME, "src/tokens/index.ts", "src/version.ts"]
        : [DESIGN_BRIEF_FILENAME, DESIGN_SYSTEM_MANIFEST_FILENAME];
    return {
      platform,
      packageName: toPackageName(name),
      packageDir,
      templateFiles,
      planned: [...new Set([...rendered, ...generated])].sort(),
      existed: existsSync(packageDir),
    };
  });
}

/**
 * Create the web package and, when asked for, the native one next to it.
 *
 * Everything is rendered and generated in temporary siblings first. The native
 * directory has the web one's name plus a suffix there too, which is how the
 * manifest step finds it, so one run writes both platforms or nothing.
 */
async function createPackages({ id, packages, values, brief, tokens, outputRoot }) {
  const packagesDir = join(outputRoot, PACKAGE_DIRECTORY);
  mkdirSync(packagesDir, { recursive: true });
  const tempWeb = join(packagesDir, `.${id}.tmp-${process.pid}-${Date.now()}`);
  const tempOf = ({ platform }) =>
    platform === "native" ? `${tempWeb}${NATIVE_PACKAGE_SUFFIX}` : tempWeb;
  const promoted = [];
  try {
    for (const entry of packages) {
      const directory = tempOf(entry);
      mkdirSync(directory, { recursive: true });
      await renderFiles({ templateFiles: entry.templateFiles, values, directory });
    }
    const briefPath = join(tempWeb, DESIGN_BRIEF_FILENAME);
    if (!existsSync(briefPath)) {
      await writeFormatted(briefPath, JSON.stringify(sortKeysDeep(brief)));
    }
    // Given tokens replace the template's; the manifest step below renders the
    // artifacts of both platforms from whichever source is in place.
    if (tokens) {
      writeFileSync(
        join(tempWeb, TOKENS_SOURCE_FILENAME),
        `${JSON.stringify(tokens, null, 2)}\n`,
        "utf8",
      );
    }
    // The generated manifest stamps the authoritative package.json version and
    // the package-owned design-system.source.json descriptor. It is written
    // before the temporary directories are promoted to the package directories.
    await writeDesignSystemManifest({ id, packageDir: tempWeb });
    for (const entry of packages) {
      renameSync(tempOf(entry), entry.packageDir);
      promoted.push(entry.packageDir);
    }
  } catch (error) {
    for (const directory of [...packages.map(tempOf), ...promoted]) {
      rmSync(directory, { recursive: true, force: true });
    }
    throw error;
  }
}

/** Add the native package to a system that already has its web package. */
async function addNativePackage({ id, entry, values, outputRoot }) {
  const webDir = join(outputRoot, PACKAGE_DIRECTORY, id);
  // The step below rewrites the web artifacts too, so they must already be current:
  // adding a platform must not carry an unrelated change into the web package.
  const { ok, failures } = checkDesignSystemManifest({ id, packageDir: webDir });
  if (!ok) throw new Error(`The web package of "${id}" is not up to date.\n${failures.join("\n")}`);
  try {
    mkdirSync(entry.packageDir, { recursive: true });
    await renderFiles({ templateFiles: entry.templateFiles, values, directory: entry.packageDir });
    await writeDesignSystemManifest({ id, packageDir: webDir });
  } catch (error) {
    rmSync(entry.packageDir, { recursive: true, force: true });
    throw error;
  }
}

/** Name and brief of a system that already has its web package. */
function readExistingSystem({ id, outputRoot }) {
  const webDir = join(outputRoot, PACKAGE_DIRECTORY, id);
  const packageJsonPath = join(webDir, "package.json");
  if (!existsSync(packageJsonPath)) {
    throw new Error(
      `"--platforms native" adds React Native to an existing system, and ${PACKAGE_DIRECTORY}/${id} ` +
        `does not exist. Use "--platforms web,native" to create both.`,
    );
  }
  const displayName = readJsonFile(packageJsonPath).prismSystem?.name ?? toDisplayName(id);
  const briefPath = join(webDir, DESIGN_BRIEF_FILENAME);
  const brief = existsSync(briefPath) ? readJsonFile(briefPath) : null;
  return { displayName, brief: normalizeBrief(brief, displayName) };
}

/* -------------------------------------------------------------------------- */
/* CLI                                                                        */
/* -------------------------------------------------------------------------- */

export function helpText() {
  return [
    "Usage: pnpm ds:create <id> [options]",
    "",
    "Create a design system from the templates and register it: a web package from",
    "templates/design-system and, for React Native, packages/<id>-native from",
    "templates/design-system-native. Both share the web package's tokens.source.json.",
    "",
    "Arguments:",
    "  <id>                   Lower-kebab-case system id (e.g. pulse).",
    "",
    "Options:",
    "  --platforms <list>     web (default), web,native for both, or native to add React",
    "                         Native to a system that has only a web package.",
    '  --name <name>          Display name (default: brief "project", else title-cased id).',
    "  --brief <path>         Path to a JSON design brief.",
    "  --tokens <path>        Start from this tokens.source.json (e.g. a Studio export).",
    "  --output <root>        Root for packages/ and config/ output (default: repo root).",
    "  --dry-run              List planned files without writing anything.",
    "  --no-register          Skip updating config/design-systems.json.",
    "  -h, --help             Show this help.",
    "",
    "Template files ending in .template are rendered and the suffix is stripped.",
    "Allowed placeholders:",
    `  ${ALLOWED_PLACEHOLDERS.map((name) => `{{${name}}}`).join(", ")}.`,
    `The generator writes ${DESIGN_BRIEF_FILENAME} only when the template does not render it.`,
    `It always writes the generated ${DESIGN_SYSTEM_MANIFEST_FILENAME} manifests and tokens`,
    "from design-system.source.json, tokens.source.json, and package.json.",
    "",
  ].join("\n");
}

/** `web,native` as an ordered list of known platforms. */
function parsePlatforms(value) {
  const names = value.split(",").map((name) => name.trim());
  const unknown = names.filter((name) => !PLATFORMS.includes(name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown platform "${unknown.join(", ")}". Use ${PLATFORMS.join(", ")}, or ${PLATFORMS.join(",")}.`,
    );
  }
  return PLATFORMS.filter((name) => names.includes(name));
}

function parseArgs(argv) {
  const options = {
    id: undefined,
    platforms: ["web"],
    name: undefined,
    brief: undefined,
    tokens: undefined,
    output: undefined,
    dryRun: false,
    noRegister: false,
    help: false,
  };
  const positionals = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }
    if (arg === "--no-register") {
      options.noRegister = true;
      continue;
    }
    if (arg.startsWith("--")) {
      const equals = arg.indexOf("=");
      const key = equals === -1 ? arg.slice(2) : arg.slice(2, equals);
      let value;
      if (equals !== -1) {
        value = arg.slice(equals + 1);
      } else {
        value = argv[index + 1];
        if (value === undefined || value.startsWith("--")) {
          throw new Error(`Option --${key} requires a value.`);
        }
        index += 1;
      }
      if (key === "platforms") options.platforms = parsePlatforms(value);
      else if (key === "name") options.name = value;
      else if (key === "brief") options.brief = value;
      else if (key === "tokens") options.tokens = value;
      else if (key === "output") options.output = value;
      else throw new Error(`Unknown option: --${key}`);
      continue;
    }
    positionals.push(arg);
  }
  if (positionals.length > 1) {
    throw new Error(`Expected a single <id>, received: ${positionals.join(", ")}.`);
  }
  options.id = positionals[0];
  return options;
}

function toPosixRelative(from, to) {
  return relative(from, to).split("\\").join("/");
}

/** Name, brief, and tokens of a system that does not exist yet. */
function readNewSystemInputs({ id, options }) {
  const rawBrief = readBrief(options.brief);
  const briefProject =
    isPlainObject(rawBrief) && typeof rawBrief.project === "string" ? rawBrief.project.trim() : "";
  const nameOption = options.name === undefined ? undefined : options.name.trim();
  if (nameOption !== undefined && nameOption.length === 0) {
    throw new Error("--name must not be empty.");
  }
  const displayName = nameOption || briefProject || toDisplayName(id);
  return {
    displayName,
    brief: normalizeBrief(rawBrief, displayName),
    tokens: readTokens(options.tokens),
  };
}

/** The native package follows its web package, so nothing may be given twice. */
function readNativeOnlyInputs({ id, options, outputRoot }) {
  const given = ["name", "brief", "tokens"].filter((key) => options[key] !== undefined);
  if (given.length > 0) {
    throw new Error(
      `--${given.join(", --")} cannot be used with "--platforms native": the name, brief, and ` +
        `tokens come from ${PACKAGE_DIRECTORY}/${id}.`,
    );
  }
  return readExistingSystem({ id, outputRoot });
}

function reportDryRun({ id, packages, outputRoot, registers }) {
  for (const { packageName, packageDir, planned, existed } of packages) {
    process.stdout.write(`Dry run for "${id}" (${packageName})\n`);
    if (existed) {
      process.stdout.write(`  note: ${toPosixRelative(outputRoot, packageDir)} already exists\n`);
    }
    for (const file of planned) {
      process.stdout.write(`  ${toPosixRelative(outputRoot, join(packageDir, file))}\n`);
    }
  }
  process.stdout.write(
    registers
      ? "Dry run: no files written, would register in config/design-systems.json.\n"
      : "Dry run: no files written, registration skipped.\n",
  );
}

async function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }

  if (options.help) {
    process.stdout.write(helpText());
    return;
  }
  if (!options.id) {
    process.stderr.write(`Missing required <id>.\n\n${helpText()}`);
    process.exitCode = 1;
    return;
  }

  try {
    const id = assertSystemId(options.id);
    if (id.endsWith(NATIVE_PACKAGE_SUFFIX)) {
      const webId = id.slice(0, -NATIVE_PACKAGE_SUFFIX.length);
      throw new Error(
        `"${id}" is the name of a React Native package. Create both platforms of one system ` +
          `with "pnpm ds:create ${webId} --platforms web,native".`,
      );
    }
    const outputRoot = resolve(options.output ?? repoRoot());
    const { platforms } = options;
    const addsNative = !platforms.includes("web");
    const packages = planPackages({ id, platforms, outputRoot });
    const { displayName, brief, tokens } = addsNative
      ? readNativeOnlyInputs({ id, options, outputRoot })
      : readNewSystemInputs({ id, options });

    if (options.dryRun) {
      reportDryRun({ id, packages, outputRoot, registers: !options.noRegister });
      return;
    }

    const taken = packages.find(({ existed }) => existed);
    if (taken) {
      throw new Error(
        `Package directory already exists: ${taken.packageDir}. Remove it or choose another id.`,
      );
    }

    const values = placeholderValues({ id, displayName, brief });
    if (addsNative) await addNativePackage({ id, entry: packages[0], values, outputRoot });
    else await createPackages({ id, packages, values, brief, tokens, outputRoot });
    for (const { packageName, packageDir, planned } of packages) {
      process.stdout.write(
        `Created ${packageName} at ${toPosixRelative(outputRoot, packageDir)} ` +
          `(${planned.length} files).\n`,
      );
    }

    if (!options.noRegister) {
      try {
        const registration = await registerDesignSystem({
          id,
          root: outputRoot,
          manifestPath: join(outputRoot, MANIFEST_RELATIVE_PATH),
          entry: {
            name: displayName,
            uiClass: toUiClass(id),
            tokensExport: toTokensExport(id),
          },
        });
        process.stdout.write(
          `Registered ${registration.entry.packageName} as ${registration.action}.\n`,
        );
      } catch (error) {
        for (const { packageDir } of packages) rmSync(packageDir, { recursive: true, force: true });
        throw new Error(
          `Registration failed; removed generated package at ` +
            `${packages.map(({ packageDir }) => packageDir).join(", ")}.\n${error.message}`,
        );
      }
      process.stdout.write(`Next: pnpm install, then pnpm ds:check ${id}.\n`);
    }
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  await main(process.argv.slice(2));
}
