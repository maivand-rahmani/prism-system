---
"@prism-system/ui-system-a": patch
"@prism-system/ui-system-b": patch
"@prism-system/ui-system-plr": patch
---

`Checkbox`, `Switch`, and `RadioGroup` inside a form no longer widen a right-to-left page. The
hidden input that holds the form value stays one pixel in size instead of the control's width.
