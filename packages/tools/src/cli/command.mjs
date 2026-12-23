/**
 * The shared start and end of every `prism-ds` command: reading arguments
 * against the command catalog, and reporting one outcome for people, scripts,
 * and agents.
 *
 * Package-internal. With `--json`, stdout carries exactly one JSON object, on
 * success and on every failure, and each object has the same `outcome` block.
 */

import { COMMANDS, optionNames } from "../command-catalog.mjs";
import { ERROR_CODES, describeOutcome, errorCodeOf, wasChangeStarted } from "../outcome.mjs";
import { didYouMean } from "../suggest.mjs";
import { collectFileDiffs, plannedFileEffects } from "../text-diff.mjs";
import { parseOptions } from "./args.mjs";

function writeJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function writeNextSteps(steps) {
  if (steps.length === 0) return;
  process.stdout.write("\nNext:\n");
  for (const step of steps) {
    process.stdout.write(`  ${step.label}\n`);
    if (step.command !== null) process.stdout.write(`    ${step.command}\n`);
  }
}

/** Report a wrong command line: text on stderr, and one JSON object if asked for. */
export function failUsage(name, message, { json = false, errorCode = null } = {}) {
  const outcome = describeOutcome({
    command: name,
    code: "usage",
    message,
    result: { ok: false, failures: [message], errorCode },
  });
  if (json) writeJson({ ok: false, failures: [message], outcome });
  const help = outcome.nextSteps.map((step) => `  ${step.command ?? step.label}\n`).join("");
  process.stderr.write(`${message}\n${help}`);
  process.exitCode = outcome.exitCode;
}

/**
 * Parse `argv` for one catalogued command. Returns `null` when the invocation is
 * already answered (help, or a usage error).
 *
 * @returns {{ options: object, positionals: string[], json: boolean, argv: string[] } | null}
 */
export function readArguments(name, argv, helpText) {
  const definition = COMMANDS[name];
  let parsed;
  try {
    parsed = parseOptions(argv, definition);
  } catch (error) {
    const suggestion =
      error.option === undefined ? "" : didYouMean(error.option, optionNames(definition));
    failUsage(name, `${error.message}${suggestion}`, { json: argv.includes("--json") });
    return null;
  }
  if (parsed.options.help) {
    process.stdout.write(helpText());
    return null;
  }
  const input = { ...parsed, json: parsed.options.json, argv: [...name.split(" "), ...argv] };
  if (definition.values.includes("cwd") && name !== "self-update" && !parsed.options.cwd?.trim()) {
    failUsage(name, `${name} requires an explicit --cwd <consumer-root>.`, {
      ...input,
      errorCode: ERROR_CODES.cwdRequired,
    });
    return null;
  }
  return input;
}

/** Turn a thrown error into the structured failure every reporter understands. */
export function failureResult(error) {
  return { ok: false, failures: [error.message], errorCode: errorCodeOf(error) };
}

function writeDiffs(diffs) {
  process.stdout.write("\n");
  if (diffs.length === 0) process.stdout.write("No file content would change.\n");
  for (const entry of diffs) process.stdout.write(`${entry.diff}\n`);
}

/**
 * Finish a command: print the result once, then set the exit code.
 *
 * `report` prints the human-readable result. `code` overrides the derived
 * outcome for a command whose pass rule is its own, and `nextSteps` replaces the
 * general advice for it.
 */
export function finish(name, input, result, { report, code, message, nextSteps } = {}) {
  const outcome = describeOutcome({
    command: name,
    result,
    code,
    message,
    nextSteps,
    cwd: result?.consumerRoot ?? input.options.cwd,
    rerun: input.argv,
  });
  const diffs = input.options.diff ? collectFileDiffs(plannedFileEffects(result)) : null;
  if (input.json) {
    writeJson({ ...result, ...(diffs === null ? {} : { diffs }), outcome });
  } else {
    report?.();
    if (diffs !== null) writeDiffs(diffs);
    writeNextSteps(outcome.nextSteps);
  }
  // Success leaves the exit code alone, so it can never hide an earlier failure.
  if (outcome.exitCode !== 0) process.exitCode = outcome.exitCode;
}

/** Report an unexpected or coded error thrown by a backend. */
export function finishError(name, input, label, error) {
  finish(name, input, failureResult(error), {
    report: () => process.stdout.write(`${label}\n\n  ${error.message}\n`),
  });
}

/**
 * Options that keep npm/pnpm output away from a `--json` stdout. The interactive
 * form keeps the inherited terminal, so a person still sees install progress.
 */
export async function managerOutputOptions(json) {
  if (!json) return {};
  const { CAPTURED_MANAGER_STDIO } = await import("../package-manager.mjs");
  return { stdio: [...CAPTURED_MANAGER_STDIO] };
}

/** One truthful sentence about what a failed dependency change left behind. */
export function dependencyStateNote(result) {
  return wasChangeStarted(result)
    ? "The package manager was started, so package.json, the lockfile, or node_modules may " +
        "have changed. Nothing was rolled back."
    : "No dependency or project file was changed.";
}
