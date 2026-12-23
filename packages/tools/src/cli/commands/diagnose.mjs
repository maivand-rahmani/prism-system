/**
 * `check-usage` and `doctor`: offline diagnostics.
 *
 * `check-usage` lazy-loads the TypeScript-backed usage checker; `doctor`
 * reuses the read-only doctor module already loaded by the eager CLI graph.
 */

import { collectDoctorReport, doctorHelpText } from "../../doctor.mjs";
import { commandLine } from "../../outcome.mjs";
import { failUsage, finish, finishError, readArguments } from "../command.mjs";
import { CLI_NAME } from "../help.mjs";

function reportUsage(result) {
  if (result.findings.length > 0) {
    for (const finding of result.findings) {
      process.stdout.write(
        `${finding.file}:${finding.line}:${finding.column}  ${finding.severity}  ` +
          `${finding.ruleId}  ${finding.message}\n`,
      );
    }
    process.stdout.write("\n");
  }
  process.stdout.write(`${result.summary}\n`);
  process.stdout.write(result.ok ? "Usage check passed.\n" : "Usage check failed.\n");
}

export async function runCheckUsageCommand(argv) {
  // The checker owns its help text and stays lazy with the TypeScript it needs.
  const backend = () => import("../../usage.mjs");
  const wantsHelp = argv.includes("--help") || argv.includes("-h");
  const help = wantsHelp ? (await backend()).helpText : null;
  const input = readArguments("check-usage", argv, () => help());
  if (input === null) return;
  const { options } = input;
  let result;
  try {
    const { checkUsage } = await backend();
    result = checkUsage({ cwd: options.cwd, ignore: options.ignore, strict: options.strict });
  } catch (error) {
    finishError("check-usage", input, "Usage check failed", error);
    return;
  }
  finish("check-usage", input, result, {
    message: result.ok ? null : result.summary,
    nextSteps: result.ok
      ? []
      : [
          {
            label: "Use a component or token from the installed system instead",
            command: commandLine("components", "--cwd", options.cwd),
          },
        ],
    report: () => reportUsage(result),
  });
}

function reportDoctor(report) {
  process.stdout.write(`${CLI_NAME} doctor\n`);
  if (report.consumerRoot) process.stdout.write(`Consumer root: ${report.consumerRoot}\n`);
  process.stdout.write("\n");
  for (const check of report.checks) {
    process.stdout.write(`${check.ok ? "[ok]" : "[FAIL]"} ${check.label}: ${check.detail}\n`);
  }
  const problems = report.checks.filter((check) => !check.ok).length;
  process.stdout.write(
    report.ok ? "\nDoctor passed.\n" : `\nDoctor found ${problems} problem(s).\n`,
  );
}

export function runDoctorCommand(argv) {
  const input = readArguments("doctor", argv, doctorHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  if (options.check || options.dryRun) {
    failUsage("doctor", "doctor is read-only and accepts neither --check nor --dry-run.", input);
    return;
  }
  const report = collectDoctorReport({
    cwd: options.cwd,
    package: positionals[0],
    entry: options.entry,
  });
  finish("doctor", input, report, {
    message: report.checks.find((check) => !check.ok)?.detail ?? null,
    report: () => reportDoctor(report),
  });
}
