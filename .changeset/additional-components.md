---
"@prism-system/contract": minor
"@prism-system/ui-system-a": minor
"@prism-system/ui-system-b": minor
"@prism-system/ui-system-plr": minor
---

Projects can add their own components next to the contract. `prism.components.json` describes
them, `@prism-system/contract/kit` validates and scaffolds them, and `createCatalog` lists them
together with contract components and system extensions.

Every system stylesheet also declares its tokens under system-neutral names, for example
`--prism-color-text-primary`, so a project's component follows whichever system is installed.
Existing variables are unchanged.
