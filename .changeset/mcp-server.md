---
"@prism-system/mcp": minor
"@prism-system/contract": minor
---

Add `@prism-system/mcp`, a Model Context Protocol server for Claude Code, Codex, OpenCode, and
other clients. A coding agent reads the components, tokens, icons, recipes, documents, and
diagnostics that the project really has installed. Changes are off by default: a command has to
be allowed when the server is started, and the user confirms the exact plan in the client.

`@prism-system/contract/catalog` exports `SYSTEM_PLACEHOLDER` and `applySystem`, which point the
source of a recipe at the installed design system.
