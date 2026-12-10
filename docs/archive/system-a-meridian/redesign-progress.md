# Prism System A — Redesign Progress

Direction: **Meridian** — see [`art-direction.md`](./art-direction.md).
Scope: `packages/system-a` only. Generated artifacts are regenerated, never hand-edited.

## Repository areas discovered

| Area | Path | Notes |
| --- | --- | --- |
| Tokens | `packages/system-a/tokens.source.json` | Single source; 2 themes, type, spacing, radius, shadow, motion |
| Derived roles | `packages/system-a/src/styles/semantics.css` | Field/footer surfaces, rules, state fills, metrics, density |
| Base | `packages/system-a/src/styles/base.css` | UI scope, native controls, selection, reduced motion |
| Style order | `packages/system-a/src/styles/index.css` | 54 component CSS imports + icons |
| Required components | `packages/system-a/src/components/<kebab>/` | 29 required contracts |
| Optional components | expanded | all 31 optional capabilities declared; seven expanded controls ported and restyled in Meridian |
| Icons | `packages/system-a/src/icons/` | 50 canonical Lucide-backed `*Icon` exports |
| Manifest | `packages/system-a/design-system.json` | Generated schema 5; descriptor stays schema 4 |
| Showcase | `apps/showcase/app/showcase-ui/` | Catalog and foundations for visual validation |
| Reference app | `apps/reference-app/` | Fixed composition test bed |

## Workstreams

| Lane | Assigned agent | Scope | Status | Validation |
| --- | --- | --- | --- | --- |
| Foundation tokens and semantics | orchestrator | `tokens.source.json`, `semantics.css`, `base.css`, generated tokens/manifest | complete | `ds:manifest --write`, build |
| Core typography | orchestrator | `heading`, `text`, `link` | complete | rendered showcase |
| Signature surfaces | orchestrator | `button`, `card`, `badge`, `input`, `select`, `table`, `metric` | complete | rendered showcase |
| Icons | orchestrator | `icon-base.tsx`, `icons.css` | complete | rendered icon catalog |
| Fields lane | fixer | `textarea`, `combobox`, `date-picker`, `number-field`, `search-field`, `file-upload`, `form-field` | complete | rendered in both themes; token/px audit |
| Selection lane | fixer | `checkbox`, `radio-group`, `switch`, `slider`, `checkbox-group`, `toggle-group` | complete | rendered in both themes; headless state audit |
| Overlays and feedback lane | fixer | `dialog`, `alert-dialog`, `dropdown-menu`, `popover`, `tooltip`, `toast`, `alert`, `skeleton`, `spinner` | complete | rendered dialog/menu/select in both themes; token/px audit |
| Navigation and structure lane | fixer | `tabs`, `accordion`, `sidebar`, `toolbar`, `breadcrumbs`, `pagination`, `section`, `fieldset`, `separator`, `container`, `stack`, `center`, `cluster`, `grid`, `aspect-ratio` | complete | rendered in both themes; token/px audit |
| Data display lane | fixer | `description-list`, `timeline`, `meter`, `empty-state`, `avatar`, `progress` | complete | rendered in both themes; token/px audit |
| Integration and verification | orchestrator | build, showcase, desktop/mobile, light/dark, accessibility checks | complete | 9 package tests, 1061 root tests, ds:check, typecheck, lint, docs, screenshots |
| Documentation | orchestrator | art direction, transformation, progress, package docs | complete | `pnpm ds:check-docs` 6 checks pass |

## Foundation decisions recorded

- Palette replaced: warm chalk paper `#f3f1ea`, paper raised `#fbf9f4`, ink `#191c18`,
  verdigris accent `#23584c`. Dark theme: green-black `#0f1210`, bone `#ece9df`, bone
  primary button, light verdigris `#a4d4c4`.
- Typography replaced: Instrument Sans (interface), Newsreader (display and metric
  figures), IBM Plex Mono (labels, identifiers, amounts). Self-hosted in the showcase.
- Geometry: 4px controls, 7px surfaces, 10px overlays; badges 3px; avatars 4px.
- Rules: 1px hairlines, 2px editorial rules; 2px focus ring with 2px offset.
- Motion: 90/150/240 ms, transform/color only, reduced-motion coverage.
- Elevation: default surfaces flat; overlays and elevated cards only.

## Discovered constraints

- `tokens.source.json` schema allows only `sans`, `mono`, and optional `handwriting`
  families. The display family is therefore a package-owned constant in `semantics.css`
  (`--maivand-a-typography-family-display`), not a new schema key.
- Scoped theme overrides in the exploration harness must re-derive semantic roles; the
  package itself derives them on `:root`, so both themes work without duplication.
- The root bundle is a client entry; the token subpath stays server-safe.
- Registry, showcase, and reference app read the generated manifest; no app edits are
  required for a visual-only package change.
- Existing working-tree changes (icon catalog and documentation) must be preserved.

## Validation record

| Command | Result |
| --- | --- |
| `pnpm --filter @prism-system/ui-system-a typecheck` | pass |
| `pnpm --filter @prism-system/ui-system-a lint` | pass |
| `pnpm --filter @prism-system/ui-system-a test` | 9 tests pass |
| `pnpm ds:check system-a` | 19 checks pass |
| `pnpm typecheck` | 11 tasks pass (packages + apps) |
| `pnpm lint` | 7 tasks pass |
| `pnpm test` | 1061 tests pass |
| `pnpm ds:check-docs` | 6 checks pass, 89 local links |

Rendered evidence is stored in `docs/archive/system-a-meridian/assets/` and linked from
[`visual-transformation.md`](./visual-transformation.md):
baseline, light/dark required catalog, light/dark additional catalog, mobile, dialog,
select, menu, and the three-direction exploration comparison.

Additional integration fixes made during reconciliation:

- The standalone `Spinner` and the Button loading indicator shared the
  `.maivand-a-spinner` class; the Button now uses `.maivand-a-button-spinner` so both
  keep their own geometry.
- `Select.Content` now renders through the Radix portal, so a menu opened inside a
  transformed or overflow-clipped ancestor paints above later content; this fixed a
  real overlap observed in the showcase.
- The Sidebar nav rules now target links inside the sidebar column rather than
  requiring a nested `nav`, so both the direct-nav composition and a wrapped nav
  receive the 32px row, secondary text, and active inset.
- Verification-only semantic metrics introduced by lanes (progress, meter, skeleton,
  accordion chevron, timeline, toolbar separator, radio/checkbox geometry, slider
  progress, toggle padding) were centralized in `src/styles/semantics.css` so the
  package-wide token-resolution guard stays green.

## Remaining work

- Optional: capture keyboard-driven focus states for every component family in a
  browser regression harness; the current evidence covers the shared focus rule and the
  showcased interactive states.
- Optional: add a consumer-facing font-loading example to `USAGE.md` once the release
  documentation is refreshed.

