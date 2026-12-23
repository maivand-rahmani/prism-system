/**
 * `skills`: offline catalog/inventory plus consent-gated instruction installs.
 *
 * `skills list` is offline and read-only; `skills add/update/remove` load the
 * pinned Skills CLI planner/executor lazily and run only with `--yes`.
 */

import { commandLine } from "../../outcome.mjs";
import { didYouMean } from "../../suggest.mjs";
import { failUsage, finish, readArguments } from "../command.mjs";
import { skillsHelpText } from "../help.mjs";

function summarizeInstalledSkill(skill) {
  return {
    name: skill.name,
    scope: skill.scope,
    catalogId: skill.catalogId ?? null,
    managed: skill.managed === true,
    external: skill.external === true,
    modified: skill.modified === true,
    drift: skill.drift === true,
    shared: skill.shared === true,
    sharedAgents: skill.sharedAgents ?? [],
    agents: skill.agents ?? [],
    revision: skill.revision ?? null,
    version: skill.version ?? null,
    relativePath: skill.relativePath,
    path: skill.path,
  };
}

function reportSkillsList(result) {
  process.stdout.write(`prism-ds skills — inventory scope: ${result.scope}\n\n`);
  process.stdout.write(`Catalog (${result.catalog.length}):\n`);
  for (const entry of result.catalog) {
    process.stdout.write(`  ${entry.id}  [${entry.type}; ${entry.reviewStatus}; ${entry.role}]\n`);
    if (entry.installed.length === 0) {
      process.stdout.write("    not installed\n");
      continue;
    }
    for (const placement of entry.installed) {
      const flags = [placement.scope, placement.managed ? "managed" : "external/unmanaged"];
      if (placement.modified) flags.push("modified");
      if (placement.drift) flags.push("unrecorded placements");
      if (placement.shared) flags.push("shared canonical placement");
      process.stdout.write(
        `    ${flags.join("; ")}` +
          `${placement.agents.length > 0 ? `; agents: ${placement.agents.join(", ")}` : ""}` +
          `${placement.revision ? `; revision: ${placement.revision}` : ""}\n`,
      );
    }
  }
  if (result.external.length > 0) {
    process.stdout.write(`\nInstalled skills outside the catalog (${result.external.length}):\n`);
    for (const skill of result.external) {
      const flags = [skill.scope, skill.managed ? "managed" : "external/unmanaged"];
      if (skill.shared) flags.push("shared canonical placement");
      process.stdout.write(
        `  ${skill.name}  [${flags.join("; ")}]` +
          `${skill.agents.length > 0 ? ` agents: ${skill.agents.join(", ")}` : ""}\n`,
      );
    }
  }
  if (result.failures.length > 0) {
    process.stdout.write("\nInventory failures:\n");
    for (const failure of result.failures) process.stdout.write(`  ${failure}\n`);
  }
}

async function runSkillsListCommand(argv) {
  const input = readArguments("skills list", argv, skillsHelpText);
  if (input === null) return;
  const { options } = input;
  const { collectSkillCatalogFailures, listSkillCatalog } = await import("../../skill-catalog.mjs");
  const { listInstalledSkills } = await import("../../skill-inventory.mjs");
  const scope = options.global ? "global" : "all";
  const inventory = await listInstalledSkills({ cwd: options.cwd, scope });
  const catalog = listSkillCatalog();
  const catalogFailures = collectSkillCatalogFailures();
  const installed = inventory.skills ?? [];
  const catalogView = catalog.map((entry) => ({
    ...entry,
    installed: installed
      .filter((skill) => skill.catalogId === entry.id)
      .map(summarizeInstalledSkill),
  }));
  const external = installed
    .filter((skill) => skill.catalogId === null)
    .map(summarizeInstalledSkill);
  const result = {
    ok: inventory.ok === true && catalogFailures.length === 0,
    scope,
    catalog: catalogView,
    installed: installed.map(summarizeInstalledSkill),
    external,
    failures: [...catalogFailures, ...(inventory.failures ?? [])],
  };
  finish("skills list", input, result, { report: () => reportSkillsList(result) });
}

function reportSkillsPlan(plan) {
  process.stdout.write(
    `Skills ${plan.action}: ${plan.skillId} (${plan.skill?.skill ?? "?"}) at ${plan.scope} scope\n`,
  );
  process.stdout.write(`  agents: ${plan.agents.join(", ")}\n`);
  process.stdout.write(`  revision: ${plan.expectedPlan?.revision ?? "(none)"}\n`);
  if (plan.command) {
    process.stdout.write(`  command: ${plan.command.executable} ${plan.command.args.join(" ")}\n`);
  }
  const selected = (plan.targets ?? []).filter((target) => target.selected);
  process.stdout.write(
    `  targets: ${selected.map((target) => target.relativePath).join(", ") || "(none)"}\n`,
  );
  for (const warning of plan.warnings ?? []) process.stdout.write(`  warning: ${warning}\n`);
}

function reportSkillsPlanFailure(action, plan, skillId, cwd, agents, minNodeVersion) {
  process.stdout.write(`Skills ${action} blocked for ${skillId}\n\n`);
  for (const failure of plan.failures ?? []) process.stdout.write(`  ${failure}\n`);
  const agentFlags = agents.map((agent) => ` --agent ${agent}`).join("");
  let remedy;
  if ((plan.failures ?? []).some((failure) => failure.includes(`Node >= ${minNodeVersion}`))) {
    remedy = `Upgrade Node to >= ${minNodeVersion} to run the pinned skills CLI.`;
  } else if ((plan.failures ?? []).some((failure) => /use the update action/.test(failure))) {
    remedy = `Run "prism-ds skills update ${skillId} --cwd ${cwd}${agentFlags} --yes".`;
  } else if (
    (plan.failures ?? []).some((failure) => /unmanaged|refusing to replace/i.test(failure))
  ) {
    remedy =
      "Resolve the existing unmanaged placement first; prism-ds never overwrites an " +
      "unmanaged skill.";
  } else {
    remedy = "Review the failures and re-run when resolved.";
  }
  process.stdout.write(`\nRemedy: ${remedy}\nNothing was spawned or written.\n`);
}

function reportSkillsResult(action, skillId, scope, result) {
  if (!result.ok) {
    process.stdout.write(`Skills ${action} failed for ${skillId}\n\n`);
    for (const failure of result.failures ?? []) process.stdout.write(`  ${failure}\n`);
    process.stdout.write("\nThe upstream CLI may have run; no automatic rollback was attempted.\n");
    return;
  }
  process.stdout.write(
    result.executed === true
      ? `Skills ${action} completed for ${skillId} (${scope} scope, ${result.revision ?? "unknown revision"}).\n`
      : `Skills ${action} verified no-op for ${skillId} (${scope} scope).\n`,
  );
  if (result.storePath) process.stdout.write(`  store: ${result.storePath}\n`);
}

async function runSkillsMutationCommand(action, argv) {
  const name = `skills ${action}`;
  const input = readArguments(name, argv, skillsHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  const [skillId = ""] = positionals;
  if (skillId.trim() === "") {
    failUsage(name, `${name} requires a <catalog-id>.`, input);
    return;
  }
  const { agent: agents, cwd } = options;
  if (agents.length === 0) {
    failUsage(name, `${name} requires at least one --agent <id>.`, input);
    return;
  }
  const { MIN_SKILLS_NODE_VERSION, SKILL_AGENT_IDS, executeSkillOperation, planSkillOperation } =
    await import("../../skills.mjs");
  const invalid = [...new Set(agents.filter((agent) => !SKILL_AGENT_IDS.includes(agent)))];
  if (invalid.length > 0) {
    failUsage(
      name,
      `Unsupported skill agent(s): ${invalid.join(", ")}. Allowed agents: ` +
        `${SKILL_AGENT_IDS.join(", ")}.`,
      input,
    );
    return;
  }
  const scope = options.global ? "global" : "project";
  const plan = await planSkillOperation({ action, skillId, cwd, scope, agents });
  if (!plan.ok) {
    finish(
      name,
      input,
      { mode: "preview", ...plan },
      {
        nextSteps: [
          {
            label: "See the catalog and what is installed",
            command: commandLine("skills", "list", "--cwd", cwd),
          },
        ],
        report: () =>
          reportSkillsPlanFailure(action, plan, skillId, cwd, agents, MIN_SKILLS_NODE_VERSION),
      },
    );
    return;
  }
  if (options.dryRun || !options.yes) {
    const consentRequired = !options.dryRun;
    finish(
      name,
      input,
      { mode: consentRequired ? "preview" : "dry-run", ...plan },
      {
        ...(consentRequired ? { code: "confirmation-required" } : {}),
        report: () => {
          reportSkillsPlan(plan);
          process.stdout.write(
            consentRequired
              ? `\nSkills ${action} requires --yes; nothing was spawned or written.\n`
              : "\nDry run: nothing was spawned or written.\n",
          );
        },
      },
    );
    return;
  }
  const result = await executeSkillOperation({
    action,
    skillId,
    cwd,
    scope,
    agents,
    plan,
    confirmed: true,
  });
  finish(
    name,
    input,
    { mode: "execute", ...result },
    { report: () => reportSkillsResult(action, skillId, scope, result) },
  );
}

export async function runSkillsCommand(argv) {
  const [subcommand, ...rest] = argv;
  if (
    subcommand === undefined ||
    subcommand === "--help" ||
    subcommand === "-h" ||
    subcommand === "help"
  ) {
    process.stdout.write(skillsHelpText());
    return;
  }
  if (subcommand === "list") {
    await runSkillsListCommand(rest);
    return;
  }
  if (subcommand === "add" || subcommand === "update" || subcommand === "remove") {
    await runSkillsMutationCommand(subcommand, rest);
    return;
  }
  failUsage(
    "skills",
    `Unknown skills subcommand: ${subcommand}.` +
      didYouMean(subcommand, ["list", "add", "update", "remove"]),
    { json: rest.includes("--json") },
  );
}
