/**
 * `connect` and `config`: consumer configuration and contract wiring.
 *
 * Offline and configure-only: these commands write only the consumer
 * configuration field/file and the root `AGENTS.md` managed section.
 */

import {
  CONSUMER_CONFIG_LABEL,
  CONSUMER_DIRECTORY,
  LEGACY_CONSUMER_CONFIG_FILENAME,
  connectDesignSystem,
  normalizeConsumerLocation,
  readConsumerConfig,
  resolveConsumerRoot,
} from "../../consumer.mjs";
import { commandLine } from "../../outcome.mjs";
import { failUsage, finish, finishError, readArguments } from "../command.mjs";
import { CLI_NAME, configHelpText, connectHelpText } from "../help.mjs";

function reportConnectFailure(result) {
  const label = result.check
    ? "Consumer contract check failed"
    : result.dryRun
      ? "Consumer connect dry run failed"
      : "Consumer connect failed";
  process.stdout.write(`${label}\n\n`);
  for (const failure of result.failures) process.stdout.write(`  ${failure}\n`);
  process.stdout.write("\nNothing was installed or published.\n");
}

function reportMigrations(migrations, prefix) {
  if (!Array.isArray(migrations)) return;
  for (const migration of migrations) process.stdout.write(`${prefix}${migration}\n`);
}

function reportConnectSuccess(result) {
  const plan = result.plan;
  const label = `${plan.packageName}@${plan.version}`;
  if (result.check) {
    process.stdout.write(
      result.changed
        ? `Consumer contract is out of date for ${label} (run connect to update).\n`
        : `Consumer contract is up to date for ${label}.\n`,
    );
    reportMigrations(result.migrations, "  pending migration: ");
    return;
  }
  if (result.dryRun) {
    process.stdout.write(`Connect dry run for ${label} in ${plan.consumerRoot}\n\n`);
    if (result.changes.length === 0) {
      process.stdout.write("  no changes (already connected)\n");
    } else {
      for (const change of result.changes) {
        // A migration effect that removes a legacy file is a deletion, not a write.
        const effect = plan.files.find((file) => file.path === change.path);
        const verb = effect !== undefined && effect.after === null ? "would remove" : "would write";
        process.stdout.write(`  ${verb} ${change.kind}: ${change.path}\n`);
      }
    }
    reportMigrations(result.migrations, "  would migrate: ");
    process.stdout.write("\nDry run: nothing was written.\n");
    return;
  }
  process.stdout.write(
    result.changed
      ? `Connected ${label} in ${plan.consumerRoot}.\n`
      : `Already connected ${label} in ${plan.consumerRoot} (no changes).\n`,
  );
  reportMigrations(result.migrations, "  migration: ");
}

export function runConnectCommand(argv) {
  const input = readArguments("connect", argv, connectHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  const result = connectDesignSystem({
    cwd: options.cwd,
    package: positionals[0],
    strict: options.strict,
    check: options.check,
    dryRun: options.dryRun,
  });
  const outdated = result.ok && result.check && result.changed;
  finish("connect", input, result, {
    ...(outdated
      ? {
          code: "failed",
          message: "The consumer contract is out of date.",
          nextSteps: [
            {
              label: "Write the current contract",
              command: commandLine("connect", "--cwd", options.cwd),
            },
          ],
        }
      : {}),
    report: () => (result.ok ? reportConnectSuccess(result) : reportConnectFailure(result)),
  });
}

/** Human-readable label for one configuration location. */
function locationLabel(location) {
  return location === "design-system"
    ? `${CONSUMER_DIRECTORY}/${LEGACY_CONSUMER_CONFIG_FILENAME}`
    : CONSUMER_CONFIG_LABEL;
}

/**
 * Report which location currently holds the configuration. Read-only; used when
 * `config` is invoked with no target.
 */
function reportConfigLocation(result) {
  const { config } = result;
  if (config === null) {
    process.stdout.write(
      "No design system configuration found. " +
        `Run "${CLI_NAME} config package-json --cwd <root>" or connect the consumer first.\n`,
    );
    return;
  }
  const location = config.source === "extended-config" ? "design-system" : "package-json";
  process.stdout.write(
    `Configuration location: ${locationLabel(location)} ` +
      `(${config.package}@${config.version ?? "version not recorded"}).\n`,
  );
  if (config.source === "legacy-config") {
    process.stdout.write(
      `  legacy layout detected; run "${CLI_NAME} config package-json" to move it into ` +
        `${CONSUMER_CONFIG_LABEL}.\n`,
    );
  }
}

/**
 * The location that currently holds the configuration, derived from the
 * discovery source of a connect plan. A legacy file is still reported as
 * `package-json` because that is where `connect` will move it.
 */
function currentConfigLocation(plan) {
  return plan.source === "extended-config" ? "design-system" : "package-json";
}

function reportConfigSuccess(result) {
  const target = locationLabel(result.plan.location);
  const label = `${result.plan.packageName}@${result.plan.version}`;
  const atTarget = currentConfigLocation(result.plan) === result.plan.location;
  if (result.check) {
    // `config --check` answers one question: is the configuration stored where
    // the target says it should be? Unrelated contract drift is `connect --check`.
    if (atTarget) {
      process.stdout.write(`Configuration is stored in ${target} for ${label}.\n`);
    } else {
      process.stdout.write(
        `Configuration is not stored in ${target} for ${label} ` +
          `(run "${CLI_NAME} config ${result.plan.location}").\n`,
      );
    }
    reportMigrations(result.migrations, "  pending migration: ");
    return;
  }
  if (result.dryRun) {
    process.stdout.write(`Configuration move to ${target} for ${label}\n\n`);
    if (result.changes.length === 0) {
      process.stdout.write("  no changes (already stored there)\n");
    } else {
      for (const change of result.changes) {
        const effect = result.plan.files.find((file) => file.path === change.path);
        const verb = effect !== undefined && effect.after === null ? "would remove" : "would write";
        process.stdout.write(`  ${verb} ${change.kind}: ${change.path}\n`);
      }
    }
    reportMigrations(result.migrations, "  would migrate: ");
    process.stdout.write("\nDry run: nothing was written.\n");
    return;
  }
  process.stdout.write(
    result.changed
      ? `Moved the design system configuration to ${target} for ${label}.\n`
      : `Configuration is already stored in ${target} for ${label} (no changes).\n`,
  );
  reportMigrations(result.migrations, "  migration: ");
}

/** `config` without a target: report the active location and write nothing. */
function runConfigReport(input) {
  const { options } = input;
  if (options.check || options.dryRun) {
    failUsage(
      "config",
      `\`${CLI_NAME} config\` needs a target location for --check or --dry-run: ` +
        `"package-json" or "design-system".`,
      input,
    );
    return;
  }
  let config;
  try {
    config = readConsumerConfig(resolveConsumerRoot({ cwd: options.cwd }));
  } catch (error) {
    finishError("config", input, "Configuration could not be read", error);
    return;
  }
  const location = config?.source === "extended-config" ? "design-system" : "package-json";
  finish(
    "config",
    input,
    {
      ok: config !== null,
      mode: "report",
      location: config === null ? null : location,
      source: config?.source ?? null,
      package: config?.package ?? null,
      version: config?.version ?? null,
      strict: config?.strict ?? null,
      path: config?.path ?? null,
    },
    {
      message: config === null ? "No design system configuration found." : undefined,
      report: () => reportConfigLocation({ config }),
    },
  );
}

export function runConfigCommand(argv) {
  const input = readArguments("config", argv, configHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  if (positionals[0] === undefined) {
    runConfigReport(input);
    return;
  }

  let location;
  try {
    location = normalizeConsumerLocation(positionals[0]);
  } catch (error) {
    failUsage("config", error.message, input);
    return;
  }

  const result = connectDesignSystem({
    cwd: options.cwd,
    location,
    check: options.check,
    dryRun: options.dryRun,
  });
  const pending =
    result.ok && result.check && currentConfigLocation(result.plan) !== result.plan.location;
  finish(
    "config",
    input,
    { mode: "move", ...result },
    {
      ...(pending
        ? {
            code: "failed",
            message: "The configuration is stored in the other location.",
            nextSteps: [
              {
                label: "Move the configuration",
                command: commandLine("config", location, "--cwd", options.cwd),
              },
            ],
          }
        : {}),
      report: () => (result.ok ? reportConfigSuccess(result) : reportConnectFailure(result)),
    },
  );
}
