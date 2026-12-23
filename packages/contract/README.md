# @prism-system/contract

The platform-neutral half of Prism. It holds what the web and React Native packages,
Studio, the CLI, MCP, and the generators must agree on, and nothing that draws.

It has no runtime dependency and imports neither the DOM, CSS, Radix, nor React Native.

| Entry                            | Contents                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------- |
| `@prism-system/contract`         | Component and icon vocabulary, platform expectations, shared semantic props                  |
| `@prism-system/contract/tokens`  | Validation, resolution, diff, contrast, and web and native rendering of `tokens.source.json` |
| `@prism-system/contract/catalog` | Native manifest and recipe index validation, and `createCatalog`                             |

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

const catalog = createCatalog({ manifests, recipes: parseRecipeIndex(index).recipes });
```

`createCatalog` joins the manifests a tool really has with the recipe index: systems by
platform, availability per component, and whether each recipe can run on each package.
