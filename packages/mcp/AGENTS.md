# AGENTS.md — @prism-system/mcp

Package-local instructions. Read the repository root `AGENTS.md` first. What the server does
and how a client starts it is in [README.md](README.md).

## Boundaries

- **No design-system logic here.** Every fact and every change goes through
  `createPrismOperations` from `@prism-system/tools`, or the rules in
  `@prism-system/contract`. If a tool needs something new, add it there, so that the CLI has
  it too.
- No list of components, tokens, icons, or commands of a system is written down here.
- No language model, no telemetry, no network except `find_systems` and the changes that
  install packages.
- stdout belongs to the protocol. Messages for a person go to stderr.

## Safety rules

- A new tool is read-only unless it is `apply_change`. Mark it with its annotations.
- A change needs both `--allow <command>` and a confirmation that the client shows to a
  person. Never accept a "confirmed" argument from the agent, and never fall back to applying
  when a client cannot ask.
- Resolve every path from the agent through `workspace.contain`.
- A plan id is single use, and the operation compares the project with the preview before it
  writes.
- `skills` and `self-update` stay out: they change the agent's own instructions and tools.

## Shape of an answer

The first text block is one JSON object. Code, documents, and diffs follow as plain text
blocks, not escaped inside the JSON. Say what is missing and which tool to call next; an
unavailable component is an answer, not an empty list.

## Files

- `src/reading.mjs`: the read tools. `src/changes.mjs`: preview and apply.
- `src/workspace.mjs`: the folder boundary. `src/run.mjs`: the command line.
- `src/contract-types.mjs`: prop types, parsed from the installed declarations.

## Checks

```bash
node --test packages/mcp/test/*.test.mjs   # after pnpm build
pnpm quality:mcp                           # the packed server in a clean project
```

When a client changes its setup or its confirmation, update the README table with the version
that was really tried.
