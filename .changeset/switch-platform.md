---
"@prism-system/tools": patch
"@prism-system/native-core": patch
"@prism-system/ui-system-plr-native": patch
---

`prism-ds switch` refuses a package of the other platform instead of replacing a web package
with a React Native one. The React Native READMEs read tokens from `DesignSystem.tokens`, so an
app can switch its system later without editing its imports.
