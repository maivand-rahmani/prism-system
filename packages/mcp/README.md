# @prism-system/mcp

A [Model Context Protocol](https://modelcontextprotocol.io) server for Prism design systems.
It lets a coding agent read what a project **really has installed**: components, variants,
tokens, icons, recipes, the project's own components, documents, and diagnostics. It is
read-only until you allow a change, and it contains no language model.

The answers come from the installed packages through the same operations as the
[`prism-ds`](https://www.npmjs.com/package/@prism-system/tools) command line, so the two never
disagree.

## Start it

> **Not on npm yet.** Until the first release, run the server from a clone of
> [prism-system](https://github.com/maivand-rahmani/prism-system): `pnpm install && pnpm build`,
> then use `node <clone>/packages/mcp/bin/prism-mcp.mjs` wherever this page says `prism-mcp`.

Node.js 22 or newer. An MCP client starts the server; you only tell the client the command:

```bash
prism-mcp [--cwd <workspace>] [--allow <command>]...
```

- `--cwd` is the workspace: every project and file the agent names must be inside it. The
  default is `CLAUDE_PROJECT_DIR`, or the folder the client starts the server in. In a monorepo point it
  at the root: each tool takes a `project` folder inside it.
- `--allow` names one kind of change the agent may apply, see [Changes](#changes).

### Claude Code

```bash
claude mcp add --transport stdio prism -- node <clone>/packages/mcp/bin/prism-mcp.mjs
claude mcp get prism
```

Run it in the project. With `--scope project` before the name, the entry goes to `.mcp.json`
and is shared with the team; each person approves it once inside Claude Code.

### Codex

```bash
codex mcp add prism -- node <clone>/packages/mcp/bin/prism-mcp.mjs --cwd <project>
```

or in `~/.codex/config.toml` (a project's `.codex/config.toml` works once the project is
trusted):

```toml
[mcp_servers.prism]
command = "node"
args = ["<clone>/packages/mcp/bin/prism-mcp.mjs", "--cwd", "<project>"]
# Needed only with --allow: installing packages can outlast the default 60 seconds.
tool_timeout_sec = 300
```

### OpenCode

`opencode.json` in the project, then `opencode mcp list`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "prism": {
      "type": "local",
      "command": ["node", "<clone>/packages/mcp/bin/prism-mcp.mjs"],
      "enabled": true
    }
  }
}
```

OpenCode 2 nests the servers one level deeper, `mcp.servers.prism`, and has `disabled`
instead of `enabled`.

### Another client

Any client that starts a local (stdio) server works. Give it the command, and `--cwd` when it
does not start servers in the project folder.

## Tools

| Tool                               | What the agent gets                                                                                                                          |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `project_status`                   | Installed systems and platforms, connection, project components and recipes, problems, other Prism projects of the workspace                 |
| `list_components`, `get_component` | Components of the system and of the project; for one: import, variants, sizes, prop types of the installed version, compatibility, documents |
| `list_tokens`, `list_icons`        | Token names with their CSS, Tailwind, or native form; icons the system ships                                                                 |
| `list_recipes`, `get_recipe`       | Tested screens and their source, with imports already pointed at the installed system                                                        |
| `read_docs`                        | Documents shipped with the system and the project's components                                                                               |
| `check_project`                    | Offline diagnosis and the repairs that apply                                                                                                 |
| `find_systems`                     | Published systems. The only read tool that uses the network                                                                                  |
| `preview_change`                   | The exact plan of a change: files, diffs, dependencies. Changes nothing                                                                      |
| `apply_change`                     | Applies a previewed plan. Exists only with `--allow`                                                                                         |

## Changes

Two things must both be true before a file changes:

1. **You allowed the command when the server was started**, for example
   `--allow connect --allow "components create"`. The commands are `connect`, `use`, `install`,
   `upgrade`, `switch`, `remove`, `components create`, and `recover`.
2. **You confirm the exact plan.** The server asks through the client, not through the agent,
   and shows the affected files. The agent has no argument that would answer instead of you.

A plan works once. If the project changed after the preview, nothing is applied and the agent
has to preview again. Paths outside the workspace are refused, also through symbolic links.

A client that cannot show the question gets a refusal with the matching `prism-ds` command,
which you can run in a terminal yourself. Agent skills and the update of `prism-ds` itself are
never offered: they would change the agent's own instructions and tools.

## What was checked

`pnpm quality:mcp` installs the packed server into a clean project and drives it with the
official client library over both current protocol versions (2025 and 2026-07-28).

Real clients were tried by hand on 2026-12-23. A scripted model chose the tools, so no AI
model has been evaluated with this server.

| Client              | Result                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Codex 0.180.0       | Reads; its terminal screen showed the confirmation and the change was applied. `codex exec` cannot confirm and cancels a change |
| OpenCode 1.19.6     | Reads and previews. It cannot show the question, so a change ends with the terminal command                                     |
| Claude Code 2.1.357 | Connects (`claude mcp get`). No session was run, so its confirmation dialog is unchecked                                        |

The setup for OpenCode 2 follows its documentation and was not run.

## Use it from code

`createPrismServer({ workspace, allow })` returns the server without a transport:

```js
import { createPrismServer, createWorkspace } from "@prism-system/mcp";

const server = createPrismServer({ workspace: createWorkspace("/path/to/project"), allow: [] });
```
