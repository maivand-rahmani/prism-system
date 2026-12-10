# Prism System A — Art Direction

Status: **selected direction, in implementation**
Direction name: **Meridian**
Scope: `@prism-system/ui-system-a` only. No app pages, no product logic, no parallel system.

---

## 1. Why this direction

System A's previous identity was technically careful but visually generic: Inter with a
system fallback, a standard cool-gray canvas, an indigo action color, 5/8/12px radii, and
soft low-alpha shadows. It read as a competent default component library rather than a
system with a point of view.

The brief asks for Quiet Premium × Contemporary Editorial × Precision Design, with
Linear/Stripe/Swiss editorial/high-end financial software as quality references rather
than templates. Meridian answers that with three decisions:

1. **Paper and ink instead of white and gray.** A warm chalk canvas, a warm paper
   raised surface, and a near-black ink give every screen a material point of view
   without gradients or decoration.
2. **Ink actions, verdigris signal.** The primary action is ink on paper, not a colored
   capsule. The single accent — a deep verdigris — belongs to links, selection, focus,
   and data emphasis. This removes the "recolored SaaS library" read.
3. **Editorial display type over an interface sans.** Newsreader carries page and
   section hierarchy and the metric figures; Instrument Sans carries the interface;
   IBM Plex Mono carries labels, identifiers, and exact amounts. The mix gives
   hierarchy without making dense data harder to read.

## 2. Exploration record

Three genuinely different directions were rendered from the real System A components
(`docs/archive/system-a-meridian/assets/exploration-directions.png`, captured light and dark for each) before any
package-wide implementation:

| Direction | Foundations | Read | Decision |
| --- | --- | --- | --- |
| **A · Meridian** | Warm chalk paper, ink action, verdigris accent, Newsreader + Instrument Sans, 4/7/10 geometry | Editorial, precise, quietly expensive; distinct from both the old system and standard SaaS | **Selected** |
| B · Cobalt Ledger | Cool porcelain, cobalt action, rust secondary, sans-only hierarchy, 2/4/6 geometry | Swiss and sharp, but the cobalt action still reads as a refined version of the generic enterprise-blue library | Rejected: not different enough at a glance |
| C · Signal | Neutral paper, vermilion accent, grotesque display, near-square 0/2/4 geometry | Graphic and assertive, but the vermilion competes with destructive semantics and the square geometry loses the paper warmth | Rejected: less coherent for long-session financial work |

The comparison was made on identical compositions: top bar, page heading, three metrics,
a data table, a form card, an alert, and progress. Light and dark were reviewed together
so surface hierarchy, not just accent color, drove the decision. The rendered comparison
is preserved at
[exploration-directions.png](./assets/exploration-directions.png) and the
temporary harness was removed after the decision; only that capture is kept.

## 3. Identity rules

- **Quiet, not muted.** Contrast is strong; noise is low. No gradients, glows, glass,
  decorative shadows, or colored page washes.
- **Paper has warmth; ink has weight.** Surfaces are warm neutrals; text approaches
  black. White is reserved for the raised paper surface.
- **The accent is a signal, not a decoration.** Verdigris appears for links, focus,
  selection, and key data. It never becomes a page background or a decorative border.
- **Rules do the work of boxes.** Hairlines and strong rules separate regions. Radius
  is small and deliberate; there are no oversized rounded cards.
- **Data is set, not styled.** Figures, identifiers, and column headers use tabular
  numerals and the mono face; alignment is exact.
- **Motion confirms, never performs.** 90–240 ms, transform/opacity/color only, and a
  complete reduced-motion path.

## 4. Color

### 4.1 Canonical tokens (light)

| Token | Value | Role |
| --- | --- | --- |
| `text.primary` | `#191c18` | Ink for headings and primary data |
| `text.secondary` | `#4b5048` | Body copy |
| `text.muted` | `#6b7064` | Labels, captions, secondary metadata |
| `text.inverse` | `#f7f4ed` | Text on ink |
| `surface.canvas` | `#f3f1ea` | Warm chalk page |
| `surface.raised` | `#fbf9f4` | Paper panels, cards, overlays |
| `surface.sunken` | `#e9e6dc` | Recessed groups, disabled fields |
| `surface.inverse` | `#151914` | Ink panels and scrims |
| `border.default` | `#ded9cc` | Hairline |
| `border.strong` | `#c3bdad` | Hover edge, editorial rule |
| `border.focus` | `#0f5b52` | Focus ring and active edge |
| `action.primary` | `#1b211c` | Primary button fill |
| `action.primaryHover` | `#2c352d` | Primary hover |
| `action.primaryText` | `#f9f6ef` | Primary label |
| `action.secondary` | `#e8ede5` | Soft sage fill, selection |
| `action.secondaryHover` | `#dde5d9` | Soft sage hover |
| `action.secondaryText` | `#23584c` | Accent text and links |
| `status.info` | `#2f5f86` | Information |
| `status.success` | `#2e6b4c` | Success / positive |
| `status.warning` | `#8a5a16` | Warning |
| `status.danger` | `#9b3a30` | Danger / destructive |

### 4.2 Canonical tokens (dark)

| Token | Value | Role |
| --- | --- | --- |
| `text.primary` | `#ece9df` | Bone ink |
| `text.secondary` | `#b7b6aa` | Body copy |
| `text.muted` | `#8b8c80` | Labels, captions |
| `text.inverse` | `#14170f` | Text on bone |
| `surface.canvas` | `#0f1210` | Green-black page |
| `surface.raised` | `#161a17` | Raised panel |
| `surface.sunken` | `#0a0c0b` | Recessed group |
| `surface.inverse` | `#f0ede3` | Bone panel |
| `border.default` | `#282d28` | Hairline |
| `border.strong` | `#3c433c` | Hover edge, rule |
| `border.focus` | `#7fc9b8` | Focus ring |
| `action.primary` | `#e7e4d9` | Bone primary fill |
| `action.primaryHover` | `#f5f2e8` | Bone primary hover |
| `action.primaryText` | `#13160f` | Primary label on bone |
| `action.secondary` | `#1a241f` | Deep sage fill |
| `action.secondaryHover` | `#22302a` | Deep sage hover |
| `action.secondaryText` | `#a4d4c4` | Accent text and links |
| `status.info` | `#8fb4dc` | Information |
| `status.success` | `#7cc79d` | Success |
| `status.warning` | `#d8b270` | Warning |
| `status.danger` | `#e8978d` | Danger |

### 4.3 Derived roles

Defined in `src/styles/semantics.css`; all derive from canonical tokens:

- `surface.field` = 52% canvas + raised. Fields recede into the paper.
- `surface.footer` = 42% canvas + raised. Card footers are a faint band, not a second
  card.
- `surface.overlay` = raised, always opaque. Dense data must never show through a menu.
- `text.disabled` = muted at 58% into raised.
- `separator` = border.default; `rule` = border.strong.
- `accent` = action.secondaryText; `accent.hover` = the darker accent; `accent.soft` =
  action.secondary.
- `state.hover` = ink at 4%; `state.active` = ink at 8%; `state.selected` =
  action.secondary.
- `row.even` = 46% canvas + raised. Zebra rows carry density without a second border.
- Status soft fills = 9% status over raised (warning 11%); status lines = 28% status over
  raised (warning 30%).
- Dark theme: the destructive fill is status.danger mixed 54% toward canvas; the scrim
  uses sunken; shadows deepen to true black at higher alpha.

### 4.4 Contrast evidence

Measured WCAG ratios for the pairs that carry text:

```text
light  primary/raised        16.35
light  secondary/raised       7.86
light  muted/raised           4.84
light  muted/canvas           4.50
light  primary label on ink  15.19
light  accent/soft fill       6.87
light  accent/canvas          7.23
light  info/raised            6.43
light  success/raised         6.01
light  warning/raised         5.61
light  danger/raised          6.56
dark   primary/raised        14.48
dark   secondary/raised       8.61
dark   muted/raised           5.16
dark   muted/canvas           5.53
dark   label on bone         14.35
dark   accent/soft fill       9.72
dark   accent/canvas         11.48
dark   info/raised            8.15
dark   success/raised         8.80
dark   warning/raised         8.81
dark   danger/raised          7.74
```

Any new color pair introduced in a component must meet 4.5:1 for text and 3:1 for
non-text state indicators.

## 5. Typography

### 5.1 Families

| Role | Family | Loading requirement |
| --- | --- | --- |
| Interface | `"Instrument Sans"` | 400–700 variable, latin |
| Display / metric | `"Newsreader"` | 300–600 variable, latin |
| Data / labels / identifiers | `"IBM Plex Mono"` | 400, 500, latin |

The package references these family names; consumers must load the families. The showcase
self-hosts them from `apps/showcase/public/fonts` with `apps/showcase/app/fonts.css`.
Fallbacks are `-apple-system, BlinkMacSystemFont, "Segoe UI", Arial` for the interface and
`"Iowan Old Style", "Source Serif 4", Georgia` for display.

### 5.2 Scale

| Token | Size | Use |
| --- | --- | --- |
| `xs` | 11px | Captions, hints, badge text |
| `sm` | 12px | Supporting copy, labels |
| `md` | 13px | Dense UI, tables, buttons |
| `lg` | 14px | Body and control default |
| `xl` | 16px | Component headings |
| `2xl` | 19px | Section headings |
| `3xl` | 24px | Display section |
| `4xl` | 32px | Page title, metric figures |

Weights: 400, 500, 600. Never 700+ for interface text. No italics for emphasis.

### 5.3 Role rules

- **Page title (Heading 1):** Newsreader 400, 32px, `-0.02em`, line-height 1.05.
- **Section title (Heading 2):** Newsreader 400, 24px, `-0.02em`, line-height 1.1.
- **Component heading (Heading 3–4):** Instrument Sans 600, 19/16px, `-0.015em`.
- **Heading 5–6:** Instrument Sans 600, 14/13px, normal tracking.
- **Body:** 14px / 1.6, text.secondary, max line length comes from the composition.
- **Labels:** 12px Instrument Sans 500, text.secondary. No uppercase form labels.
- **Table headers, metric labels, fieldset legends, timeline times:** IBM Plex Mono
  500, `0.08em`, uppercase, text.muted. Table headers are 11px; the other classification
  labels are 10px. This is a data classification role, used where a column or category
  genuinely needs a label — never as a decorative eyebrow above every section.
- **Identifiers, codes, amounts:** IBM Plex Mono, tabular, 0.9em relative to context.
  Amount cells align end and keep the mono face.
- **Metric figures:** Newsreader 400, 32px, tabular, `-0.02em`.
- **No letter-spacing on small sans text.** Tight tracking belongs to display sizes only.

## 6. Geometry and materials

- Radii: controls **4px**, surfaces **7px**, overlays **10px**, pills only for
  switch/avatar/indicator. Badges use **3px** (a classification tag, not a pill).
- Borders: one hairline by default. A 2px rule marks an editorial boundary (metric top,
  table head baseline, selected row inset, section division). No 2px borders around
  entire panels.
- Elevation: default cards are flat with a hairline. `elevated` cards and overlays use
  `shadow.sm`/`shadow.lg`. Primary actions have a 1px inner top highlight, not a drop
  shadow.
- Fields are recessed: `surface.field`, hairline, focus turns the border accent and adds
  a 2px outline at 1px offset.
- Cards: header has a bottom rule when content follows; footer is a faint band with a
  top rule; content padding 16px. No universal hover lift.
- Selected rows and sidebar items use a pale sage fill plus a 2px accent inset.
- No decorative gradients anywhere. A gradient is allowed only as a translucent state
  overlay for `:active` (the existing technique), or a tonal neutral shift.

## 7. Component anatomy by family

### Actions — Button
Ink primary, sage secondary, hairline outline, quiet ghost, oxblood destructive, verdigris
link. Heights 28/34/40. Press translates 0.5px and darkens; hover changes fill/border;
focus is a 2px offset rule. Loading keeps the label and swaps the leading icon for the
spinner.

### Fields — Input, Textarea, Select, Combobox, DatePicker, NumberField, SearchField, FileUpload, FormField
One field language: recessed paper, 4px radius, hairline, 34px default height, 13px text.
Hover darkens the edge; focus turns the edge accent and draws the 2px ring; invalid uses
the danger edge and danger ring; disabled uses sunken fill and disabled text. Labels are
12px sans above the field, hints 11px muted, errors 11px danger. Adornments and chevrons
are muted.

### Selection — Checkbox, RadioGroup, Switch, Slider, CheckboxGroup, ToggleGroup
Selection is **ink**: checked boxes and radio dots use `action.primary`, not the accent.
Unchecked edges use border.strong. Hover raises the edge; focus uses the standard ring.
Switch: ink track when on, paper thumb with a hairline; 36×20. Slider: 4px sunken track,
ink fill, 14px paper thumb with a 1.5px ink edge. ToggleGroup: a segmented sunken track
with a raised paper segment for the active option.

### Surfaces — Card, Alert, Toast, Skeleton, Progress, Meter, Spinner, EmptyState
Cards are paper with a hairline and a rule under the header. Alerts use a 2px left status
rule, a soft status fill, a 13px title, and a 12px description — no heavy box. Toasts are
paper with a status left rule and `shadow.lg`. Skeletons use a neutral shimmer that stops
under reduced motion. Progress/Meter use a 4px track, ink indicator, and no glow.
EmptyState is a quiet paper frame with a display-serif title and one action.

### Navigation — Tabs, Accordion, Sidebar, Toolbar, Breadcrumbs, Pagination
Tabs: underline navigation, 13px/500, 2px ink active rule, no hover fill. Accordion:
hairline-separated rows, 14px/500 trigger, muted chevron, 13px body. Sidebar: sunken
canvas, right hairline, 32px items, active pale sage with a 2px accent inset. Toolbar:
paper strip with a hairline, 4px radius, separators as vertical hairlines. Breadcrumbs:
12px, `/` separators in muted, current page ink. Pagination: 28px square ghost buttons,
active ink fill with paper text.

### Overlays — Dialog, AlertDialog, DropdownMenu, Popover, Tooltip
Overlay surfaces are opaque paper with a 10px radius, hairline, and `shadow.lg`. Dialog
titles use the display serif at 24px; descriptions are 13px secondary. Headers and footers
carry hairlines; footers use the footer surface. Menu items are 32px, 4px radius,
highlighted with the 4% ink wash; checked items use the pale sage fill and accent text.
Tooltips are ink with paper text, 11px, 4px radius.

### Data — Table, DescriptionList, Timeline, Metric, Avatar, Badge
Tables: 10px mono uppercase head over a 2px strong rule, 13px cells, zebra even rows,
8/12 padding, end-aligned mono amounts, selected row pale sage with a 2px accent inset.
Description lists: 10px mono uppercase terms, 13px descriptions, hairline rows. Timeline:
1px vertical rule, 6px ink dot, mono time, 13px title. Metrics: top rule, mono label,
display-serif figure, 12px description — no card. Avatars: 32px, 4px radius (not a
circle), paper fallback with ink initials. Badges: 3px radius classification tags with
soft status fills and hairline status edges; a 5px dot when a dot is requested.

### Structure — Container, Stack, Center, Cluster, Grid, Section, Fieldset, Separator, AspectRatio
Layout components stay behaviorally unchanged. Section keeps the 3rem section spacing and
uses the display serif for its section title (24px, 400, `-0.02em`); it adds no decorative
border by default. Fieldset gets a hairline frame, 7px radius, and a mono uppercase legend.
Separator stays a 1px hairline. No decorative frames.

## 8. Icons

- Lucide-backed, one stroke weight: **1.5**.
- Default size `1em`; component slots use 14/16/20.
- Color always `currentColor`; muted for adornments, secondary for nav, status colors only
  for semantic icons.
- Optical alignment: `vertical-align: -0.125em`, one icon column in lists and menus.
- LoadingIcon alone may rotate, and stops completely under reduced motion.
- No emoji as icons; no hand-drawn glyph set added for novelty.

## 9. Motion

| Token | Value |
| --- | --- |
| fast | 90ms |
| normal | 150ms |
| slow | 240ms |
| reduced | 0ms |
| standard | `cubic-bezier(0.2, 0.7, 0.2, 1)` |
| entrance | `cubic-bezier(0.16, 1, 0.3, 1)` |
| exit | `cubic-bezier(0.4, 0, 1, 1)` |

Only color, background, border, opacity, and transform animate. No layout properties.
Hover is a color/edge change; press is a 0.5px translation; menus fade and rise 4px;
dialogs fade and scale from 0.98. Every animation has a reduced-motion block.

## 10. Implementation boundaries

- Every visual value lives in `tokens.source.json`, `src/styles/semantics.css`, the
  component CSS files, or `src/icons/icons.css`.
- `tokens.css` and `design-system.json` are generated — never edit by hand.
- Do not change component APIs, variants, required names, exports, or compound members.
- Do not touch app pages, product logic, or other design systems.
- Each component folder is an independent write scope. Shared foundation files are owned
  by the orchestrator.
- Existing selectors and class names must be preserved; only declarations and
  additive structural selectors may change.

## 11. Validation criteria

A component is not done until it is rendered in both themes and shows:

1. the paper/ink material hierarchy, not a white-on-gray default;
2. the display/interface/data type roles in the right places;
3. the 4/7/10 geometry and 1px/2px rule hierarchy;
4. ink selection states and verdigris accent only where specified;
5. visible hover, focus, active, disabled, invalid, and selected states where the
   component has them;
6. no decorative gradient, glow, glass, oversized radius, or unrelated color.

Evidence: screenshots of the showcase catalog in light and dark, plus the interaction
states recorded in `redesign-progress.md`.
