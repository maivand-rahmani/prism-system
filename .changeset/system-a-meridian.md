---
"@prism-system/ui-system-a": minor
---

System A becomes **Meridian**: warm chalk paper and ink, one deep verdigris signal,
an editorial Newsreader display hierarchy over Instrument Sans, mono data labels and
tabular figures, 4/7/10 geometry, 1px hairlines with 2px rules, flat paper surfaces
with reserved elevation, compact density, and functional motion with complete
reduced-motion coverage.

- Design tokens are rebuilt for light and dark themes. Dark is a separate composition:
  green-black canvas, bone text, bone primary actions, pastel-tuned status colors, and
  deeper true-black shadows. `src/styles/semantics.css` derives the field, footer,
  overlay, state, rule, disabled, soft-status, destructive, and metric roles from
  canonical tokens, adds `data-prism-density="compact|spacious"`, and provides the
  display-family, `maivand-a-numeric`, and `maivand-a-mono` typography roles.
- Typography is replaced: Newsreader for page/section titles, metric figures, and
  dialog titles; Instrument Sans for the interface; IBM Plex Mono for column headers,
  metric labels, fieldset legends, identifiers, and exact amounts. The package declares
  the families and fallbacks; consumers load the fonts.
- Component appearance is redesigned across the library: ink primary actions, recessed
  fields, pale-sage selection surfaces with 2px accent insets, underline tabs, ledger
  metrics, zebra data tables with mono end-aligned amounts, classification badges,
  opaque elevated overlays, and a precise 2px focus rule.
- The icon catalog keeps all fifty canonical names and the stable `${Name}Icon` API;
  the shared stroke weight moves to 1.5 with `currentColor`, one optical size, and
  reduced-motion-safe loading.
- The optional catalog is completed: `TagGroup`, `ListBox`, `TreeView`, `TimeField`,
  `RangeSlider`, `DateRangePicker`, and `FileDropzone` now ship with real behavior,
  Meridian styling, public exports, runtime entries, and descriptor entries. System A
  declares all thirty-one optional capabilities.

Compatibility: required component names, required props, variants, and compound
members are unchanged; this is a visual identity change. The generated manifest still
declares the newly added optional component names, so install or upgrade a `prism-ds`
reader that knows them before upgrading this system.
