---
"@prism-system/ui-core": patch
"@prism-system/ui-system-a": patch
"@prism-system/ui-system-b": patch
"@prism-system/ui-system-plr": patch
---

`Select`, `DropdownMenu`, `RadioGroup`, and `Tabs` follow `<html dir="rtl">`. Without an
explicit `dir` they used to turn themselves back to left-to-right, so their text and arrow
keys went the wrong way. An explicit `dir` still wins, and `useReadingDirection` in
`@prism-system/ui-core` gives a custom component the same value.
