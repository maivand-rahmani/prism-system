# @prism-system/contract

The platform-neutral half of Prism. It holds what the web and React Native packages,
Studio, the CLI, MCP, and the generators must agree on, and nothing that draws.

It has no runtime dependency and imports neither the DOM, CSS, Radix, nor React Native.

| Entry                                 | Contents                                                                                     |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `@prism-system/contract`              | Component and icon vocabulary, platform expectations, shared semantic props                  |
| `@prism-system/contract/tokens`       | Validation, resolution, diff, contrast, and web and native rendering of `tokens.source.json` |
| `@prism-system/contract/tokens/color` | Color parsing, compositing, and contrast without the rest of the engine                      |
| `@prism-system/contract/catalog`      | Native manifest and recipe index validation, and `createCatalog`                             |
| `@prism-system/contract/kit`          | Additional components of a project: validation, source check, and scaffold                   |
| `@prism-system/contract/react`        | Controlled-state and disclosure hooks that work on every platform                            |

## Components and platforms

```ts
import {
  NATIVE_CORE_COMPONENTS,
  REQUIRED_COMPONENTS,
  platformExpectation,
} from "@prism-system/contract";

platformExpectation("Slider");
// { web: "required", native: { level: "core", parity: "adapted", note: "Reports a number…" } }
```

These lists describe the contract, never availability. A component is available on a
platform only when the installed package's manifest declares it.

## Tokens

```ts
import {
  inspectTokenSource,
  resolveTokenSource,
  toNativeTokens,
} from "@prism-system/contract/tokens";

const { issues } = inspectTokenSource(draft); // every problem, each with a token path
const resolved = resolveTokenSource(draft); // CSS literals, references resolved
const native = toNativeTokens(resolved); // dp, ms, bezier points, boxShadow layers
```

A value without a faithful native form, such as `90vw` or `steps(4)`, is reported with its
path. It is never approximated silently.

## Catalog

```ts
import { createCatalog, parseRecipeIndex } from "@prism-system/contract/catalog";

const catalog = createCatalog({ manifests, kits, recipes: parseRecipeIndex(index).recipes });
```

`createCatalog` joins the manifests a tool really has with the project's own component kits
and the recipe index: systems by platform, availability per component, and whether each
recipe can run on each package. Contract, system, and project components share one list.

## Additional components

A project declares its own components in `prism.components.json`; the contract does not
change. This entry reads and writes no file itself, so a CLI, an MCP server, or a build step
supplies the file access.

```ts
import {
  inspectKitSources,
  parseComponentKit,
  scaffoldComponent,
} from "@prism-system/contract/kit";

const { files, component } = scaffoldComponent({
  name: "WeekStreak",
  summary: "Shows which days of a week a habit was kept.",
  platforms: ["web", "native"],
});
const issues = inspectKitSources(parseComponentKit(document), readFile);
```
