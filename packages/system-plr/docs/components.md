# Plan Like Rahmani components

The generated [design-system manifest](../design-system.json) is the authoritative component
catalog: it records actual availability, variants, sizes, compound members, and effect metadata.
This package implements all required and optional shared contracts and adds its own
[product components](./extensions/product.md) behind `./product`.

## Material and type

The light palette puts white pages on a warm canvas, with forest green for the one main action on a
screen. Eight accent families, each with an ink, a vivid, and a soft value, tell activities apart. The
dark theme keeps the same roles on deep green-black surfaces. Literata sets headings, Onest sets
interface text and numbers, and Vazirmatn covers Persian and Dari in both. `Text
variant="handwriting"` uses Caveat for Latin and Cyrillic and Playpen Sans Arabic for Arabic script.
All families are self-hosted WOFF2 files; no third-party font request is made.

Surfaces are plain. Depth comes from soft layered shadows, and lines appear only where rows need
separating.

## Layout and spacing

`Stack` intentionally exposes only structural flow props (`as`, `direction`, `wrap`). Its gap is
a visual value owned by this system, so Tailwind `gap-*` utilities do not override it: component
rules are unlayered and take precedence over the utility layer. This is the intended API boundary,
not a missing utility. When a product composition needs a different rhythm, wrap the group in a
product-owned layout element and apply Tailwind spacing or Prism spacing tokens there; do not
restyle or replace `Stack` itself.

## Interaction and access

- `Button size="icon"` has a minimum target of `3rem` in each dimension (48 × 48 CSS px
  at a 16px root font size) and does not shrink in flex layouts. Longer content can expand it;
  give icon-only buttons an accessible name on the button itself.
- Interactive controls provide a visible keyboard focus state and a short hover/press response.
- Selection, completion, disabled, invalid, loading, and open states remain distinct without
  depending on color alone.
- Dialogs and popovers retain their core keyboard and focus behavior.
- `prefers-reduced-motion` turns down transitions, pulsing placeholders, and other motion.
- Page composition and zooming transitions between sections remain application-owned.

Use the [product compositions](../examples/diary-compositions.md) for examples of a day plan,
evening review, and weekly report made from the public component API.
