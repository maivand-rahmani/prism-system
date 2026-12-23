import * as React from "react";
import { cn } from "@prism-system/ui-core";

/** Eight invented days, one digit for each hour's category; a dot is free time. */
const DAYS = [
  "000000011112113344222555",
  "00000011111133112255440.",
  "000000022333114411552233",
  "0000000.1111221133445522",
  "00000001133331122244555.",
  "000000011551111332244.33",
  "00000000224433115522.334",
  "0000001111441111233552.2",
];
const CELL = 20;
const GAP = 2.8;
const STEP = CELL + GAP;
const GUTTER = 17;
const WIDTH = 4 * CELL + 3 * GAP + GUTTER;
const HEIGHT = 6 * CELL + 5 * GAP + GUTTER;

/** One day as 4 by 6 cells, with neighbouring hours of one category joined. */
function dayRects(x: number, y: number, day: string) {
  const rects: React.ReactElement[] = [];
  for (let row = 0; row < 6; row += 1) {
    for (let column = 0; column < 4;) {
      const hour = day[row * 4 + column];
      let span = 1;
      while (hour !== "." && column + span < 4 && day[row * 4 + column + span] === hour) span += 1;
      rects.push(
        <rect
          height={CELL}
          key={`${x}-${y}-${row}-${column}`}
          rx={5.2}
          style={{ fill: `var(--pattern-${hour === "." ? "free" : hour})` }}
          width={span * CELL + (span - 1) * GAP}
          x={x + column * STEP}
          y={y + row * STEP}
        />,
      );
      column += span;
    }
  }
  return rects;
}

/** Drawn when the pattern renders, so importing the package draws nothing. */
const drawTile = () =>
  [0, 1, 2, 3].flatMap((column) =>
    (column % 2 ? [-1, 0, 1] : [0, 1]).flatMap((row) =>
      dayRects(
        GUTTER / 2 + column * WIDTH,
        GUTTER / 2 + row * HEIGHT + (column % 2 ? HEIGHT / 2 : 0),
        DAYS[(column * 3 + ((row + 2) % 2) * 5 + 1) % 8] as string,
      ),
    ),
  );

export interface DayPatternProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Both tones are quiet enough for text on top. */
  tone?: "forest" | "mint";
  /** Size of the cells; 1 draws an hour 20 pixels wide. */
  scale?: number;
}

/** A panel on the brand pattern, where every block of 24 cells is one day. */
export const DayPattern = React.forwardRef<HTMLDivElement, DayPatternProps>(function DayPattern(
  { tone = "forest", scale = 1, className, children, ...props },
  ref,
) {
  const id = `plr${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-day-pattern-frame", className)}
      data-tone={tone}
    >
      <svg aria-hidden="true" className="maivand-plr-day-pattern">
        <defs>
          <pattern
            height={2 * HEIGHT}
            id={id}
            patternTransform={`scale(${scale})`}
            patternUnits="userSpaceOnUse"
            width={4 * WIDTH}
          >
            {drawTile()}
          </pattern>
        </defs>
        <rect fill={`url(#${id})`} height="100%" width="100%" />
      </svg>
      {children}
    </div>
  );
});
