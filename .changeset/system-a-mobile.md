---
"@prism-system/ui-system-a": minor
---

System A now adapts to touch and narrow viewports without changing the Meridian
identity. A coarse-pointer layer raises every interactive target to the 44px floor
(density cannot undercut it), text-entry controls get a 16px mobile floor, hover is
gated to fine pointers and replaced by press feedback, and floating surfaces respect
`dvh` and safe-area insets. Dialog becomes a phone bottom sheet; Toast, Popover,
Tooltip, DropdownMenu, Select, and Combobox fit the visible viewport; Tabs,
Breadcrumbs, and Toolbar become contained scroll rails; Table ships a scroll wrapper;
forms, selection controls, navigation, and data rows take touch sizing.

The Showcase and Reference App gain viewport/safe-area/theme boot, dynamic viewport
shells, mobile navigation, and app-owned table wrappers. Required APIs, compound
members, desktop geometry, both themes, and the current contract remain unchanged.
