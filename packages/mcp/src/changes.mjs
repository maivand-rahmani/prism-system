/**
 * Changes to a project: a preview anyone may ask for, and an apply step that
 * needs two separate yeses.
 *
 * 1. The person who configures the server names the command with `--allow`.
 * 2. The person at the client confirms the exact plan. The question goes through
 *    the protocol (elicitation), so an agent cannot answer it with an argument.
 *
 * Planning, drift detection, and writing belong to `createPrismOperations`:
 * applying plans again and refuses when anything differs from the preview. Each
 * definition here only maps the arguments of a command to that pair of methods.
 */

import { randomUUID } from "node:crypto";

import { PLATFORMS } from "@prism-system/contract";
import { acceptedContent, inputRequired, inputResponse } from "@modelcontextprotocol/server";
import { COMMANDS, collectFileDiffs, commandLine } from "@prism-system/tools";
import * as z from "zod/v4";

import { respond, respondFailure, textBlock } from "./results.mjs";

/** Previews kept for confirmation. An older one has to be previewed again. */
const PLAN_LIMIT = 20;
/** Total diff text of one preview; the files are always listed in full. */
const DIFF_LIMIT = 40_000;

const text = (description) => z.string().min(1).optional().describe(description);

/** Every argument a change can take. A command uses only the ones it names. */
const ARGUMENTS = {
  package: text('Design-system package or id, such as "system-plr".'),
  version: text("Exact version. Required by upgrade and switch."),
  css: text("The project's main CSS file, relative to the project."),
  tailwind: z.boolean().optional().describe("use: also load the Tailwind bridge from css."),
  strict: z.boolean().optional().describe("Whether literal styles count as errors."),
  name: text('components create: PascalCase name, such as "HabitRing".'),
  summary: text("components create: one sentence that says what the component shows."),
  category: text('components create: kebab-case category, such as "data-display".'),
  platforms: z.array(z.enum(PLATFORMS)).min(1).optional().describe("components create."),
  directory: text("components create: folder for the new files, relative to the project."),
  action: text("recover: id of a repair from check_project."),
};

const mutation = (kind, names) => ({
  arguments: names,
  request: ({ package: packageName, version, css, tailwind, strict }) => ({
    kind,
    packageName,
    version,
    cssPath: css,
    tailwind,
    strict,
  }),
  preview: (prism, request) => prism.previewMutation(request),
  apply: (prism, request, preview) => prism.executeMutation(request, preview),
});

/**
 * The commands of `prism-ds` that the server can plan. `skills` and `self-update`
 * are missing on purpose: they change the agent's own instructions and tools.
 */
const CHANGES = {
  connect: mutation("connect", ["package", "strict"]),
  use: mutation("use", ["package", "version", "css", "tailwind", "strict"]),
  install: mutation("install", ["package", "version"]),
  upgrade: mutation("upgrade", ["package", "version", "strict"]),
  switch: mutation("switch", ["package", "version", "css"]),
  remove: mutation("remove", ["package", "css"]),
  "components create": {
    arguments: ["name", "summary", "category", "platforms", "directory"],
    request: ({ name, summary, category, platforms, directory }) => ({
      name,
      summary,
      category,
      platforms,
      directory,
    }),
    preview: (prism, request) => prism.previewComponent(request),
    apply: (prism, _request, preview) => prism.createComponent(preview),
  },
  recover: {
    arguments: ["action", "package", "css"],
    request: ({ action, package: packageName, css }) => ({
      actionId: action,
      packageName,
      cssPath: css,
    }),
    preview: (prism, request) => prism.previewRecoveryAction(request),
    apply: (prism, request, preview) => prism.executeRecoveryAction(request, preview),
  },
};

export const ALLOWABLE_COMMANDS = Object.freeze(Object.keys(CHANGES));

/** Arguments typed as plain words after the command, in their order. */
const POSITIONALS = {
  "components create": ["name"],
  recover: ["package"],
};
const POSITIONALS_BY_DEFAULT = ["package", "version"];

/** The same change as a command that a person can run in a terminal. */
export function terminalCommand(command, input, directory) {
  const positionals = POSITIONALS[command] ?? POSITIONALS_BY_DEFAULT;
  const words = positionals.map((name) => input[name]).filter(Boolean);
  const options = CHANGES[command].arguments
    .filter((name) => !positionals.includes(name) && input[name] !== undefined)
    .flatMap((name) => {
      const value = input[name];
      if (typeof value === "boolean") return [value ? `--${name}` : `--no-${name}`];
      return [`--${name}`, Array.isArray(value) ? value.join(",") : value];
    });
  return commandLine(...command.split(" "), ...words, "--cwd", directory, ...options);
}

/** Arguments of another command are a misunderstanding, not something to ignore. */
function assertArguments(command, input) {
  const { arguments: accepted } = CHANGES[command];
  const unused = Object.keys(input).filter(
    (name) => input[name] !== undefined && !accepted.includes(name),
  );
  if (unused.length > 0) {
    throw new Error(
      `"${command}" does not take ${unused.join(", ")}. It takes: ${accepted.join(", ")}.`,
    );
  }
}

/* -------------------------------------------------------------------------- */
/* Describing a plan                                                          */
/* -------------------------------------------------------------------------- */

const effectsOf = (preview) => preview.plannedChanges ?? preview.changes ?? [];

/** Command lines of the package manager that the plan would run. */
function managerCommands(preview) {
  const commands = effectsOf(preview).map(({ command }) => command);
  const all = [preview.command, ...commands].filter((command) => Array.isArray(command?.args));
  return [...new Set(all.map(({ manager, args }) => [manager, ...args].join(" ")))];
}

function describePlan(workspace, preview) {
  const files = collectFileDiffs(effectsOf(preview)).map((file) => ({
    ...file,
    path: workspace.nameOf(workspace.contain(file.path)),
  }));
  return { files, runs: managerCommands(preview) };
}

const fileRow = ({ path, added, removed }) => ({ path, added, removed });

const planMessage = ({ command, project, files, runs }) =>
  [
    `Prism: apply "${command}" in ${project === "." ? "this project" : project}?`,
    ...(files.length > 0 ? ["Files:"] : []),
    ...files.map(({ path, added, removed }) => `  ${path} (+${added} -${removed})`),
    ...(runs.length > 0 ? ["Runs:"] : []),
    ...runs.map((line) => `  ${line}`),
  ].join("\n");

/* -------------------------------------------------------------------------- */
/* Previewing and applying                                                    */
/* -------------------------------------------------------------------------- */

const confirmation = z.object({
  confirm: z.boolean().meta({ title: "Apply this change" }),
});

/** What to do with a good plan, for the agent that asked. */
function nextStep(command, plan, allow) {
  if (allow.includes(command)) {
    return `Show the plan to the user, then call apply_change with plan "${plan.id}".`;
  }
  return (
    `This server may not apply "${command}". The user can run the terminal command, or start ` +
    `the server with --allow "${command}".`
  );
}

export function createChanges({ workspace, allow }) {
  const plans = new Map();
  /** Two changes at once could each pass the drift check and overwrite the other. */
  let queue = Promise.resolve();

  function remember(plan) {
    plans.set(plan.id, plan);
    if (plans.size > PLAN_LIMIT) plans.delete(plans.keys().next().value);
  }

  async function previewChange(
    { command, project: _project, ...input },
    { name, prism, directory },
  ) {
    assertArguments(command, input);
    const change = CHANGES[command];
    const request = change.request(input);
    const preview = await change.preview(prism, request);
    const terminal = terminalCommand(command, input, directory);
    if (preview.ok !== true) {
      const { blockers = [] } = preview.compatibility ?? {};
      return respondFailure(prism, command, preview, { command, blockers });
    }
    const plan = {
      id: randomUUID(),
      command,
      project: name,
      terminal,
      ...describePlan(workspace, preview),
      apply: () => change.apply(prism, request, preview),
      explainFailure: (result) => respondFailure(prism, command, result, { command }),
    };
    const isEmpty = plan.files.length === 0 && plan.runs.length === 0;
    if (!isEmpty && allow.includes(command)) remember(plan);
    const { compatibility } = preview;
    return respond(
      {
        command,
        project: name,
        changesNothing: isEmpty,
        ...(isEmpty || !allow.includes(command) ? {} : { plan: plan.id }),
        files: plan.files.map(fileRow),
        runs: plan.runs,
        warnings: [...(preview.warnings ?? []), ...(compatibility?.warnings ?? [])],
        terminalCommand: terminal,
        ...(isEmpty ? {} : { next: nextStep(command, plan, allow) }),
      },
      ...diffBlocks(plan.files),
    );
  }

  async function applyConfirmed(plan) {
    const result = await plan.apply();
    if (result.ok !== true) return plan.explainFailure(result);
    return respond({
      applied: true,
      command: plan.command,
      project: plan.project,
      files: plan.files.map(fileRow),
      runs: plan.runs,
      next: "Call check_project to see the state of the project.",
    });
  }

  /** Runs twice for one change: first it asks, then it reads the answer. */
  async function applyChange({ plan: id }, { canAsk, inputResponses }) {
    const plan = plans.get(id);
    if (plan === undefined) {
      throw new Error("There is no such plan any more. Call preview_change again.");
    }
    if (!canAsk) {
      throw new Error(
        "This client cannot ask the user to confirm, so nothing was changed. The user can run: " +
          plan.terminal,
      );
    }
    // The answer is stored under the plan's own id, so it cannot confirm another plan.
    const answer = inputResponse(inputResponses, id);
    if (answer.kind === "missing") {
      return inputRequired({
        inputRequests: {
          [id]: inputRequired.elicit({
            message: planMessage(plan),
            requestedSchema: confirmation,
          }),
        },
      });
    }
    plans.delete(id);
    if (acceptedContent(inputResponses, id, confirmation)?.confirm !== true) {
      return respond({ applied: false, reason: "The user did not confirm. Nothing was changed." });
    }
    const run = queue.then(() => applyConfirmed(plan));
    queue = run.catch(() => {});
    return run;
  }

  return { previewChange, applyChange };
}

/** Diffs in the order of the plan, until the reader has had enough. */
function diffBlocks(files) {
  let left = DIFF_LIMIT;
  return files.flatMap(({ path, diff }) => {
    if (left <= 0) return [];
    const limit = left;
    left -= diff.length;
    return [textBlock(path, diff, limit)];
  });
}

const writes = [...new Set(ALLOWABLE_COMMANDS.flatMap((name) => COMMANDS[name].writes))];

export const PREVIEW_TOOL = {
  name: "preview_change",
  title: "Preview a Prism change",
  description:
    "The exact plan of one change, with a diff of every file, and without changing anything. " +
    `Commands: ${ALLOWABLE_COMMANDS.map((name) => `${name} (${COMMANDS[name].summary})`).join(" ")}`,
  input: {
    command: z.enum(ALLOWABLE_COMMANDS),
    ...ARGUMENTS,
  },
};

export const APPLY_TOOL = {
  name: "apply_change",
  title: "Apply a Prism change",
  description:
    "Apply a plan from preview_change. The user is asked to confirm it first, and a project " +
    `that changed since the preview is left alone. Can write: ${writes.join(", ")}.`,
  input: { plan: z.string().describe("The plan id from preview_change.") },
};
