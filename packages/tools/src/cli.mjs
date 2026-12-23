#!/usr/bin/env node
/**
 * `prism-ds` — the published tooling for `@prism-system` design systems.
 *
 * The commands, their arguments, and what each may write are described once, in
 * `./command-catalog.mjs`; `prism-ds help --json` prints that description. Exit
 * codes and next steps come from `./outcome.mjs`.
 *
 * Bare `prism-ds` (no arguments) dynamically starts the inline interactive TUI
 * (`./tui.mjs`) in the current process; every argument invocation, including
 * `--help`, follows the argument path below unchanged.
 *
 * Boundaries: `search`/`info` are explicit network, read-only. `install`/`use`/
 * `upgrade` are the only commands that mutate consumer dependencies (via a fixed
 * npm/pnpm command), and `upgrade` only when explicitly invoked.
 * `connect`/`check-usage`/`doctor`/`components`/`tokens`/`recipes`/`check`/
 * `setup-tailwind` are offline; `components create` writes only new files and
 * `prism.components.json`; `setup-tailwind` edits only its explicit `--css` file (never on
 * `--dry-run`/`--check`). No postinstall, no source copying, no publishing, and
 * no hidden package selection. TypeScript is lazy-loaded only for `check-usage`
 * and `check` (which invokes the usage checker).
 *
 * `self-update` updates only the prism-ds tooling package itself
 * (`@prism-system/tools`), never a design system: `--check` is read-only, and a
 * real update requires `--yes` and runs only the fixed npm/pnpm command for an
 * identified or explicitly selected installation (never an assumed global or
 * source/workspace update). `recover` is read-only by default and executes only
 * a reviewed, suggested connect/setup-tailwind repair with `--action <id>
 * --yes`; `--dry-run` never writes.
 *
 * `switch`/`remove` preview the exact plan without `--yes` and apply it only
 * with `--yes`, reusing the previewed plan material as the execution
 * precondition and freezing the exact target version. `skills list` is offline;
 * `skills add/update/remove` preview the frozen catalog plan and run only the
 * pinned upstream CLI with `--yes`. The default `use` skill setup installs only
 * the consumer `use-design-system` skill at project scope when an agent is
 * explicitly selected or exactly one is detected; `--no-skills` restores the
 * previous `use` behavior.
 */

import { failUsage } from "./cli/command.mjs";
import { CLI_NAME, helpText, readPackageVersion } from "./cli/help.mjs";
import { ROOT_COMMANDS, describeCommands } from "./command-catalog.mjs";
import { EXIT_CODES } from "./outcome.mjs";
import { didYouMean } from "./suggest.mjs";
import { runConfigCommand, runConnectCommand } from "./cli/commands/configure.mjs";
import { runCheckUsageCommand, runDoctorCommand } from "./cli/commands/diagnose.mjs";
import { runInfoCommand, runSearchCommand } from "./cli/commands/registry.mjs";
import { runInstallCommand, runUpgradeCommand, runUseCommand } from "./cli/commands/install.mjs";
import {
  runCheckCommand,
  runComponentsCommand,
  runIconsCommand,
  runSetupTailwindCommand,
  runTokensCommand,
} from "./cli/commands/inspect.mjs";
import { runRecipesCommand } from "./cli/commands/project.mjs";
import { runRemoveCommand, runSwitchCommand } from "./cli/commands/lifecycle.mjs";
import { runSkillsCommand } from "./cli/commands/skills.mjs";
import { runRecoverCommand, runSelfUpdateCommand } from "./cli/commands/maintenance.mjs";

/*
 * Stable facade: the executable, the maintainer wrappers, and the focused CLI
 * tests keep importing this module. Command families live under `./cli/` and
 * never import this facade; every backend they use stays dynamically imported
 * so the eager argument/TUI graph remains framework- and registry-free.
 */

export { CLI_NAME, helpText } from "./cli/help.mjs";
export {
  checkHelpText,
  componentsHelpText,
  configHelpText,
  connectHelpText,
  helpTextForUse,
  iconsHelpText,
  infoHelpText,
  installHelpText,
  recipesHelpText,
  recoverHelpText,
  removeHelpText,
  searchHelpText,
  selfUpdateHelpText,
  setupTailwindHelpText,
  skillsHelpText,
  switchHelpText,
  tokensHelpText,
  upgradeHelpText,
} from "./cli/help.mjs";

export {
  runCheckCommand,
  runCheckUsageCommand,
  runComponentsCommand,
  runConfigCommand,
  runConnectCommand,
  runDoctorCommand,
  runIconsCommand,
  runInfoCommand,
  runInstallCommand,
  runRecipesCommand,
  runRecoverCommand,
  runRemoveCommand,
  runSearchCommand,
  runSelfUpdateCommand,
  runSetupTailwindCommand,
  runSkillsCommand,
  runSwitchCommand,
  runTokensCommand,
  runUpgradeCommand,
  runUseCommand,
};

/* -------------------------------------------------------------------------- */
/* dispatch                                                                   */
/* -------------------------------------------------------------------------- */

const RUNNERS = {
  search: runSearchCommand,
  info: runInfoCommand,
  install: runInstallCommand,
  use: runUseCommand,
  connect: runConnectCommand,
  config: runConfigCommand,
  "check-usage": runCheckUsageCommand,
  doctor: runDoctorCommand,
  components: runComponentsCommand,
  icons: runIconsCommand,
  tokens: runTokensCommand,
  recipes: runRecipesCommand,
  check: runCheckCommand,
  "setup-tailwind": runSetupTailwindCommand,
  upgrade: runUpgradeCommand,
  switch: runSwitchCommand,
  remove: runRemoveCommand,
  skills: runSkillsCommand,
  "self-update": runSelfUpdateCommand,
  recover: runRecoverCommand,
};

const isCommand = (name) => Object.hasOwn(RUNNERS, name);

/** `--help`, `help`, `help <command>`, and the machine-readable `help --json`. */
async function runHelpCommand(argv) {
  if (argv.includes("--json")) {
    const description = {
      name: CLI_NAME,
      version: readPackageVersion(),
      exitCodes: EXIT_CODES,
      commands: describeCommands(),
    };
    process.stdout.write(`${JSON.stringify(description, null, 2)}\n`);
    return;
  }
  const [topic] = argv;
  if (topic === undefined || topic.startsWith("-")) {
    process.stdout.write(helpText());
  } else if (isCommand(topic)) {
    await RUNNERS[topic](["--help"]);
  } else {
    reportUnknownCommand(topic, []);
  }
}

function reportUnknownCommand(command, argv) {
  failUsage(null, `Unknown command: ${command}.${didYouMean(command, ROOT_COMMANDS)}`, {
    json: argv.includes("--json"),
  });
}

export async function runCli(argv) {
  if (argv.length === 0) {
    // Bare `prism-ds`: start the inline interactive TUI in this process. The
    // module is loaded dynamically so every argument command keeps a
    // framework-free import graph.
    const { runTui } = await import("./tui.mjs");
    const result = await runTui();
    if (typeof result?.status === "number" && result.status !== 0) {
      process.exitCode = result.status;
    }
    return result;
  }
  const [command, ...rest] = argv;
  if (command === "--help" || command === "-h" || command === "help") {
    await runHelpCommand(rest);
  } else if (command === "--version" || command === "-v") {
    process.stdout.write(`${readPackageVersion()}\n`);
  } else if (isCommand(command)) {
    await RUNNERS[command](rest);
  } else {
    reportUnknownCommand(command, rest);
  }
}
