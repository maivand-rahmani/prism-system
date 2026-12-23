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
  reaches portaled surfaces. Destructive `Button` text and a plain `Tooltip.Trigger` are
  readable.
- System B: the text of `Timeline` stands beside its rail instead of inside it, `Alert` parts
  get their own type and spacing, and an invalid `Select` and a disabled `Select`, `Input` or
  tab look it.
- System A: the spinner of a loading `Button` and the dot of a `Badge` are drawn.
- Systems A and B: a focused tab panel shows a focus ring, and in Safari so do the date and
  time fields.
- System PLR: the days of the neighboring months in `Calendar` reach AA contrast.
- All systems: a named `Avatar` is exposed as an image and `Toast.Viewport` as a region,
  so their labels are valid ARIA.
