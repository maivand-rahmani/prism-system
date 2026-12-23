/**
 * One vocabulary for how an operation ended: a stable outcome code, the process
 * exit code derived from it, and the next step worth taking.
 *
 * The CLI, the TUI, and any other front end (an MCP server, a CI script) read
 * the same description, so "nothing changed, confirm first" and "the change was
 * started but not finished" never depend on parsing prose. This module is pure:
 * no imports, no I/O, and it never runs a suggested command.
 */

/** Stable outcome codes and the exit code each one maps to. */
export const EXIT_CODES = Object.freeze({
  /** The operation completed, or the read succeeded. */
  ok: 0,
  /** The operation or a health check failed; the project was not changed by it. */
  failed: 1,
  /** The command line was wrong; nothing was read or changed. */
  usage: 2,
  /** A valid plan exists and nothing was changed; repeat with `--yes`. */
  "confirmation-required": 3,
  /** The registry could not be reached; the same command may succeed later. */
  unavailable: 4,
  /** A change was started but did not finish; inspect the project before retrying. */
  partial: 5,
});

/** Machine-readable reasons attached to errors at the place they are thrown. */
export const ERROR_CODES = Object.freeze({
  cwdRequired: "cwd-required",
  cwdInvalid: "cwd-invalid",
  invalidArgument: "invalid-argument",
  noDesignSystem: "no-design-system",
  multipleDesignSystems: "multiple-design-systems",
  notInstalled: "not-installed",
  platformNotInstalled: "platform-not-installed",
  registryUnreachable: "registry-unreachable",
  registryNotFound: "registry-not-found",
  unknownName: "unknown-name",
});

/** Create an `Error` that carries one of {@link ERROR_CODES}. */
export function codedError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

/** The coded reason of an error, ignoring Node system codes such as `ENOENT`. */
export function errorCodeOf(error) {
  const code = error?.code;
  return Object.values(ERROR_CODES).includes(code) ? code : null;
}

/** Quote one argument for display in a copyable POSIX command line. */
export function quoteArgument(value) {
  const text = String(value);
  return /^[A-Za-z0-9@%+=:,./_-]+$/.test(text) ? text : `'${text.replaceAll("'", "'\\''")}'`;
}

/** A copyable `prism-ds` command line. */
export function commandLine(...args) {
  return ["prism-ds", ...args].map(quoteArgument).join(" ");
}

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** Boundaries reached only after the package manager was started. */
const STARTED_BOUNDARIES = new Set([
  "manager",
  "verify",
  "verify-peer",
  "write",
  "postcheck",
  "connect-precondition",
]);

const CONFIRMATION_BOUNDARIES = new Set(["confirmation-required", "consent"]);
const USAGE_BOUNDARIES = new Set(["arguments"]);
const USAGE_ERROR_CODES = new Set([ERROR_CODES.cwdRequired, ERROR_CODES.invalidArgument]);

/** True when a failed operation may already have changed the project. */
export function wasChangeStarted(result) {
  if (!isRecord(result) || result.dryRun === true) return false;
  if (result.partial === true || (result.ok !== true && result.executed === true)) return true;
  if (STARTED_BOUNDARIES.has(result.boundary)) return true;
  if (typeof result.reason === "string" && result.reason.startsWith("drift-after-")) return true;
  // `use` nests the finished install inside a later connect/usage/CSS failure.
  return result.ok !== true && result.install?.ok === true && result.install.dryRun !== true;
}

/** Classify a structured operation result into one {@link EXIT_CODES} key. */
export function outcomeCodeOf(result) {
  if (!isRecord(result)) return "failed";
  if (result.ok === true) return "ok";
  if (CONFIRMATION_BOUNDARIES.has(result.boundary)) return "confirmation-required";
  if (USAGE_BOUNDARIES.has(result.boundary) || USAGE_ERROR_CODES.has(result.errorCode)) {
    return "usage";
  }
  if (result.errorCode === ERROR_CODES.registryUnreachable) return "unavailable";
  return wasChangeStarted(result) ? "partial" : "failed";
}

const step = (label, command = null) => ({ label, command });

/**
 * Next steps for one failure, most useful first. `rerun` is the exact argument
 * list of the failed invocation when the caller knows it.
 */
export function nextStepsFor({ command, code, errorCode, boundary, cwd, rerun } = {}) {
  const root = typeof cwd === "string" && cwd !== "" ? cwd : "<consumer-root>";
  if (code === "confirmation-required") {
    return Array.isArray(rerun)
      ? [step("Apply this exact plan", commandLine(...rerun, "--yes"))]
      : [step("Review the plan, then repeat the command with --yes")];
  }
  if (errorCode === ERROR_CODES.cwdRequired) {
    return [
      step(
        "Name the project directory explicitly",
        commandLine(...(command ?? "check").split(" "), "--cwd", "."),
      ),
    ];
  }
  if (code === "usage") {
    return [
      step(
        "See the options of this command",
        commandLine(...(command?.split(" ") ?? []), "--help"),
      ),
    ];
  }
  if (errorCode === ERROR_CODES.cwdInvalid) {
    return [step("Point --cwd at an existing project directory with a package.json")];
  }
  if (errorCode === ERROR_CODES.noDesignSystem) {
    return [
      step("See the published design systems", commandLine("search")),
      step(
        "Install and connect one",
        `${commandLine("use")} <system-id> ${["--cwd", root].map(quoteArgument).join(" ")}`,
      ),
    ];
  }
  if (errorCode === ERROR_CODES.multipleDesignSystems) {
    return [
      step(
        "Choose one of the installed systems",
        `${commandLine("connect")} <package> ${["--cwd", root].map(quoteArgument).join(" ")}`,
      ),
    ];
  }
  if (errorCode === ERROR_CODES.notInstalled) {
    return [
      step("Install the project dependencies with its own package manager, then retry"),
      step("See which repairs apply", commandLine("recover", "--cwd", root)),
    ];
  }
  if (errorCode === ERROR_CODES.platformNotInstalled) {
    return [step("See which systems have a package for that platform", commandLine("search"))];
  }
  if (errorCode === ERROR_CODES.registryUnreachable) {
    return [step("Check the network connection or the --registry URL, then retry")];
  }
  if (errorCode === ERROR_CODES.registryNotFound) {
    return [step("List the packages and versions that exist", commandLine("search"))];
  }
  if (errorCode === ERROR_CODES.unknownName) {
    return ["components", "icons", "tokens", "recipes"].includes(command)
      ? [step("List the available names", commandLine(command, "--cwd", root))]
      : [];
  }
  if (boundary === "package-manager") {
    return [step('Set "packageManager" in package.json to an npm or pnpm version, then retry')];
  }
  if (code === "partial") {
    return [
      step("Check what the project looks like now", commandLine("recover", "--cwd", root)),
      ...(Array.isArray(rerun)
        ? [step("Repeat the command once the cause is fixed", commandLine(...rerun))]
        : []),
    ];
  }
  if (typeof boundary === "string" && /drift|precondition/.test(boundary)) {
    return [step("The project changed after the preview; preview the change again")];
  }
  if (["check", "doctor", "connect"].includes(command)) {
    return [step("See which repairs apply", commandLine("recover", "--cwd", root))];
  }
  return [];
}

/**
 * Describe how an operation ended.
 *
 * `code` overrides the derived code for commands whose pass/fail rule is their
 * own (`--check` gates, a recovery that completed without repairing), and
 * `nextSteps` replaces the general advice when the command knows better.
 *
 * @returns {{ command: string | null, code: string, exitCode: number, message: string | null,
 *   nextSteps: { label: string, command: string | null }[] }}
 */
export function describeOutcome({
  command = null,
  result,
  code,
  cwd,
  rerun,
  message,
  nextSteps,
} = {}) {
  const resolved = code ?? outcomeCodeOf(result);
  const failures = Array.isArray(result?.failures) ? result.failures : [];
  return {
    command,
    code: resolved,
    exitCode: EXIT_CODES[resolved],
    message: message ?? (resolved === "ok" ? null : (failures[0] ?? null)),
    nextSteps:
      nextSteps ??
      (resolved === "ok"
        ? []
        : nextStepsFor({
            command,
            code: resolved,
            errorCode: result?.errorCode ?? null,
            boundary: result?.boundary ?? null,
            cwd: cwd ?? result?.consumerRoot ?? result?.cwd,
            rerun,
          })),
  };
}
