/**
 * `switch` and `remove`: previewed, consent-gated lifecycle operations.
 *
 * Both print an exact plan without `--yes`; `switch` freezes and reuses the
 * previewed plan, and only reviewed literal substitutions or attributable
 * integration changes are applied.
 */

import { commandLine } from "../../outcome.mjs";
import {
  dependencyStateNote,
  failUsage,
  finish,
  managerOutputOptions,
  readArguments,
} from "../command.mjs";
import { removeHelpText, switchHelpText } from "../help.mjs";
import { writePeerPlan } from "../output.mjs";

function writeAutoSelectedEntries(autoSelectedEntries) {
  if (!Array.isArray(autoSelectedEntries) || autoSelectedEntries.length === 0) return;
  for (const entry of autoSelectedEntries) {
    if (entry === null || typeof entry !== "object") continue;
    const name = typeof entry.name === "string" && entry.name !== "" ? entry.name : "(unnamed)";
    const entrypoint =
      typeof entry.entrypoint === "string" && entry.entrypoint !== "" ? entry.entrypoint : name;
    process.stdout.write(`  automatically selected from usage: ${name} (${entrypoint})\n`);
  }
}

function writeLifecycleChanges(changes) {
  if (!Array.isArray(changes) || changes.length === 0) {
    process.stdout.write("  (no changes)\n");
    return;
  }
  for (const change of changes) {
    if (change.kind === "dependency") {
      process.stdout.write(`  dependency: ${[change.manager, ...change.command.args].join(" ")}\n`);
      continue;
    }
    const label =
      change.kind === "file" && change.fileKind ? `file (${change.fileKind})` : change.kind;
    const site = change.path ?? change.directory ?? "";
    process.stdout.write(`  ${label}: ${site}${change.changed === false ? " (unchanged)" : ""}\n`);
  }
}

function writeCompatibility(compatibility) {
  if (compatibility === null || compatibility === undefined) return;
  const coverage = compatibility.coverage ?? {};
  process.stdout.write(
    `  usage coverage: ${coverage.filesScanned ?? 0} file(s), ` +
      `${coverage.moduleReferences ?? 0} module reference(s), ` +
      `${coverage.components ?? 0} component(s), ${coverage.variants ?? 0} variant(s), ` +
      `${coverage.tokenReferences ?? 0} token reference(s), ` +
      `${coverage.unverified ?? 0} unverified case(s)\n`,
  );
  if (coverage.cssFile) process.stdout.write(`  css file: ${coverage.cssFile}\n`);
  for (const blocker of compatibility.blockers ?? []) {
    const site = blocker.file ? ` (${blocker.file}${blocker.line ? `:${blocker.line}` : ""})` : "";
    process.stdout.write(`  blocker [${blocker.code}]${site}: ${blocker.message}\n`);
  }
  for (const warning of compatibility.warnings ?? []) {
    process.stdout.write(`  warning [${warning.code}]: ${warning.message}\n`);
  }
}

function reportLifecycleFailure(verb, result) {
  process.stdout.write(
    `${verb} failed (boundary: ${result.boundary ?? "unknown"}` +
      `${result.reason ? `, reason: ${result.reason}` : ""})\n\n`,
  );
  for (const failure of result.failures ?? []) process.stdout.write(`  ${failure}\n`);
  writeAutoSelectedEntries(result.autoSelectedEntries);
  writeCompatibility(result.compatibility);
  process.stdout.write(`\n${result.note ?? dependencyStateNote(result)}\n`);
}

function reportSwitchOutcome(result) {
  const from = result.from ?? null;
  const to = result.to ?? null;
  const consent = result.boundary === "confirmation-required";
  const label = result.dryRun
    ? "Switch dry run"
    : consent
      ? "Switch preview (confirmation required)"
      : "Switch";
  process.stdout.write(
    `${label}: ${from?.package ?? "?"}@${from?.version ?? "?"} -> ` +
      `${to?.package ?? "?"}@${to?.version ?? "?"}\n\n`,
  );
  if (result.manager) {
    process.stdout.write(
      `  manager: ${result.manager}${result.managerSource ? ` (${result.managerSource})` : ""}\n`,
    );
  }
  if (result.command) {
    process.stdout.write(
      `  command: ${[result.command.manager, ...result.command.args].join(" ")}\n`,
    );
  }
  process.stdout.write("  planned changes:\n");
  writeLifecycleChanges(result.plannedChanges ?? []);
  writeAutoSelectedEntries(result.autoSelectedEntries);
  writePeerPlan(result.peers, "peer actions");
  writeCompatibility(result.compatibility);
  if (result.dryRun) {
    process.stdout.write("\nDry run: nothing was installed, spawned, or written.\n");
  } else if (consent) {
    process.stdout.write("\nSwitch requires --yes; nothing was changed.\n");
  } else if (result.ok) {
    process.stdout.write(
      `\nSwitched to ${to?.package}@${to?.version}; the previous dependency was retained.\n`,
    );
  }
}

/**
 * Run one previewed lifecycle operation. Without `--yes` the backend returns the
 * exact plan with `boundary: "confirmation-required"` and changes nothing; with
 * it, the plan is previewed again first and applied as the execution
 * precondition, so a stale plan is refused instead of applied.
 */
async function runPreviewed(options, operate, frozen = () => ({})) {
  if (options.dryRun) return operate({ dryRun: true });
  if (!options.yes) return operate({});
  const preview = await operate({ dryRun: true });
  if (!preview.ok) return preview;
  return operate({ ...frozen(preview), confirmed: true, expectedPlan: preview });
}

const isPlanResult = (result) => result.ok || result.boundary === "confirmation-required";

export async function runSwitchCommand(argv) {
  const input = readArguments("switch", argv, switchHelpText);
  if (input === null) return;
  const { options, positionals, json } = input;
  const [target = "", version] = positionals;
  if (target.trim() === "") {
    failUsage("switch", "switch requires a target package or system id.", input);
    return;
  }
  const { switchDesignSystem } = await import("../../lifecycle.mjs");
  const base = {
    cwd: options.cwd,
    package: target,
    version,
    registry: options.registry,
    cssPath: options.css,
    withEntry: options.withEntry,
    peers: options.peer,
    ...(await managerOutputOptions(json)),
  };
  const result = await runPreviewed(
    options,
    (phase) => switchDesignSystem({ ...base, ...phase }),
    (preview) => ({ version: preview.to.version }),
  );
  finish("switch", input, result, {
    ...(result.ok && !result.dryRun
      ? {
          nextSteps: [
            {
              label: "Confirm the project is healthy",
              command: commandLine("check", "--cwd", options.cwd),
            },
            {
              label: "Preview returning to the previous system",
              command: commandLine(
                "switch",
                result.from.package,
                result.from.version,
                "--cwd",
                options.cwd,
              ),
            },
          ],
        }
      : {}),
    report: () =>
      isPlanResult(result) ? reportSwitchOutcome(result) : reportLifecycleFailure("Switch", result),
  });
}

function reportRemoveOutcome(result) {
  const consent = result.boundary === "confirmation-required";
  const label = result.dryRun
    ? "Remove dry run"
    : consent
      ? "Remove preview (confirmation required)"
      : "Remove";
  process.stdout.write(
    `${label}: ${result.package ?? "?"}@${result.version ?? "?"} from ${result.consumerRoot ?? "?"}\n\n`,
  );
  if (result.manager) {
    process.stdout.write(
      `  manager: ${result.manager}${result.managerSource ? ` (${result.managerSource})` : ""}\n`,
    );
  }
  if (result.command) {
    process.stdout.write(
      `  command: ${[result.command.manager, ...result.command.args].join(" ")}\n`,
    );
  }
  process.stdout.write("  planned changes:\n");
  writeLifecycleChanges(result.plannedChanges ?? []);
  writeCompatibility(result.compatibility);
  if (Array.isArray(result.preserved) && result.preserved.length > 0) {
    for (const preserved of result.preserved) {
      process.stdout.write(
        `  preserved: ${preserved.path ?? preserved}${preserved.reason ? ` (${preserved.reason})` : ""}\n`,
      );
    }
  }
  if (result.dryRun) {
    process.stdout.write("\nDry run: nothing was removed, spawned, or written.\n");
  } else if (consent) {
    process.stdout.write("\nRemove requires --yes; nothing was changed.\n");
  } else if (result.ok) {
    process.stdout.write(`\nRemoved ${result.package}; unrelated content was preserved.\n`);
  }
}

export async function runRemoveCommand(argv) {
  const input = readArguments("remove", argv, removeHelpText);
  if (input === null) return;
  const { options, positionals, json } = input;
  const { removeDesignSystem } = await import("../../lifecycle.mjs");
  const base = {
    cwd: options.cwd,
    package: positionals[0],
    cssPath: options.css,
    ...(await managerOutputOptions(json)),
  };
  const result = await runPreviewed(options, (phase) => removeDesignSystem({ ...base, ...phase }));
  finish("remove", input, result, {
    ...(result.ok && !result.dryRun
      ? {
          nextSteps: [
            {
              label: "Preview installing it again",
              command: commandLine(
                "use",
                result.package,
                result.version,
                "--cwd",
                options.cwd,
                "--dry-run",
              ),
            },
          ],
        }
      : {}),
    report: () =>
      isPlanResult(result) ? reportRemoveOutcome(result) : reportLifecycleFailure("Remove", result),
  });
}
