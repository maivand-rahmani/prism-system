/**
 * `install`, `use`, and `upgrade`: dependency-mutating lifecycle commands.
 *
 * The catalog and skills backends stay dynamically imported so the eager CLI
 * graph never pulls in the registry, package-manager, or skill machinery.
 */

import { commandLine } from "../../outcome.mjs";
import {
  dependencyStateNote,
  failUsage,
  finish,
  managerOutputOptions,
  readArguments,
} from "../command.mjs";
import { helpTextForUse, installHelpText, upgradeHelpText } from "../help.mjs";
import { writePeerPlan } from "../output.mjs";

function reportInstallFailure(result) {
  process.stdout.write(`Install failed (boundary: ${result.boundary ?? "unknown"})\n\n`);
  for (const failure of result.failures) process.stdout.write(`  ${failure}\n`);
  process.stdout.write(`\n${dependencyStateNote(result)}\n`);
}

function reportInstallDryRun(result) {
  process.stdout.write(
    `Install dry run for ${result.package}@${result.version} (${result.manager}) in ` +
      `${result.consumerRoot}\n`,
  );
  if (result.command) {
    process.stdout.write(
      `  command: ${[result.command.manager, ...result.command.args].join(" ")}\n`,
    );
  }
  writePeerPlan(result.peers);
  process.stdout.write("\nDry run: nothing was installed.\n");
}

function reportInstall(result) {
  if (!result.ok) {
    reportInstallFailure(result);
    return;
  }
  if (result.dryRun) {
    reportInstallDryRun(result);
    return;
  }
  process.stdout.write(
    `Installed ${result.package}@${result.version} with ${result.manager} in ${result.consumerRoot}.\n`,
  );
  process.stdout.write(`  registry: ${result.registry}\n`);
  process.stdout.write(`  verified: ${result.installedDir}\n`);
}

/** The shared argument rules of `install` and `use`; false when already answered. */
function acceptsInstallTarget(name, { options, positionals, json }) {
  if (positionals[0] === undefined) {
    failUsage(name, `${name} requires a package or system id.`, { json });
    return false;
  }
  if (options.saveDev && options.saveProd) {
    failUsage(name, "--save-dev and --save-prod are mutually exclusive.", { json });
    return false;
  }
  return true;
}

export async function runInstallCommand(argv) {
  const input = readArguments("install", argv, installHelpText);
  if (input === null || !acceptsInstallTarget("install", input)) return;
  const { options, positionals, json } = input;
  const { installDesignSystem } = await import("../../catalog.mjs");
  const result = await installDesignSystem({
    cwd: options.cwd,
    package: positionals[0],
    version: positionals[1],
    saveDev: options.saveDev,
    exact: options.exact,
    registry: options.registry,
    dryRun: options.dryRun,
    withEntry: options.withEntry,
    peers: options.peer,
    ...(await managerOutputOptions(json)),
  });
  finish("install", input, result, {
    ...(result.ok && !result.dryRun
      ? {
          nextSteps: [
            {
              label: "Connect it to this project",
              command: commandLine("connect", "--cwd", options.cwd),
            },
          ],
        }
      : {}),
    report: () => reportInstall(result),
  });
}

function reportUseFailure(result) {
  process.stdout.write(`Use failed (boundary: ${result.boundary ?? "unknown"})\n\n`);
  for (const failure of result.failures) process.stdout.write(`  ${failure}\n`);
  process.stdout.write(
    result.install?.ok
      ? "\nThe package was installed and verified, but connect/check-usage did not complete; " +
          "no rollback was attempted.\n"
      : `\n${dependencyStateNote(result)}\n`,
  );
}

function reportUseDryRun(result) {
  const install = result.install;
  process.stdout.write(
    `Use dry run for ${install.package}@${install.version} (${install.manager}) in ` +
      `${install.consumerRoot}\n\n`,
  );
  for (const change of result.plannedChanges) {
    if (change.kind === "dependency") {
      process.stdout.write(`  dependency: ${[change.manager, ...change.command.args].join(" ")}\n`);
    } else if (change.kind === "css") {
      process.stdout.write(
        `  css: ${change.path} (${change.changed ? "would update" : "unchanged"})\n`,
      );
    } else if (change.kind === "connect") {
      process.stdout.write(`  connect: ${change.path}\n`);
    }
  }
  writePeerPlan(install.peers);
  process.stdout.write("\nDry run: nothing was installed, connected, or written.\n");
}

function reportUseSkills(result) {
  const setup = result.skillSetup;
  if (setup === null || setup === undefined || setup.enabled !== true) return;
  process.stdout.write(`  skills: ${setup.status} (${setup.skillId}, ${setup.scope} scope)\n`);
  if (setup.agents.length > 0) process.stdout.write(`    agents: ${setup.agents.join(", ")}\n`);
  if (setup.revision) process.stdout.write(`    revision: ${setup.revision}\n`);
  if (setup.command) {
    process.stdout.write(
      `    command: ${setup.command.executable} ${setup.command.args.join(" ")}\n`,
    );
  }
  for (const warning of setup.warnings) process.stdout.write(`    warning: ${warning}\n`);
  for (const failure of setup.failures) process.stdout.write(`    failure: ${failure}\n`);
  if (setup.guidance) process.stdout.write(`    guidance: ${setup.guidance}\n`);
  if (setup.nextCommand) process.stdout.write(`    next: ${setup.nextCommand}\n`);
}

function reportUse(result) {
  if (!result.ok) {
    reportUseFailure(result);
  } else if (result.dryRun) {
    reportUseDryRun(result);
  } else {
    reportUseSuccess(result);
  }
  reportUseSkills(result);
}

function reportUseSuccess(result) {
  process.stdout.write(
    `Used ${result.install.package}@${result.install.version} with ${result.install.manager} in ${result.install.consumerRoot}.\n`,
  );
  process.stdout.write(`  registry: ${result.install.registry}\n`);
  process.stdout.write(
    result.connect.changed
      ? "  connected: consumer contract written\n"
      : "  connected: already up to date\n",
  );
  if (result.usage) process.stdout.write(`  usage: ${result.usage.summary}\n`);
  if (result.tailwindSetup) {
    process.stdout.write(
      result.tailwindSetup.changed
        ? "  tailwind: updated the Tailwind bridge imports\n"
        : "  tailwind: imports already up to date\n",
    );
  }
}

export async function runUseCommand(argv) {
  const input = readArguments("use", argv, helpTextForUse);
  if (input === null || !acceptsInstallTarget("use", input)) return;
  const { options, positionals, json } = input;
  if (options.noSkills && options.skillAgent.length > 0) {
    failUsage("use", "--no-skills cannot be combined with --skill-agent.", input);
    return;
  }
  const useOptions = {
    cwd: options.cwd,
    package: positionals[0],
    version: positionals[1],
    saveDev: options.saveDev,
    exact: options.exact,
    registry: options.registry,
    strict: options.strict,
    ignore: options.ignore,
    checkUsage: options.checkUsage,
    dryRun: options.dryRun,
    tailwind: options.tailwind,
    cssPath: options.css,
    withEntry: options.withEntry,
    peers: options.peer,
    ...(await managerOutputOptions(json)),
  };
  let result;
  if (options.noSkills) {
    // `--no-skills` is exactly the previous `use` behavior: the design-system
    // lifecycle only, with no skill resolver, read, or spawn.
    const { runUseDesignSystem } = await import("../../catalog.mjs");
    result = await runUseDesignSystem(useOptions);
  } else {
    // The shared wrapper previews the exact design-system target/connect plan
    // and the frozen skill plan before any mutation, then reuses them on the
    // confirmed run. The explicit `use` invocation is the confirmation.
    const { runUseWithSkills } = await import("../../use-skills.mjs");
    result = await runUseWithSkills({
      ...useOptions,
      skills: true,
      skillAgents: options.skillAgent,
      confirmed: options.dryRun !== true,
    });
  }
  finish("use", input, result, {
    ...(result.ok && !result.dryRun
      ? {
          nextSteps: [
            {
              label: "Confirm the project is healthy",
              command: commandLine("check", "--cwd", options.cwd),
            },
          ],
        }
      : {}),
    report: () => reportUse(result),
  });
}

function reportUpgradeFailure(result) {
  process.stdout.write(`Upgrade failed (boundary: ${result.boundary ?? "unknown"})\n\n`);
  for (const failure of result.failures) process.stdout.write(`  ${failure}\n`);
  if (Array.isArray(result.preview) && result.preview.length > 0) {
    process.stdout.write("\n");
    for (const line of result.preview) process.stdout.write(`  ${line}\n`);
  }
  process.stdout.write(`\n${dependencyStateNote(result)}\n`);
}

function reportUpgradeDryRun(result) {
  process.stdout.write(
    `Upgrade dry run: ${result.package} ${result.fromVersion} -> ${result.toVersion}\n\n`,
  );
  for (const line of result.preview) process.stdout.write(`  ${line}\n`);
  process.stdout.write("\n  planned changes:\n");
  for (const change of result.plannedChanges) {
    if (change.kind === "dependency") {
      process.stdout.write(
        `    dependency: ${[change.command.manager, ...change.command.args].join(" ")}\n`,
      );
    } else {
      process.stdout.write(`    ${change.kind}: ${change.path}\n`);
    }
  }
  writePeerPlan(result.peers);
  process.stdout.write("\nDry run: nothing was installed or written.\n");
}

function reportUpgrade(result) {
  if (!result.ok) {
    reportUpgradeFailure(result);
    return;
  }
  if (result.dryRun) {
    reportUpgradeDryRun(result);
    return;
  }
  process.stdout.write(
    `Upgraded ${result.package} ${result.fromVersion} -> ${result.toVersion} with ` +
      `${result.manager} in ${result.consumerRoot}.\n`,
  );
  process.stdout.write(`  registry: ${result.registry}\n`);
  process.stdout.write(
    result.connect?.changed
      ? "  connected: consumer contract written\n"
      : "  connected: already up to date\n",
  );
}

export async function runUpgradeCommand(argv) {
  const input = readArguments("upgrade", argv, upgradeHelpText);
  if (input === null) return;
  const { options, positionals, json } = input;
  const [target = "", version = ""] = positionals;
  if (target.trim() === "") {
    failUsage("upgrade", "upgrade requires a package or system id.", input);
    return;
  }
  if (version.trim() === "") {
    failUsage("upgrade", "upgrade requires an explicit exact <version>.", input);
    return;
  }
  const { upgradeDesignSystem } = await import("../../catalog.mjs");
  const result = await upgradeDesignSystem({
    cwd: options.cwd,
    package: target,
    version,
    strict: options.strict,
    registry: options.registry,
    dryRun: options.dryRun,
    withEntry: options.withEntry,
    peers: options.peer,
    ...(await managerOutputOptions(json)),
  });
  finish("upgrade", input, result, {
    ...(result.ok && !result.dryRun
      ? {
          nextSteps: [
            {
              label: "Confirm the project is healthy",
              command: commandLine("check", "--cwd", options.cwd),
            },
            {
              label: "Return to the previous version if needed",
              command: commandLine(
                "upgrade",
                result.package,
                result.fromVersion,
                "--cwd",
                options.cwd,
              ),
            },
          ],
        }
      : {}),
    report: () => reportUpgrade(result),
  });
}
