/**
 * `self-update` and `recover`: explicit CLI updates and project recovery.
 *
 * Both backends are loaded lazily so help and flag validation never pull in
 * the registry, package-manager, diagnosis, or repair machinery.
 */

import { commandLine } from "../../outcome.mjs";
import {
  failUsage,
  finish,
  finishError,
  managerOutputOptions,
  readArguments,
} from "../command.mjs";
import { CLI_NAME, recoverHelpText, selfUpdateHelpText } from "../help.mjs";

function reportSelfUpdateCheck(result) {
  if (result.skipped) {
    process.stdout.write(`prism-ds update check skipped (${result.reason}).\n\n`);
    process.stdout.write(`${result.advice}\n`);
    return;
  }
  if (!result.ok) {
    process.stdout.write("prism-ds update check failed\n\n");
    process.stdout.write(`  ${result.error}\n`);
    process.stdout.write(`\n${result.advice}\n`);
    process.stdout.write("\nRead-only check: nothing was written or spawned.\n");
    return;
  }
  const installation = result.installation ?? {};
  process.stdout.write(
    `prism-ds ${result.current} (installation: ${installation.kind ?? "unknown"}` +
      `${installation.manager ? `, ${installation.manager}` : ""})\n`,
  );
  process.stdout.write(`  latest: ${result.latest}\n`);
  process.stdout.write(
    result.available
      ? `  update available: ${result.latest}\n`
      : "  up to date: no update is needed.\n",
  );
  process.stdout.write(`\n${result.advice}\n`);
  process.stdout.write("\nRead-only check: nothing was written or spawned.\n");
}

function reportSelfUpdateFailure(result) {
  const plan = result.plan ?? null;
  // The backend marks `partial` only after the fixed command was started.
  const started = result.partial === true;
  const label =
    result.boundary === "consent"
      ? "Self-update requires explicit confirmation"
      : started
        ? "Self-update did not complete"
        : "Self-update cannot proceed";
  process.stdout.write(`${label} (boundary: ${result.boundary ?? "plan"})\n\n`);
  const failures = result.failures.length > 0 ? result.failures : (plan?.failures ?? []);
  for (const failure of failures) process.stdout.write(`  ${failure}\n`);
  if (plan?.advice) process.stdout.write(`\n${plan.advice}\n`);
  if (plan?.command) {
    process.stdout.write(
      `\n  planned command: ${[plan.command.manager, ...plan.command.args].join(" ")}\n`,
    );
  }
  process.stdout.write(
    started
      ? "\nThe package-manager command was started; no rollback was attempted.\n"
      : "\nNothing was spawned or written.\n",
  );
}

function reportSelfUpdateResult(result, packageName) {
  const plan = result.plan;
  if (result.state === "up-to-date") {
    process.stdout.write(
      `prism-ds ${result.currentVersion} is already the latest (${result.targetVersion}); ` +
        "nothing to do.\n",
    );
    return;
  }
  if (result.state === "dry-run") {
    process.stdout.write(
      `Self-update dry run: ${packageName} ${plan.currentVersion} -> ${plan.targetVersion} ` +
        `(${plan.scope})\n\n`,
    );
    process.stdout.write(`  command: ${[plan.command.manager, ...plan.command.args].join(" ")}\n`);
    process.stdout.write("\nDry run: nothing was spawned or written.\n");
    return;
  }
  if (result.state === "unverified") {
    process.stdout.write(
      `prism-ds ${result.currentVersion} -> ${result.targetVersion}: the ` +
        `${result.command.manager} command exited 0, but the installed version could not ` +
        "be verified from here.\n",
    );
    process.stdout.write(`  ${result.note}\n`);
    return;
  }
  process.stdout.write(
    `Updated ${packageName} ${result.currentVersion} -> ${result.installedVersion} ` +
      `(${plan.scope}, ${result.command.manager}).\n`,
  );
  if (result.postVerify?.root) process.stdout.write(`  verified: ${result.postVerify.root}\n`);
}

export async function runSelfUpdateCommand(argv) {
  const input = readArguments("self-update", argv, selfUpdateHelpText);
  if (input === null) return;
  const { options, json } = input;
  // `--check` is read-only. Mutation consent flags are contradictory here, so
  // fail closed before any detection, registry read, or spawn.
  if (options.check && (options.dryRun || options.yes)) {
    failUsage(
      "self-update",
      "--check is read-only and cannot be combined with --dry-run or --yes.",
      input,
    );
    return;
  }
  // The backend is loaded lazily so help and flag validation never pull the
  // package-manager or registry machinery into the eager CLI graph.
  const { CLI_PACKAGE_NAME, checkCliUpdate, selfUpdate } = await import("../../self-update.mjs");
  const target = {
    cwd: options.cwd,
    global: options.global,
    manager: options.manager,
    registryUrl: options.registry,
  };
  try {
    if (options.check) {
      const result = await checkCliUpdate(target);
      finish("self-update", input, result, {
        message: result.error ?? null,
        ...(result.ok && result.available
          ? {
              nextSteps: [
                {
                  label: "Preview the update",
                  command: commandLine(
                    ...input.argv.map((arg) => arg.replace(/^--check$/, "--dry-run")),
                  ),
                },
              ],
            }
          : {}),
        report: () => reportSelfUpdateCheck(result),
      });
      return;
    }
    const result = await selfUpdate({
      ...target,
      dryRun: options.dryRun,
      confirmed: options.yes,
      ...(await managerOutputOptions(json)),
    });
    // Planning and running share boundary names, so `partial` decides here.
    const failedBeforeSpawn = !result.ok && result.boundary !== "consent" && !result.partial;
    finish("self-update", input, result, {
      ...(failedBeforeSpawn && result.errorCode === undefined ? { code: "failed" } : {}),
      message: result.ok ? null : (result.failures[0] ?? result.plan?.failures?.[0] ?? null),
      report: () =>
        result.ok
          ? reportSelfUpdateResult(result, CLI_PACKAGE_NAME)
          : reportSelfUpdateFailure(result),
    });
  } catch (error) {
    // Both backends report expected failures structurally; this is a last-resort
    // guard so an unexpected error can never throw a stack trace or imply success.
    finishError("self-update", input, "Self-update failed", error);
  }
}

function writeRecoverySuggestions(suggestions) {
  for (const item of suggestions) {
    const flags = [item.executable ? "executable" : "guidance"];
    if (item.requiresConfirmation) flags.push("requires --yes");
    process.stdout.write(`  ${item.id}  [${flags.join("; ")}]\n`);
    process.stdout.write(`    ${item.label}\n`);
    process.stdout.write(`    reason: ${item.reason}\n`);
    process.stdout.write(`    command: ${item.command.bin} ${item.command.args.join(" ")}\n`);
  }
}

function reportRecoveryReport(report, suggestions) {
  process.stdout.write(`${report.summary}\n\n`);
  for (const state of report.states) {
    process.stdout.write(`  [${state.status}] ${state.id}: ${state.detail}\n`);
  }
  process.stdout.write("\n");
  if (suggestions.length === 0) {
    process.stdout.write("No issues found; no recovery actions are needed.\n");
  } else {
    process.stdout.write("Suggestions:\n");
    writeRecoverySuggestions(suggestions);
    if (suggestions.some((item) => item.executable)) {
      process.stdout.write(
        `\nRun "${CLI_NAME} recover --cwd <consumer-root> --action <id> --yes" to ` +
          "execute one suggested repair.\n",
      );
    }
  }
}

function reportRecoveryActionFailure(preview, suggestions) {
  process.stdout.write(
    `Recovery action ${JSON.stringify(preview.actionId ?? null)} cannot be executed ` +
      `(boundary: ${preview.boundary ?? "action"}).\n\n`,
  );
  for (const failure of preview.failures) process.stdout.write(`  ${failure}\n`);
  if (suggestions.length > 0) {
    process.stdout.write("\nApplicable suggestions for the current state:\n");
    writeRecoverySuggestions(suggestions);
  }
  process.stdout.write("\nNothing was written.\n");
}

function reportRecoveryPreview(preview, { consentRequired }) {
  process.stdout.write(`Recovery action "${preview.actionId}" (${preview.kind})\n`);
  process.stdout.write(`  risk: ${preview.risk}\n`);
  if (preview.changes.length === 0) {
    process.stdout.write("  changes: none (the targeted state is already satisfied)\n");
  } else {
    const plannedFiles = Array.isArray(preview.plan?.files) ? preview.plan.files : [];
    for (const change of preview.changes) {
      // A migration effect that removes a legacy file is a deletion, not a write.
      const effect = plannedFiles.find((file) => file.path === change.path);
      const verb = effect !== undefined && effect.after === null ? "would remove" : "would write";
      process.stdout.write(`  ${verb} ${change.kind}: ${change.path}\n`);
    }
  }
  if (consentRequired) {
    process.stdout.write(
      `\nRecovery action "${preview.actionId}" requires --yes; nothing was written.\n`,
    );
    return;
  }
  process.stdout.write("\nDry run: nothing was written.\n");
}

function reportRecoveryExecution(result) {
  process.stdout.write(`Recovery action "${result.actionId}" (${result.kind})\n`);
  process.stdout.write(`  actionCompleted: ${result.actionCompleted}\n`);
  process.stdout.write(`  repaired: ${result.repaired}\n`);
  process.stdout.write(`  healthy: ${result.healthy}\n`);
  if (result.stillRemaining.length > 0) {
    process.stdout.write(`  remaining issues: ${result.stillRemaining.join(", ")}\n`);
  }
  for (const failure of result.failures) process.stdout.write(`  failure: ${failure}\n`);
  process.stdout.write("\n");
  if (!result.actionCompleted) {
    process.stdout.write(
      "The repair action did not complete; the targeted state was not repaired.\n",
    );
  } else if (!result.repaired) {
    process.stdout.write(
      "The action completed, but the targeted state is still failing after the recheck.\n",
    );
  } else {
    process.stdout.write("The targeted issue was repaired and the recheck passed for it.\n");
  }
  if (!result.healthy) {
    process.stdout.write(
      "The project is not fully healthy; the remaining issues are listed above.\n",
    );
  }
}

/** The first rule `recover` arguments break, or `null` when they are consistent. */
function recoverArgumentFailure({ options, positionals }) {
  const [positional] = positionals;
  if (positional !== undefined && options.package !== undefined && positional !== options.package) {
    return "Pass the package either positionally or with --package, not both.";
  }
  if (options.action !== undefined && options.action.trim() === "") {
    return "recover --action requires a non-empty action id.";
  }
  if (options.action === undefined && (options.yes || options.dryRun)) {
    return "recover --yes and --dry-run require --action <id>.";
  }
  return null;
}

/** The executable repairs of a report as next steps, previewed first. */
function repairSteps(suggestions, cwd) {
  return suggestions
    .filter((item) => item.executable)
    .map((item) => ({
      label: `Preview the repair: ${item.label}`,
      command: commandLine(
        "recover",
        "--cwd",
        cwd,
        ...(item.cssPath ? ["--css", item.cssPath] : []),
        "--action",
        item.id,
        "--dry-run",
      ),
    }));
}

export async function runRecoverCommand(argv) {
  const input = readArguments("recover", argv, recoverHelpText);
  if (input === null) return;
  const argumentFailure = recoverArgumentFailure(input);
  if (argumentFailure !== null) {
    failUsage("recover", argumentFailure, input);
    return;
  }
  const { options, positionals } = input;
  const { cwd, action: actionId } = options;

  // Lazily loaded so the read-only help/flag paths never pull in the diagnosis
  // and repair backends.
  const {
    buildRecoverySuggestions,
    collectRecoveryReport,
    executeRecoveryAction,
    previewRecoveryAction,
  } = await import("../../recovery.mjs");
  const context = {
    packageName: options.package ?? positionals[0],
    css: options.css,
    entry: options.entry,
  };

  if (actionId === undefined) {
    const report = collectRecoveryReport({ cwd, ...context });
    const suggestions = buildRecoverySuggestions(report, context);
    const repairs = repairSteps(suggestions, cwd);
    finish(
      "recover",
      input,
      { ...report, suggestions },
      {
        message: report.ok ? null : report.summary,
        ...(repairs.length > 0 ? { nextSteps: repairs } : {}),
        report: () => reportRecoveryReport(report, suggestions),
      },
    );
    return;
  }

  const preview = previewRecoveryAction({ cwd, actionId, ...context });
  if (!preview.ok) {
    const suggestions = buildRecoverySuggestions(preview.report, context);
    finish(
      "recover",
      input,
      { mode: options.dryRun ? "dry-run" : "preview", ...preview, suggestions },
      {
        nextSteps: repairSteps(suggestions, cwd),
        report: () => reportRecoveryActionFailure(preview, suggestions),
      },
    );
    return;
  }
  if (options.dryRun || !options.yes) {
    const consentRequired = !options.dryRun;
    finish(
      "recover",
      input,
      { mode: consentRequired ? "preview" : "dry-run", ...preview },
      {
        ...(consentRequired ? { code: "confirmation-required" } : {}),
        report: () => reportRecoveryPreview(preview, { consentRequired }),
      },
    );
    return;
  }

  // The previewed plan is enforced again by the backend before any write, so a
  // state change between preview and execution fails closed instead of applying
  // a stale plan.
  const result = executeRecoveryAction({
    cwd,
    actionId,
    ...context,
    confirmed: true,
    expectedPlan: preview.plan,
  });
  // Exit 0 only when the action completed and the targeted state actually
  // repaired; a completed command that leaves the targeted issue is a failure.
  const passed = result.actionCompleted === true && result.repaired === true;
  finish(
    "recover",
    input,
    { mode: "execute", ...result },
    {
      code: passed ? "ok" : result.actionCompleted === true ? "partial" : "failed",
      report: () => reportRecoveryExecution(result),
    },
  );
}
