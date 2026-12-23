/**
 * The `prism-ds` command catalog: what each command is for, what it may touch,
 * and the arguments it accepts.
 *
 * This is the single description behind argument parsing, the grouped help, and
 * `prism-ds help --json`, so another front end (an MCP server, shell completion)
 * can tell a read-only command from one that changes a project without copying a
 * list. It is data only: no imports, no I/O.
 */

/** Goals shown in the grouped help, in the order a new project meets them. */
export const COMMAND_GROUPS = Object.freeze([
  { id: "discover", title: "Find a design system" },
  { id: "setup", title: "Set up a project" },
  { id: "build", title: "Build with the installed system" },
  { id: "verify", title: "Check and repair" },
  { id: "change", title: "Change or remove a system" },
  { id: "tooling", title: "Agent skills and prism-ds itself" },
]);

/** What a command may write. An empty list means it is read-only. */
const WRITES = Object.freeze({
  dependencies: "dependencies",
  config: "consumer-config",
  agents: "agents-md",
  css: "named-css-file",
  imports: "reviewed-imports",
  skills: "agent-skills",
  cli: "prism-ds",
  components: "component-files",
  kit: "prism.components.json",
});

const PREVIEW = ["dry-run", "diff"];
const PEERS = ["with-entry", "peer"];

const command = (definition) =>
  Object.freeze({
    network: false,
    writes: [],
    /** `none` (read-only), `invocation` (running it is the consent), or `yes-flag`. */
    confirmation: "none",
    maxPositionals: 0,
    booleans: [],
    values: [],
    repeatable: [],
    ...definition,
  });

const SKILL_CHANGE = {
  group: "tooling",
  network: true,
  writes: [WRITES.skills],
  confirmation: "yes-flag",
  maxPositionals: 1,
  booleans: ["global", "dry-run", "yes", "json"],
  values: ["cwd"],
  repeatable: ["agent"],
};

/** Every command, keyed by the words typed after `prism-ds`. */
export const COMMANDS = Object.freeze({
  search: command({
    group: "discover",
    summary: "Search or list the published design systems.",
    usage: "[query...] [--registry <url>] [--size <1..250>] [--json]",
    network: true,
    maxPositionals: Number.MAX_SAFE_INTEGER,
    booleans: ["json"],
    values: ["registry", "size"],
  }),
  info: command({
    group: "discover",
    summary: "Inspect one published system before installing it.",
    usage: "<package-or-id> [version] [--registry <url>] [--json]",
    network: true,
    maxPositionals: 2,
    booleans: ["json"],
    values: ["registry"],
  }),
  use: command({
    group: "setup",
    summary: "Install, verify, and connect a system in one step.",
    usage: "<package-or-id> [version] --cwd <root> [options]",
    network: true,
    writes: [WRITES.dependencies, WRITES.config, WRITES.agents, WRITES.css, WRITES.skills],
    confirmation: "invocation",
    maxPositionals: 2,
    booleans: [
      "strict",
      "save-dev",
      "save-prod",
      "exact",
      "check-usage",
      "tailwind",
      ...PREVIEW,
      "json",
      "no-skills",
    ],
    values: ["cwd", "registry", "css"],
    repeatable: ["ignore", ...PEERS, "skill-agent"],
  }),
  install: command({
    group: "setup",
    summary: "Install a system without connecting it.",
    usage: "<package-or-id> [version] --cwd <root> [options]",
    network: true,
    writes: [WRITES.dependencies],
    confirmation: "invocation",
    maxPositionals: 2,
    booleans: ["save-dev", "save-prod", "exact", "dry-run", "json"],
    values: ["cwd", "registry"],
    repeatable: PEERS,
  }),
  connect: command({
    group: "setup",
    summary: "Configure an already-installed system in a project.",
    usage: "[package] --cwd <root> [--strict|--no-strict] [--check|--dry-run] [--diff] [--json]",
    writes: [WRITES.config, WRITES.agents],
    confirmation: "invocation",
    maxPositionals: 1,
    booleans: ["strict", "check", ...PREVIEW, "json"],
    values: ["cwd"],
  }),
  "setup-tailwind": command({
    group: "setup",
    summary: "Load the Tailwind v4 bridge from one named CSS file.",
    usage: "--cwd <root> --css <file> [--check|--dry-run] [--diff] [--json]",
    writes: [WRITES.css],
    confirmation: "invocation",
    booleans: ["check", ...PREVIEW, "json"],
    values: ["cwd", "css"],
  }),
  config: command({
    group: "setup",
    summary: "Show or move where the project stores its configuration.",
    usage: "[package-json|design-system] --cwd <root> [--check|--dry-run] [--diff] [--json]",
    writes: [WRITES.config],
    confirmation: "invocation",
    maxPositionals: 1,
    booleans: ["check", ...PREVIEW, "json"],
    values: ["cwd"],
  }),
  components: command({
    group: "build",
    summary: "Component catalog, or one component in detail.",
    usage: "[name] --cwd <root> [--search <text>] [--available] [--platform web|native] [--json]",
    maxPositionals: 1,
    booleans: ["available", "json"],
    values: ["cwd", "search", "platform"],
  }),
  "components create": command({
    group: "build",
    summary: "Add a component of your own beside the system.",
    usage:
      '<Name> --cwd <root> --summary "<sentence>" [--platforms web,native] ' +
      "[--category <kebab>] [--directory <folder>] [--import <specifier>] [--dry-run] [--diff] " +
      "[--json]",
    writes: [WRITES.components, WRITES.kit],
    confirmation: "invocation",
    maxPositionals: 1,
    booleans: [...PREVIEW, "json"],
    values: ["cwd", "summary", "platforms", "category", "directory", "import"],
  }),
  "components check": command({
    group: "build",
    summary: "Check the components your project adds.",
    usage: "--cwd <root> [--json]",
    booleans: ["json"],
    values: ["cwd"],
  }),
  icons: command({
    group: "build",
    summary: "Icon catalog, or one icon with its import.",
    usage: "[name] --cwd <root> [--search <text>] [--available] [--platform web|native] [--json]",
    maxPositionals: 1,
    booleans: ["available", "json"],
    values: ["cwd", "search", "platform"],
  }),
  tokens: command({
    group: "build",
    summary: "Token names with their CSS and Tailwind mappings.",
    usage: "[group] --cwd <root> [--search <text>] [--platform web|native] [--json]",
    maxPositionals: 1,
    booleans: ["json"],
    values: ["cwd", "search", "platform"],
  }),
  recipes: command({
    group: "build",
    summary: "Recipes of the project and its packages, and what each one needs.",
    usage: "[id] --cwd <root> [--search <text>] [--available] [--platform web|native] [--json]",
    maxPositionals: 1,
    booleans: ["available", "json"],
    values: ["cwd", "search", "platform"],
  }),
  check: command({
    group: "verify",
    summary: "One offline health report for CI and agents.",
    usage: "--cwd <root> [--css <file>] [--entry <path-or-extension>] [--json]",
    booleans: ["json"],
    values: ["cwd", "css", "entry"],
  }),
  "check-usage": command({
    group: "verify",
    summary: "Validate strict usage in the project source.",
    usage: "--cwd <root> [--ignore <glob>] [--strict|--no-strict] [--json]",
    booleans: ["strict", "json"],
    values: ["cwd"],
    repeatable: ["ignore"],
  }),
  doctor: command({
    group: "verify",
    summary: "Diagnose installation, manifest, and configuration.",
    usage: "[package] --cwd <root> [--entry <path-or-extension>] [--json]",
    maxPositionals: 1,
    booleans: ["check", "dry-run", "json"],
    values: ["cwd", "entry"],
  }),
  recover: command({
    group: "verify",
    summary: "Explain what is wrong and run one reviewed repair.",
    usage:
      "[package] --cwd <root> [--css <file>] [--entry <entry>] [--action <id>] " +
      "[--dry-run|--yes] [--diff] [--json]",
    writes: [WRITES.config, WRITES.agents, WRITES.css],
    confirmation: "yes-flag",
    maxPositionals: 1,
    booleans: [...PREVIEW, "yes", "json"],
    values: ["cwd", "css", "entry", "action", "package"],
  }),
  upgrade: command({
    group: "change",
    summary: "Move the installed system to an exact version.",
    usage: "<package-or-id> <exact-version> --cwd <root> [options]",
    network: true,
    writes: [WRITES.dependencies, WRITES.config, WRITES.agents],
    confirmation: "invocation",
    maxPositionals: 2,
    booleans: ["strict", ...PREVIEW, "json"],
    values: ["cwd", "registry"],
    repeatable: PEERS,
  }),
  switch: command({
    group: "change",
    summary: "Replace the system after a usage-aware review.",
    usage: "<target> [version] --cwd <root> [--css <file>] [--dry-run|--yes] [--diff] [--json]",
    network: true,
    writes: [WRITES.dependencies, WRITES.config, WRITES.agents, WRITES.imports],
    confirmation: "yes-flag",
    maxPositionals: 2,
    booleans: [...PREVIEW, "yes", "json"],
    values: ["cwd", "registry", "css"],
    repeatable: PEERS,
  }),
  remove: command({
    group: "change",
    summary: "Remove an unused system and its generated integration.",
    usage: "[package] --cwd <root> [--css <file>] [--dry-run|--yes] [--diff] [--json]",
    network: true,
    writes: [WRITES.dependencies, WRITES.config, WRITES.agents],
    confirmation: "yes-flag",
    maxPositionals: 1,
    booleans: [...PREVIEW, "yes", "json"],
    values: ["cwd", "css"],
  }),
  "skills list": command({
    group: "tooling",
    summary: "Skill catalog and what is installed on disk.",
    usage: "--cwd <root> [--global] [--json]",
    booleans: ["global", "json"],
    values: ["cwd"],
  }),
  "skills add": command({
    ...SKILL_CHANGE,
    summary: "Install one skill for one agent.",
    usage: "<catalog-id> --cwd <root> --agent <id> [--global] [--dry-run|--yes] [--json]",
  }),
  "skills update": command({
    ...SKILL_CHANGE,
    summary: "Update one managed skill.",
    usage: "<catalog-id> --cwd <root> --agent <id> [--global] [--dry-run|--yes] [--json]",
  }),
  "skills remove": command({
    ...SKILL_CHANGE,
    summary: "Remove one managed skill.",
    usage: "<catalog-id> --cwd <root> --agent <id> [--global] [--dry-run|--yes] [--json]",
  }),
  "self-update": command({
    group: "tooling",
    summary: "Check for or install a newer prism-ds.",
    usage:
      "[--check] [--cwd <root>] [--global] [--manager npm|pnpm] [--registry <url>] " +
      "[--dry-run|--yes] [--json]",
    network: true,
    writes: [WRITES.cli],
    confirmation: "yes-flag",
    booleans: ["check", "global", "dry-run", "yes", "json"],
    values: ["cwd", "manager", "registry"],
  }),
});

/** Root command words, without the subcommands of `skills` and `components`. */
export const ROOT_COMMANDS = Object.freeze([
  ...new Set(Object.keys(COMMANDS).map((name) => name.split(" ")[0])),
]);

/** Option names a command accepts, in `--kebab` form. */
export function optionNames({ booleans, values, repeatable }) {
  const names = [...booleans, ...values, ...repeatable].map((name) => `--${name}`);
  return booleans.includes("strict") ? [...names, "--no-strict", "--help"] : [...names, "--help"];
}

/** JSON-ready description of every command, for agents and completion scripts. */
export function describeCommands() {
  return Object.entries(COMMANDS).map(([name, definition]) => ({
    name,
    group: definition.group,
    summary: definition.summary,
    usage: `prism-ds ${name} ${definition.usage}`,
    readOnly: definition.writes.length === 0,
    network: definition.network,
    writes: [...definition.writes],
    confirmation: definition.confirmation,
    options: optionNames(definition),
  }));
}
