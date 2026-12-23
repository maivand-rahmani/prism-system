/**
 * `components`, `tokens`, `icons`, `check`, and `setup-tailwind`:
 * offline catalog reads plus the single offline health report and the one
 * explicit CSS writer.
 *
 * Every backend stays dynamically imported; only the explicitly named CSS file
 * is ever written, and only by `setup-tailwind` in write mode.
 */

import { commandLine } from "../../outcome.mjs";
import { failUsage, finish, finishError, readArguments } from "../command.mjs";
import {
  checkHelpText,
  componentsHelpText,
  iconsHelpText,
  setupTailwindHelpText,
  tokensHelpText,
} from "../help.mjs";
import {
  compatibilityLines,
  runComponentsCheckCommand,
  runComponentsCreateCommand,
} from "./project.mjs";

function requirementLines(requirements) {
  return requirements.map(
    (requirement) =>
      `  ${requirement.name}  [${requirement.kind}] ${requirement.range}` +
      `${requirement.optional ? " optional" : ""}`,
  );
}

/** One line that says what the filter kept, or nothing without a filter. */
function filterLines(filter) {
  if (filter === undefined) return [];
  const terms = [
    ...(filter.search ? [`search ${JSON.stringify(filter.search)}`] : []),
    ...(filter.available ? ["available only"] : []),
  ];
  return [`  filter: ${terms.join(", ")}; ${filter.matched} match(es)`];
}

/** What the contract expects of a component on the platform of the catalog. */
function expectationLabel(component) {
  if (component.required) return "required";
  return component.optional ? "optional" : "not a native component";
}

/** One requested component, extension, or project component, without the rest. */
function reportRequestedComponent(result) {
  const requested = result.requested;
  const lines = [`${result.package}@${result.version}`];
  if (requested.kind === "project") {
    lines.push(
      `Requested ${requested.name}: added by ${requested.source ?? "this project"} (${requested.id}), ` +
        `${requested.status}, ${requested.available ? "ready" : "not ready"}`,
      `  ${requested.summary}`,
      ...Object.entries(requested.platforms).map(
        ([platform, target]) =>
          `  ${`${platform}:`.padEnd(9)} import { ${requested.name} } from "${target.import}";`,
      ),
      `  variants: ${requested.variants.join(", ") || "(none)"}`,
      `  sizes:    ${requested.sizes.join(", ") || "(none)"}`,
      `  docs:     ${requested.docs}`,
      ...compatibilityLines(requested).map((line) => `  ${line}`),
    );
    return `${lines.join("\n")}\n`;
  }
  if (requested.kind === "extension") {
    lines.push(
      `Requested ${requested.name}: extension → ${requested.importPath} (api v${requested.apiVersion})`,
      ...requirementLines(requested.requirements),
    );
    return `${lines.join("\n")}\n`;
  }
  lines.push(
    `Requested ${requested.name}: ${expectationLabel(requested)}, ` +
      `${requested.available ? "available" : "unavailable"}`,
  );
  if (requested.note !== undefined) lines.push(`  on native: ${requested.note}`);
  if (requested.available) {
    lines.push(
      `  import:   import { ${requested.name} } from "${result.package}";`,
      `  variants: ${requested.variants.join(", ") || "(none)"}`,
      `  sizes:    ${requested.sizes.join(", ") || "(none)"}`,
      `  members:  ${requested.members.join(", ") || "(none)"}`,
      `  example:  ${result.showcase.route}`,
    );
    if (result.platform === "native") {
      lines.push(`  verified: ${requested.verified.join(", ") || "(nothing recorded)"}`);
    }
  } else {
    lines.push("  This system does not ship it; do not import it or write a replacement for it.");
  }
  return `${lines.join("\n")}\n`;
}

function reportComponentCatalog(result) {
  const lines = [
    `${result.package}@${result.version} — component catalog (contract version ${result.contractVersion})`,
    `  showcase: ${result.showcase.route}`,
    `  ${result.counts.required} required, ${result.counts.optional} optional; ` +
      `${result.counts.available} available, ${result.counts.unavailable} unavailable`,
    "  capability categories:",
  ];
  for (const [category, entry] of Object.entries(result.capabilities.categories)) {
    const total = entry.required.length + entry.optional.length;
    lines.push(
      `    ${category}: ${entry.available.length}/${total} available` +
        (entry.unavailable.length > 0 ? `; unavailable: ${entry.unavailable.join(", ")}` : ""),
    );
  }
  lines.push(...filterLines(result.filter), "");
  for (const component of result.components) {
    const kind = expectationLabel(component);
    const state = component.available ? "available" : "unavailable";
    lines.push(`  ${component.name}  [${kind}] ${state}`);
  }
  if (result.extensions.length > 0) {
    lines.push("");
    lines.push(`  custom extensions (${result.extensions.length}):`);
    for (const extension of result.extensions) {
      const effect = extension.effects
        ? ` effects: ${extension.effects.features.join("+")}/${extension.effects.rendering}`
        : " effects: undeclared";
      lines.push(`    ${extension.name}  api v${extension.apiVersion}  ${extension.importPath}`);
      lines.push(`      ${extension.requirements.length} requirement(s)${effect}`);
    }
  }
  if (result.project.components.length > 0) {
    lines.push("", `  added by this project (${result.project.components.length}):`);
    for (const component of result.project.components) {
      lines.push(
        `    ${component.name}  [${component.status}] ${component.available ? "ready" : "not ready"}` +
          `  ${component.importPath ?? `no ${result.platform} implementation`}`,
      );
    }
  }
  for (const problem of result.project.problems) lines.push("", `  Warning: ${problem}`);
  lines.push("");
  return lines.join("\n");
}

/** Apply `--search`/`--available` only when asked, so plain JSON is unchanged. */
async function filterCatalog(filterName, catalog, { search, available }) {
  if (search === undefined && !available) return catalog;
  const filters = await import("../../catalog-query.mjs");
  return filters[filterName](catalog, { search: search ?? "", available });
}

const COMPONENT_SUBCOMMANDS = {
  create: runComponentsCreateCommand,
  check: runComponentsCheckCommand,
};

export async function runComponentsCommand(argv) {
  // Component names are PascalCase, so a lower-case word can only be a subcommand.
  const [subcommand, ...rest] = argv;
  if (Object.hasOwn(COMPONENT_SUBCOMMANDS, subcommand ?? "")) {
    await COMPONENT_SUBCOMMANDS[subcommand](rest);
    return;
  }
  const input = readArguments("components", argv, componentsHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  let result;
  try {
    const { listDesignSystemComponents } = await import("../../components.mjs");
    const catalog = listDesignSystemComponents({
      cwd: options.cwd,
      name: positionals[0],
      platform: options.platform,
    });
    result = await filterCatalog("filterComponentCatalog", catalog, options);
  } catch (error) {
    finishError("components", input, "Component catalog failed", error);
    return;
  }
  finish("components", input, result, {
    report: () =>
      process.stdout.write(
        result.requested ? reportRequestedComponent(result) : `${reportComponentCatalog(result)}\n`,
      ),
  });
}

function reportTokenCatalog(result) {
  const lines = [
    `${result.package}@${result.version} — token catalog (contract version ${result.contractVersion})`,
  ];
  if (result.prefixes === null) {
    lines.push("  const { colors, tokens } = usePrismTheme();  // @prism-system/native-core");
  } else {
    lines.push(`  css prefix:      ${result.prefixes.css}`);
    lines.push(`  tailwind prefix: ${result.prefixes.tailwind}`);
  }
  lines.push(`  ${result.counts.groups} group(s), ${result.counts.tokens} token(s)`);
  lines.push(...filterLines(result.filter), "");
  const groups = result.requested
    ? result.groups.filter((entry) => entry.group === result.requested.group)
    : result.groups;
  for (const group of groups) {
    lines.push(`  ${group.group} (${group.tokens.length})`);
    for (const token of group.tokens) {
      if (token.native !== undefined) {
        lines.push(`    ${token.name}${token.theme ? ` (${token.theme})` : ""}  ${token.native}`);
        continue;
      }
      const mapped = token.tailwind
        ? (token.tailwind.utility ?? token.tailwind.variant ?? "(bridge variable)")
        : "(none)";
      lines.push(`    ${token.name}  css: ${token.cssVariable}  tailwind: ${mapped}`);
    }
  }
  if (result.requested) {
    lines.push("");
    lines.push(
      `Requested group ${result.requested.group}: ${result.requested.tokens.length} token(s)`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

export async function runTokensCommand(argv) {
  const input = readArguments("tokens", argv, tokensHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  let result;
  try {
    const { listDesignSystemTokens } = await import("../../tokens.mjs");
    const catalog = listDesignSystemTokens({
      cwd: options.cwd,
      group: positionals[0],
      platform: options.platform,
    });
    result = await filterCatalog("filterTokenCatalog", catalog, options);
  } catch (error) {
    finishError("tokens", input, "Token catalog failed", error);
    return;
  }
  finish("tokens", input, result, {
    report: () => process.stdout.write(`${reportTokenCatalog(result)}\n`),
  });
}

/** One requested icon with everything needed to import it. */
function reportRequestedIcon(result) {
  const requested = result.requested;
  const reasons = {
    "no-icon-catalog": " (this system declares no icon catalog)",
    "not-declared": " (known canonical name, but this system does not publish it)",
  };
  const lines = [
    `${result.package}@${result.version}`,
    `Requested ${requested.name}: ${requested.available ? "available" : "unavailable"}` +
      (reasons[requested.reason] ?? ""),
  ];
  if (requested.available) {
    lines.push(
      `  export: ${requested.exportName}`,
      `  import: ${requested.importStatement}`,
      ...requirementLines(requested.requirements),
    );
  }
  return `${lines.join("\n")}\n`;
}

function reportIconCatalog(result) {
  const lines = [
    `${result.package}@${result.version} — icon catalog (contract version ${result.contractVersion})`,
  ];
  if (!result.supported) {
    lines.push(
      "  no icon catalog declared; absence means unavailable " +
        `(0 available, ${result.counts.unavailable} canonical names undefined by this system)`,
      "",
    );
    return lines.join("\n");
  }
  lines.push(
    `  entrypoint: ${result.entrypoint} → ${result.importPath}`,
    `  ${result.counts.available} available, ${result.counts.unavailable} unavailable ` +
      `of ${result.counts.total} canonical icons`,
    ...filterLines(result.filter),
    "",
  );
  for (const [category, entry] of Object.entries(result.categories)) {
    const shown = result.icons.filter((icon) => icon.category === category && icon.available);
    if (shown.length === 0) continue;
    lines.push(`  ${category} (${entry.available.length}/${entry.names.length})`);
    for (const icon of shown) lines.push(`    ${icon.name}  ${icon.exportName}`);
  }
  if (result.unavailable.length > 0 && result.filter === undefined) {
    lines.push("", `  unavailable: ${result.unavailable.join(", ")}`);
  }
  const requirements = result.icons.find((icon) => icon.available)?.requirements ?? [];
  if (requirements.length > 0) {
    lines.push("", "  entrypoint requirements:");
    lines.push(...requirementLines(requirements).map((line) => `  ${line}`));
  }
  lines.push("");
  return lines.join("\n");
}

export async function runIconsCommand(argv) {
  const input = readArguments("icons", argv, iconsHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  let result;
  try {
    const { listDesignSystemIcons } = await import("../../icons.mjs");
    const catalog = listDesignSystemIcons({
      cwd: options.cwd,
      name: positionals[0],
      platform: options.platform,
    });
    result = await filterCatalog("filterIconCatalog", catalog, options);
  } catch (error) {
    finishError("icons", input, "Icon catalog failed", error);
    return;
  }
  finish("icons", input, result, {
    report: () =>
      process.stdout.write(
        result.requested ? reportRequestedIcon(result) : `${reportIconCatalog(result)}\n`,
      ),
  });
}

function reportCheck(result) {
  const lines = [result.summary, ""];
  for (const check of result.checks) {
    lines.push(`  [${check.status}] ${check.label}: ${check.detail}`);
  }
  lines.push("");
  return lines.join("\n");
}

export async function runCheckCommand(argv) {
  const input = readArguments("check", argv, checkHelpText);
  if (input === null) return;
  const { options } = input;
  let result;
  try {
    const { checkDesignSystem } = await import("../../check.mjs");
    result = checkDesignSystem({ cwd: options.cwd, cssPath: options.css, entry: options.entry });
  } catch (error) {
    finishError("check", input, "Check failed", error);
    return;
  }
  finish("check", input, result, {
    message: result.checks.find((check) => check.required && check.status === "failed")?.detail,
    report: () => {
      process.stdout.write(reportCheck(result));
      process.stdout.write(result.ok ? "Check passed.\n" : "Check failed.\n");
    },
  });
}

/** `--dry-run`/`--check`/write reports for one planned CSS file. */
function reportTailwindSetup(result, { mode, pending }) {
  if (!result.ok) {
    process.stdout.write("Tailwind setup failed\n\n");
    for (const failure of result.failures) process.stdout.write(`  ${failure}\n`);
    return;
  }
  const cssPath = result.plan.cssPath;
  if (mode === "check") {
    process.stdout.write(
      pending
        ? `Tailwind setup check failed: CSS imports need adding or reordering in ` +
            `${cssPath} (this check changed nothing).\n`
        : `Tailwind setup check passed: ${cssPath} already loads the required imports.\n`,
    );
    return;
  }
  if (mode === "dry-run") {
    process.stdout.write(
      pending
        ? `Tailwind setup dry run: CSS imports need adding or reordering in ` +
            `${cssPath}; a --check would fail and exit non-zero.\n`
        : `Tailwind setup dry run: no changes needed; ${cssPath} already ` +
            "loads the required imports.\n",
    );
    process.stdout.write("Dry run: nothing was written (preview only; exit 0).\n");
    return;
  }
  process.stdout.write(
    result.changed
      ? `Updated ${cssPath} to load the required imports.\n`
      : `No changes needed; ${cssPath} already loads the required imports.\n`,
  );
}

export async function runSetupTailwindCommand(argv) {
  const input = readArguments("setup-tailwind", argv, setupTailwindHelpText);
  if (input === null) return;
  const { options } = input;
  if (options.check && options.dryRun) {
    failUsage("setup-tailwind", "--check and --dry-run are mutually exclusive.", input);
    return;
  }
  const mode = options.check ? "check" : options.dryRun ? "dry-run" : "write";
  const { setupTailwind } = await import("../../tailwind-setup.mjs");
  const result = setupTailwind({
    cwd: options.cwd,
    cssPath: options.css,
    dryRun: mode !== "write",
  });
  // `--check` passes iff the planner would change nothing; a plain `--dry-run`
  // is only a preview and never fails on pending changes; the dry run itself
  // never writes, so `result.changed` is always false.
  const pending = result.ok && (result.plan?.changed === true || result.changes.length > 0);
  finish(
    "setup-tailwind",
    input,
    { mode, ...result },
    {
      ...(mode === "check" && pending
        ? {
            code: "failed",
            message: "CSS imports need adding or reordering.",
            nextSteps: [
              {
                label: "Write the managed imports",
                command: commandLine("setup-tailwind", "--cwd", options.cwd, "--css", options.css),
              },
            ],
          }
        : {}),
      report: () => reportTailwindSetup(result, { mode, pending }),
    },
  );
}
