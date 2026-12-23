---
"@prism-system/ui-system-plr": minor
---

Bookmark, a new brand look for Plan Like Rahmani: white pages on warm canvas, forest green, eight
activity color families, Onest for interface text, Vazirmatn and Playpen Sans Arabic for Persian and
Dari, larger type, softer depth, and a dark theme to match. Every component is restyled.

New `./product` entrypoint with the brand mark, navigation and tab bars, sheet, charts, calendar,
3D books, page turns, a sky whose sun and moon follow the local clock, illustrations, and product
icons. New `DirectionProvider`, and right-to-left support in Tabs, RadioGroup, ToggleGroup, Toolbar,
Select, and DropdownMenu. Heading gains `size`; Text gains `tone`, `size`, `weight`, and `numeric`;
Progress gains `accent`; table cells align with `align`. The Button loading spinner spins again.

`PageFlip` takes `pending`, so the old page stays while the next one loads. `PaperBleed` lets a
picture reach the edge of a page. Overlay triggers and close buttons with `asChild` no longer add
button classes to the child they wrap.

Outline cards now sit on a raised background, links have no inline padding, an empty state inside a
card or paper is flat, and inputs never push past their column. On a phone the dialog footer stays
in reach while a long sheet scrolls, and the hero sky keeps its sun below the words.

The brand is a character: `Mascot` draws Rahmani in eleven animated moods, `BrandMark` and
`BrandLogo` carry the small mark and the drawn name, and `DayPattern` is the 24-hour pattern.
`SkyScene` takes a `foreground`, and `TimeBar` takes `cells`, for a bar of 24 hours.

The Manrope font files are gone. The paper and oak grain variables still exist but are `none`.
