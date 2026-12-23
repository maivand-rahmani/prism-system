# @prism-system/recipes

Tested screens built from Prism components: shells, forms, sign-in, settings, dashboards,
lists, tables, and information pages. A recipe is source to copy and adapt. It is not a
component to install, and it holds no product logic.

| Entry                                | Contents                                                               |
| ------------------------------------ | ---------------------------------------------------------------------- |
| `@prism-system/recipes`              | The typed index and `loadRecipeSource`                                 |
| `@prism-system/recipes/recipes.json` | The same index as data, for `prism-ds`, MCP, and other tools           |
| `@prism-system/recipes/live`         | Live examples that run with any design system; for Showcase and Studio |

Browse them live in Showcase at `/recipes`.

## Copying a recipe

```ts
import { loadRecipeSource } from "@prism-system/recipes";

const files = await loadRecipeSource("settings", {
  systemPackage: "@prism-system/ui-system-plr",
});
// [{ name: "settings.tsx", code }, { name: "settings.module.css", code }]
```

Put the files next to each other. The source in this package imports the design system as
`prism:system`; `loadRecipeSource` replaces that one name with the real package and changes
nothing else. Moving to another system is the same replacement, because a recipe contains no
color, font, radius, or shadow.

- **Data** arrives through props as `loading`, `error`, or `ready`. Values are already formatted.
- **Actions** are callbacks. Those that save return a promise, and a rejected one keeps the input.
- **Text** is one `labels` object with English defaults, so translations replace it whole.

### React Native

`contact-form`, `settings`, and `record-list` also exist for React Native. Ask for them with
`platform: "native"` and a native system package. The data, actions, and labels are the same.
Your screen owns safe areas and the keyboard. These sources pass types and tests on React
Native's JavaScript; nobody has run them on a simulator or a phone yet.

## Compatibility

The index lists the exact components, icons, project components, and packages each source uses.
`createCatalog` from `@prism-system/contract/catalog` compares them with the installed
manifests and names what is missing. `verified` lists only checks that ran.

## A project's own recipes

A project can keep recipes in the same form, including ones built on its own components. See
`examples/habit-kit/recipes/habit-week` in the repository, which uses the `WeekStreak`
component declared in that project's `prism.components.json`.
