---
"@prism-system/contract": minor
"@prism-system/ui-core": minor
---

Add `@prism-system/contract`, the platform-neutral half of Prism: component and icon
vocabulary, native expectations, shared semantic props, the token engine with web and React
Native output, and the shared catalog and recipe metadata shapes.

`@prism-system/ui-core` now takes the vocabulary and the shared value types from it. Every
existing export of `@prism-system/ui-core` keeps its name, type, and value, so web consumers
change nothing.

The token source accepts optional `themes.*.color.accent`, `typography.family.display`, and
`motion.easing.spring` entries. Both themes must declare the same colors.
