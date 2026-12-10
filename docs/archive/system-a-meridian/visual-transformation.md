# Prism System A — Visual Transformation

Direction: **Meridian** (quiet premium × contemporary editorial × precision design).
Package: `@prism-system/ui-system-a`. Contract: version 4, unchanged.

---

## 1. Original visual weaknesses

The pre-redesign system was technically careful but visually generic. The baseline
showcase capture showed five specific problems:

1. **Default SaaS palette.** A cool blue-gray canvas, pure white cards, and a standard
   indigo action color. It could have belonged to any component library with a theme
   picker.
2. **No typographic point of view.** Inter was declared but not loaded, so the rendered
   interface fell back to system UI. Page titles, card titles, labels, and table cells
   shared one sans voice with small size changes as the only hierarchy.
3. **Card-grid monotony.** Every specimen and most surfaces were the same white rounded
   rectangle with the same 8px radius and the same low-alpha shadow. Metric, table, and
   form surfaces read as interchangeable boxes.
4. **Weak state character.** Selection used a pale accent tint, primary buttons used the
   accent fill, and focus was a soft 3px halo. States were legible but indistinct.
5. **No material depth.** White on gray does not create a surface hierarchy; the 5/8/12
   radii were close enough to read as one radius, and borders carried no editorial role.

## 2. New creative direction

**Meridian** treats a business operating system like a well-set financial publication:
warm paper, ink, one signal color, precise rules, and a clear typographic division of
labor. It is quiet because it removes noise, not because it removes contrast.

The direction is carried by four decisions:

- **Paper and ink surfaces.** Warm chalk canvas (`#f3f1ea`), warm paper raised surfaces
  (`#fbf9f4`), near-black ink (`#191c18`). Fields recede a half-step into the paper;
  card footers become a faint band rather than a second panel.
- **Ink primary actions.** The primary button is ink on paper. The verdigris accent is
  reserved for links, focus, selection, and data emphasis, so the primary action cannot
  be mistaken for decoration.
- **Editorial typography.** Newsreader carries page titles, section titles, metric
  figures, and dialog titles. Instrument Sans carries the interface. IBM Plex Mono
  carries table headers, metric labels, identifiers, and exact amounts.
- **Rules over boxes.** 1px hairlines organize; 2px rules mark editorial boundaries
  (metric tops, table head baselines, selected-row insets). Radii drop to 4/7/10, and
  default surfaces are flat.

## 3. Color strategy

### Light theme

| Role | Value | Reasoning |
| --- | --- | --- |
| Canvas | `#f3f1ea` | Warm chalk; paper, not screen white |
| Raised | `#fbf9f4` | Warm paper; white is deliberately avoided |
| Sunken | `#e9e6dc` | Recessed groups and disabled fields |
| Ink | `#191c18` | Near-black with a green undertone; 16.4:1 on raised |
| Secondary | `#4b5048` | 7.9:1 on raised |
| Muted | `#6b7064` | 4.8:1 on raised and 4.5:1 on canvas |
| Hairline | `#ded9cc` | A drawn line, not a shadow |
| Rule | `#c3bdad` | Editorial weight without a second color |
| Focus | `#0f5b52` | Deep verdigris; 2px rule, not a glow |
| Primary action | `#1b211c` | Ink; primary label 15.2:1 |
| Accent | `#23584c` | Verdigris for links and selection; 7.2:1 on canvas |
| Status | blue `#2f5f86`, green `#2e6b4c`, ochre `#8a5a16`, oxblood `#9b3a30` | Refined, mutually distinguishable, all ≥5.6:1 as text |

### Dark theme

Dark is a separate composition, not an inversion. The canvas is green-black
(`#0f1210`), raised surfaces are a warmer green-gray (`#161a17`), and text is bone
(`#ece9df`). The primary button inverts to **bone fill with ink text** (`#e7e4d9` /
`#13160f`) — a deliberate material change that keeps the action prominent without
putting a light accent on a dark page. Verdigris brightens to `#a4d4c4` for links and
selection. Status colors are pastel-tuned for dark text contrast (all ≥7.7:1). Shadows
become true-black and deeper; the scrim uses the sunken surface.

### What is not used

No gradients, no glow, no glass, no colored page washes, no random status colors, no
gradient text. The only gradients in the package are the existing translucent `:active`
state overlay and the skeleton's neutral shimmer.

## 4. Typography strategy

| Family | Role | Why |
| --- | --- | --- |
| **Instrument Sans** 400–700 | Interface, headings 3–6, buttons, forms, body | A contemporary grotesque with more character than Inter and a calm, slightly humanist texture at 13–14px |
| **Newsreader** 300–600 | Page titles, section titles, metric figures, dialog titles | An editorial serif with real optical sizes; it gives the system a publication voice without entering the body text |
| **IBM Plex Mono** 400/500 | Table headers, metric labels, fieldset legends, identifiers, amounts | A technical voice that aligns figures and marks data as data |

Scale: 11 / 12 / 13 / 14 / 16 / 19 / 24 / 32 px. Page title 32px Newsreader 400 at
`-0.02em`; section title 24px; component headings 19/16px Instrument Sans 600; body 14px
at 1.6; data labels 10px mono uppercase at `0.08em`.

The display face is deliberately limited to editorial hierarchy and figures. No serif
appears in body copy, forms, tables, or controls. No italics are used for emphasis, and
no small sans text receives negative tracking.

Consumers must load the families; the package declares family names and fallbacks. The
showcase self-hosts the latin variable files from `apps/showcase/public/fonts` with
`apps/showcase/app/fonts.css`.

## 5. Component redesign principles

1. **One anatomy per job.** A metric is a ledger column with a rule, not a card. A table
   header is a mono column label over a 2px rule, not a bold sans row. An alert is a
   status margin note, not a boxed card. Fields recess; overlays elevate.
2. **Selection is ink.** Checkboxes, radios, switches, sliders, tabs, and pagination
   active states use the ink action color. The verdigris accent marks links, focus, and
   selected surfaces — not every control.
3. **Focus is a rule.** Every interactive component uses a 2px focus ring at 2px offset
   (1px for fields), with the accent color. It is precise, visible, and consistent.
4. **Rules carry hierarchy.** Card headers get a bottom hairline, card footers a top rule
   and faint band, table heads a 2px baseline, metrics a 2px top rule, selected rows a
   2px inset.
5. **Data is typographic.** Amount cells use mono, tabular figures, and end alignment.
   Identifiers are mono. Table headers and metric labels are mono uppercase. This is the
   system's strongest local signature and it improves scanning.
6. **Density is explicit.** Compact and spacious modes remain; compact keeps 30px
   controls and 6px table padding. Nothing in the redesign assumes a roomy layout.

## 6. Theme decisions

- Both themes were designed together with the same surface hierarchy: canvas → raised →
  overlay, plus field and footer sub-surfaces.
- Dark is not an inversion: primary actions become bone, status colors become pastels,
  and shadows deepen. The accent brightens rather than desaturating.
- Overlays are always opaque in both themes. Dense data never shows through a menu.
- The dark scrim uses the sunken surface, not the light inverse, so a modal dims the
  green-black canvas instead of washing it.
- Reduced-motion coverage is global and per-component; no animation survives it.

## 7. Icon strategy

The fifty-name Lucide-backed catalog is retained because the vocabulary and public
names are correct and consumers depend on them. The presentation changes:

- one stroke weight, **1.5** (down from 1.75), for a finer editorial line at 14–16px;
- `currentColor` only, with muted treatment for adornments and secondary treatment for
  navigation;
- 14/16/20px slots, `-0.125em` optical alignment, one icon column in menus and lists;
- `LoadingIcon` remains the only self-animating glyph and stops under reduced motion;
- no custom icon set and no emoji-as-icon substitutions.

## 8. Visual validation

Validation was performed on the live showcase catalog (`/showcase/system-a`) in light
and dark themes, at desktop (1440px) and mobile (390px) widths, plus focused captures of
the data, form, overlay, selection, navigation, and feedback families.

### Before / after

The baseline capture shows the old cool-gray, white-card, indigo library. The after
captures show the same catalog rendered by the redesigned package.

| Before | After (light) |
| --- | --- |
| [![Before](./assets/before-light.png)](./assets/before-light.png) | [![After, light](./assets/after-light-required.png)](./assets/after-light-required.png) |

| After (dark) | Additional capabilities (dark) |
| --- | --- |
| [![After, dark](./assets/after-dark-required.png)](./assets/after-dark-required.png) | [![Additional, dark](./assets/after-dark-additional.png)](./assets/after-dark-additional.png) |

| Additional capabilities (light) | Mobile |
| --- | --- |
| [![Additional, light](./assets/after-light-additional.png)](./assets/after-light-additional.png) | [![Mobile](./assets/after-mobile-required.png)](./assets/after-mobile-required.png) |

The fixed Reference App dashboard inherits the palette, surfaces, and component anatomy
through the package tokens. The showcase additionally self-hosts the three typefaces;
consumers must load those families themselves (see the package README), so the Reference
App falls back to its declared system serif/sans where the fonts are not installed.

[![Reference App](./assets/after-reference-app.png)](./assets/after-reference-app.png)

### Interaction evidence

| Dialog (light) | Dialog (dark) |
| --- | --- |
| [![Dialog, light](./assets/after-light-dialog.png)](./assets/after-light-dialog.png) | [![Dialog, dark](./assets/after-dark-dialog.png)](./assets/after-dark-dialog.png) |

| Select open | Menu open |
| --- | --- |
| [![Select open](./assets/after-light-select.png)](./assets/after-light-select.png) | [![Menu open](./assets/after-light-menu.png)](./assets/after-light-menu.png) |

### Direction exploration

The three rendered directions used for the selection decision are preserved in
[exploration-directions.png](./assets/exploration-directions.png).

### Check matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Palette distinct from the original | pass | before/after captures; warm paper `#f3f1ea`, ink `#191c18`, verdigris `#23584c` replace cool gray and indigo |
| Typography hierarchy visible (display/interface/data) | pass | Newsreader page/section/metrics, Instrument Sans interface, IBM Plex Mono table heads/labels in both themes |
| Surface hierarchy (canvas/raised/field/footer/overlay) | pass | field surfaces are recessed, card footers banded, overlays opaque in light and dark |
| Geometry and rule hierarchy (4/7/10, 1px/2px) | pass | Foundations shape panel and rendered cards/inputs/overlays |
| Ink selection and reserved verdigris accent | pass | checked boxes/radios/switch/slider/tabs/pagination use ink; accent is limited to links, focus, selection surfaces |
| Hover/focus/active/disabled/invalid states | pass | focus ring and open Select captured; component CSS audit carries all states |
| Dark theme is a separate composition, not an inversion | pass | green-black canvas, bone text, bone primary action, pastel status colors, deeper shadows |
| Reduced motion | pass | static audit: every keyframed component file contains a `prefers-reduced-motion` block; base reset covers roots |
| Contract and accessibility preserved | pass | required names, props, variants, compound members unchanged; `ds:check`, typecheck, lint, tests green |
| Responsive behavior | pass | 390px capture stacks the catalog without horizontal overflow; layout components keep their breakpoints |

### Commands run

```text
pnpm ds:manifest system-a --write          generated manifest/tokens updated
pnpm --filter @prism-system/ui-system-a typecheck   pass
pnpm --filter @prism-system/ui-system-a lint        pass
pnpm --filter @prism-system/ui-system-a test        9 tests pass
pnpm ds:check system-a                     19 checks pass
pnpm typecheck                             11 tasks pass (packages + apps)
pnpm lint                                  7 tasks pass
pnpm test                                  1061 tests pass
pnpm ds:check-docs                         6 checks pass, 89 local links
```

