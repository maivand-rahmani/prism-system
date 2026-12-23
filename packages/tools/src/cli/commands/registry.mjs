/**
 * `search` and `info`: explicit network, read-only registry access.
 *
 * The registry, catalog, and tarball backends are loaded lazily so help and
 * argument validation never touch the network.
 */

import { commandLine } from "../../outcome.mjs";
import { failUsage, finish, finishError, readArguments } from "../command.mjs";
import { infoHelpText, searchHelpText } from "../help.mjs";

function reportSearch(result) {
  const scopeLabel =
    result.query === ""
      ? "all published packages in the supported scope"
      : `query: ${JSON.stringify(result.query)}`;
  process.stdout.write(
    `Supported design systems (registry: ${result.registry}, ${scopeLabel}):\n\n`,
  );
  if (result.query === "" && result.source === "search") {
    process.stdout.write(
      "  Note: the complete scope index was unavailable, so ranked search was used.\n" +
        "  The ranked index may omit newly published packages.\n\n",
    );
  }
  if (result.results.length === 0) process.stdout.write("  (none found)\n");
  for (const entry of result.results) {
    const platform = entry.platform === "native" ? "  [React Native]" : "";
    process.stdout.write(`  ${entry.name}@${entry.version}${platform}\n`);
    if (entry.description) process.stdout.write(`    ${entry.description}\n`);
    if (entry.keywords.length > 0) {
      process.stdout.write(`    keywords: ${entry.keywords.join(", ")}\n`);
    }
  }
  process.stdout.write(`\n${result.results.length} result(s).\n`);
  for (const warning of result.warnings ?? []) process.stderr.write(`Warning: ${warning}\n`);
}

export async function runSearchCommand(argv) {
  const input = readArguments("search", argv, searchHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  const { searchDesignSystems } = await import("../../catalog.mjs");
  const { buildSearchResult } = await import("../../registry.mjs");
  let result;
  try {
    result = await searchDesignSystems({
      query: positionals,
      registry: options.registry,
      size: options.size,
    });
  } catch (error) {
    finishError("search", input, "Search failed", error);
    return;
  }
  finish(
    "search",
    input,
    { ok: true, ...buildSearchResult(result) },
    {
      nextSteps: result.results.slice(0, 1).map((entry) => ({
        label: "Inspect a system before installing it",
        command: commandLine("info", entry.name),
      })),
      report: () => reportSearch(result),
    },
  );
}

function reportInfo(result) {
  const write = (line) => process.stdout.write(`${line}\n`);
  write(`${result.package}@${result.version}`);
  write(`  name:      ${result.name}`);
  write(`  platform:  ${result.platform}`);
  if (result.platform === "web") {
    write(`  density:   ${result.design.density ?? "(unset)"}`);
    write(`  theme:     ${result.design.theme ?? "(unset)"}`);
    write(`  radius:    ${result.design.radius ?? "(unset)"}`);
  }
  if (result.design.keywords.length > 0) {
    write(`  keywords:  ${result.design.keywords.join(", ")}`);
  }
  write(`  components: ${result.availableComponents.join(", ") || "(none yet)"}`);
  if (result.availableExtensions.length === 0) return;
  write(`  extensions: ${result.availableExtensions.join(", ")}`);
  for (const extension of result.extensions) {
    write(`    ${extension.name} -> ${extension.importPath} (api v${extension.apiVersion})`);
  }
}

export async function runInfoCommand(argv) {
  const input = readArguments("info", argv, infoHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  if (positionals[0] === undefined) {
    failUsage("info", "info requires a package or system id.", input);
    return;
  }
  const { inspectDesignSystem } = await import("../../catalog.mjs");
  const { buildInfoResult } = await import("../../registry.mjs");
  let result;
  try {
    const info = await inspectDesignSystem({
      package: positionals[0],
      version: positionals[1],
      registry: options.registry,
    });
    result = buildInfoResult(info);
  } catch (error) {
    finishError("info", input, "Info failed", error);
    return;
  }
  finish(
    "info",
    input,
    { ok: true, ...result },
    {
      nextSteps: [
        {
          label: "Preview installing and connecting it",
          command: commandLine("use", result.package, result.version, "--cwd", ".", "--dry-run"),
        },
      ],
      report: () => reportInfo(result),
    },
  );
}
