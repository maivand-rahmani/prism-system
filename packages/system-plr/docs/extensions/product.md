# Product components (API v1)

`@prism-system/ui-system-plr/product` holds the components that make Plan Like Rahmani look like
itself. They are additions of this system: the shared Prism contract does not know them, and other
systems do not ship them. They use the same tokens and the same stylesheet as the core components.

```tsx
import { SkyScene, PageFlip, AccentTile } from "@prism-system/ui-system-plr/product";
import "@prism-system/ui-system-plr/styles.css";
```

No component carries product text. Every name a person or a screen reader meets is a prop.

## Brand

- `Mascot`: Rahmani, the character, in one of eleven moods: `idle`, `hello`, `think`, `write`,
  `review`, `happy`, `sleep`, `load`, `point`, `empty`, and `oops`. `loops` sets how often he plays
  before resting, `playKey` starts him again, `follow` lets his eyes follow the pointer, `playful`
  makes him jump on a press, and `delay` holds him back during short loads. Keep one moving
  character on a screen, and let him cheer, never scold.
- `BrandMark`: The same character drawn for sizes under about 72 pixels.
- `DayPattern`: A panel on the brand pattern, in `forest` or `mint`. Every block of 24 cells is one
  day.
- `BrandLogo`: The mark with the drawn product name. The name is always Latin and never mirrored.
- `AccentTile`: A colored tile for an activity's icon or initial.
- `Ribbon`: A bookmark ribbon that hangs from a card and can drop into place.

`accentFor(key)` gives a key the same one of eight color families every time. Never use the color as
the only way to tell two things apart: keep the name or icon next to it.

## Navigation

- `AppBar`: A sticky top bar that lifts off the page on scroll.
- `NavList`: A sideways-scrolling row of navigation items.
- `NavItem`: A navigation link with an icon and current state.
- `TabBar`: The phone's bottom navigation bar.
- `TabBarItem`: One destination or button in the bottom bar.
- `TabBarAction`: The raised round action in the bottom bar.
- `Steps`: Progress through a short ordered flow.
- `DayStrip`: A row of days with a completion ring for each.

`NavItem`, `TabBarItem`, and `TabBarAction` accept `asChild`, so a router link can be the element.
`DayStrip` accepts `renderDay` for the same reason.

## Charts

- `TimeBar`: One bar split into colored parts of a whole.
- `ChartLegend`: The key for a chart's colors.
- `ColumnChart`: Upright stacked bars over time.
- `ProgressRing`: A round measure with content in the middle.
- `Heatmap`: Small squares that show how regular something has been.

Each chart takes a `label`, and `valueText` for values people should hear in words.

## Surfaces and depth

- `Sheet`: A panel that slides up on phones and in from the side on wide screens.
- `ListRow`: One line of a day with a leading tile and trailing value.
- `Paper`: A page, an open two-page book, or a small note.
- `PaperBleed`: Runs a picture to the edges of the page it sits on.
- `SaveBar`: A floating bar shown while changes wait to be saved.
- `Tilt`: Leans its content toward the pointer.
- `BookCover`: A standing 3D book with a ribbon at the reader's place.
- `PageFlip`: Turns its content like a page in a book when the key changes.
- `Reveal`: Eases content in when it first appears.
- `AnimatedNumber`: Counts from the previous number to the new one.
- `Celebration`: A short burst of paper slips.

`PageFlip` renders the new page at once. What turns is a still copy without ids, names, or
reachable controls, so focus, forms, and effects are never duplicated. It turns one half over the
fold from 56rem of width and the whole sheet below that. Turns follow the reading direction.

## Dates

- `Calendar`: A keyboard-accessible month grid.
- `CalendarPopover`: A calendar that opens from a button.

Dates are plain `YYYY-MM-DD` strings. The product passes `today`, because only the product knows
the person's time zone.

## Pictures and sky

- `Illustration`: Small scenes for empty, first-use, and finished states.
- `SkyScene`: A landscape whose sun and moon follow the local clock.

`SkyScene` reads the clock of `timeZone`, or of the device, once a minute. The sun crosses the sky
between sunrise and sunset and the moon does the same at night, in its real phase. Sunrise and
sunset are a seasonal estimate for mid-northern latitudes unless `sunrise` and `sunset` (minutes
after midnight) are given. During server rendering the scene is a plain day sky, and the light
fades in once the clock is known. `useSky` returns the same state for greetings or icons.

## Icons

The shared icon catalog stays at its fixed names in `./icons`. These names belong to this product
and live here: `ArchiveIcon`, `BedIcon`, `BoardIcon`, `BookIcon`, `BookmarkIcon`, `BriefcaseIcon`, `ChartIcon`, `ChecklistIcon`, `CodeIcon`, `DumbbellIcon`, `FlagIcon`, `FlameIcon`, `GripIcon`, `LanguageIcon`, `LibraryIcon`, `MealIcon`, `MoonIcon`, `MusicIcon`, `PaletteIcon`, `PenIcon`, `PinIcon`, `PuzzleIcon`, `RepeatIcon`, `SendIcon`, `SproutIcon`, `StudyIcon`, `SunIcon`, `SunMoonIcon`, `SunriseIcon`, `TargetIcon`, `TrophyIcon`, `UndoIcon`, `WeekIcon`.

## Motion

Every effect is short and leaves the content usable while it runs. With `prefers-reduced-motion`,
page turns, tilting, counting, drifting clouds, and paper slips do not run at all.

## Changing the character

`src/custom/product/mascot-art.ts` holds the whole drawing: the rig, the moods, the small mark, and
the wordmark. Its paints are the `--maivand-plr-mascot-*` variables in `product.css`, with one set
for light grounds and one for dark pages and night skies. Nothing else draws the brand.
