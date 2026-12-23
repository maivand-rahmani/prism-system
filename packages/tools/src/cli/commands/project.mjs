/**
 * What a project adds to its design system: `components create`,
 * `components check`, and `recipes`.
 *
 * Only `components create` writes, only new files and `prism.components.json`,
 * and never over an existing file. Every backend is imported dynamically.
 */

import { posix, relative, sep } from "node:path";

import { commandLine, quoteArgument } from "../../outcome.mjs";
import { finish, finishError, readArguments } from "../command.mjs";
import { componentsCheckHelpText, componentsCreateHelpText, recipesHelpText } from "../help.mjs";

const write = (line = "") => process.stdout.write(`${line}\n`);

const displayPath = (root, path) => relative(root, path).split(sep).join("/");

/** `web: ready`, or why one installed package cannot use an entry. */
export function compatibilityLines(entry) {
  return entry.compatibility.map((item) => {
    if (item.status === "ready") return `${item.package}: ready`;
    if (item.status === "no-implementation") {
      return `${item.package}: no ${item.platform} implementation`;
    }
    const missing = [
      ...item.missingComponents,
      ...item.missingIcons,
      ...item.missingTokens,
      ...item.missingAdditional,
    ];
    return `${item.package}: missing ${missing.join(", ")}`;
  });
}

/* -------------------------------------------------------------------------- */
/* components create                                                          */
/* -------------------------------------------------------------------------- */

function reportCreate(result) {
  const { plan } = result;
  if (!result.ok) {
    write("Component was not created");
    write();
    for (const failure of result.failures) write(`  ${failure}`);
    return;
  }
  write(
    `${result.dryRun ? "Would create" : "Created"} ${plan.name} for ${plan.platforms.join(" and ")}:`,
  );
  write();
  for (const file of plan.files) {
    const action = file.before === null ? "new" : "update";
    write(`  ${action.padEnd(7)}${displayPath(plan.consumerRoot, file.path)}`);
  }
  const target = plan.component.platforms[plan.platforms[0]];
  write();
  write(`  import { ${plan.name} } from "${target.import}";`);
  for (const warning of result.warnings) write(`\n  Warning: ${warning}`);
}

export async function runComponentsCreateCommand(argv) {
  const input = readArguments("components create", argv, componentsCreateHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  const { createProjectComponent } = await import("../../project-components.mjs");
  const result = await createProjectComponent({
    cwd: options.cwd,
    name: positionals[0],
    summary: options.summary,
    category: options.category,
    platforms: options.platforms?.split(",").map((platform) => platform.trim()),
    directory: options.directory,
    importPath: options.import,
    dryRun: options.dryRun,
  });
  finish("components create", input, result, {
    ...(result.ok && !result.dryRun
      ? {
          nextSteps: [
            {
              label: `Replace the placeholder content of ${result.plan.name}, then check it`,
              command: commandLine("components", "check", "--cwd", options.cwd),
            },
            ...(result.plan.kit.isNew
              ? [
                  {
                    label: "Tell coding agents about it in AGENTS.md",
                    command: commandLine("connect", "--cwd", options.cwd),
                  },
                ]
              : []),
          ],
        }
      : {}),
    report: () => reportCreate(result),
  });
}

/* -------------------------------------------------------------------------- */
/* components check                                                           */
/* -------------------------------------------------------------------------- */

function reportCheck(result) {
  if (result.consumerRoot === null) {
    write(result.failures.join("\n"));
    return;
  }
  if (result.kits.length === 0) {
    write("This project adds no components of its own: there is no prism.components.json.");
    return;
  }
  for (const kit of result.kits) {
    const owner = kit.source === null ? "this project" : kit.source;
    write(`${kit.issues.length === 0 ? "PASS" : "FAIL"}  ${kit.id ?? "unreadable kit"} (${owner})`);
    for (const component of result.components.filter(({ kit: id }) => id === kit.id)) {
      write(`  ${component.name}  [${component.status}]  ${component.summary}`);
      for (const line of compatibilityLines(component)) write(`    ${line}`);
    }
  }
  if (result.systemError !== null) {
    write(`\nCompatibility was not checked: ${result.systemError}`);
  }
  if (result.failures.length > 0) {
    write("\nProblems:");
    for (const failure of result.failures) write(`  ${failure}`);
  }
}

export async function runComponentsCheckCommand(argv) {
  const input = readArguments("components check", argv, componentsCheckHelpText);
  if (input === null) return;
  const { checkProjectComponents } = await import("../../project-components.mjs");
  const result = checkProjectComponents({ cwd: input.options.cwd });
  finish("components check", input, result, {
    ...(result.ok && result.kits.length === 0
      ? {
          nextSteps: [
            {
              label: "Add a component that the design system does not have",
              command:
                `${commandLine("components", "create")} <Name> --summary "<sentence>" ` +
                `--cwd ${quoteArgument(input.options.cwd)}`,
            },
          ],
        }
      : {}),
    report: () => reportCheck(result),
  });
}

/* -------------------------------------------------------------------------- */
/* recipes                                                                    */
/* -------------------------------------------------------------------------- */

function reportRecipe(recipe) {
  write(`${recipe.id}  ${recipe.title}`);
  write(`  ${recipe.summary}`);
  write(`  category:       ${recipe.category}`);
  write(`  states:         ${recipe.states.join(", ")}`);
  write(`  accessibility:  ${recipe.accessibility.join(" ")}`);
  write(`  from:           ${recipe.source ?? "this project"}`);
  for (const [platform, target] of Object.entries(recipe.platforms)) {
    write(`  ${platform}: ${posix.join(recipe.directory, target.source)} (${target.export})`);
    write(`    components: ${target.components.join(", ")}`);
    if (target.icons.length > 0) write(`    icons:      ${target.icons.join(", ")}`);
    if (target.additional?.length > 0) write(`    additional: ${target.additional.join(", ")}`);
  }
  write("  compatibility:");
  for (const line of compatibilityLines(recipe)) write(`    ${line}`);
}

function reportRecipes(result) {
  if (result.requested !== null) {
    reportRecipe(result.requested);
    return;
  }
  if (result.sources.length === 0) {
    write("This project has no recipes: no package it declares ships any, and it has none itself.");
  } else {
    const sources = result.sources.map((source) =>
      source.package === null ? "this project" : `${source.package}@${source.version ?? "?"}`,
    );
    write(`${sources.join(", ")}: ${result.counts.total} recipe(s)`);
    write(`  ${result.counts.available} ready with ${result.package}@${result.version}`);
    if (result.filter) write(`  filter: ${result.filter.matched} match(es)`);
    for (const recipe of result.recipes) {
      write(
        `\n  ${recipe.id}  [${recipe.category}]  ${recipe.available ? "ready" : "not ready"}${
          recipe.source === null ? "  (this project)" : ""
        }`,
      );
      write(`    ${recipe.summary}`);
      if (!recipe.available) {
        for (const line of compatibilityLines(recipe)) write(`    ${line}`);
      }
    }
  }
  for (const problem of result.problems) write(`\nWarning: ${problem}`);
}

export async function runRecipesCommand(argv) {
  const input = readArguments("recipes", argv, recipesHelpText);
  if (input === null) return;
  const { options, positionals } = input;
  let result;
  try {
    const { listProjectRecipes } = await import("../../project-catalog.mjs");
    const { filterRecipeCatalog } = await import("../../catalog-query.mjs");
    const catalog = listProjectRecipes({
      cwd: options.cwd,
      id: positionals[0],
      platform: options.platform,
    });
    const isFiltered = options.search !== undefined || options.available;
    result = isFiltered
      ? filterRecipeCatalog(catalog, { search: options.search, available: options.available })
      : catalog;
  } catch (error) {
    finishError("recipes", input, "Recipe catalog failed", error);
    return;
  }
  finish("recipes", input, result, { report: () => reportRecipes(result) });
}
