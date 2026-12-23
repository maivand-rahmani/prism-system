---
"@prism-system/ui-core": minor
"@prism-system/ui-system-a": minor
"@prism-system/ui-system-b": minor
"@prism-system/ui-system-plr": minor
---

Components follow the direction of the page. Select, Tabs, RadioGroup, DropdownMenu,
ToggleGroup, and Toolbar no longer write `dir="ltr"` into a right-to-left page; their arrow
keys and popups use the direction around them and react when it changes. An explicit `dir`
still wins. TreeView swaps its horizontal arrow keys in right-to-left content.

In System PLR, `DirectionProvider` still sets the direction for everything inside it, and
without it a component also follows a `dir` set on a part of the page.

The ES module build is split per component, icon, and System PLR product file, so an application ships only what it
imports: one `Button` costs about 2 KB of compressed JavaScript instead of 83 KB. Every
public import, the CommonJS build, and the stylesheet stay the same.

In Next.js a Server Component that imports from a system ships only the components it renders.
Turbopack and webpack find client code differently, so the package root, `./icons`, and
`./product` now have a second ES form for webpack, chosen by the `webpack` export condition.

The published types name every package they use in `dependencies`, so they also resolve in an
install without hoisting.

`@prism-system/ui-core` adds `ToggleGroupRoot`, `ToolbarRoot`, `ToolbarToggleGroupRoot`, and
`logicalKey`.
