---
"@prism-system/ui-system-a": patch
"@prism-system/ui-system-b": patch
"@prism-system/ui-system-plr": patch
---

Fix defects found by the first browser run of the component suites.

- System A: an icon button keeps its square size on a phone, the coarse hit area of
  `Switch` is centered, short `Tabs` labels reach the 44px target, and the `Switch` thumb
  and the text of `Accordion`, `Table`, `Select` and `RadioGroup` follow RTL. A `Dialog`
  no longer overflows a phone in a product without a global `box-sizing` reset, inactive
  `ToggleGroup` labels reach AA contrast, and `CheckboxGroup` keeps ARIA state on its
  checkboxes, where it is valid.
- System B: `Toast.Close` dismisses its toast, an icon button is 40px tall, `Input` no
  longer overflows at 320px, `Switch`, `Timeline`, `RadioGroup` and the toast close button
  follow RTL, and reduced motion stops the endless spinner and skeleton animations and
  reaches portaled surfaces. A focused `DatePicker` shows its ring in Safari. Destructive `Button` text and a plain `Tooltip.Trigger` are
  readable.
- Systems A and B: a focused tab panel shows a focus ring.
- All systems: a named `Avatar` is exposed as an image and `Toast.Viewport` as a region,
  so their labels are valid ARIA.
