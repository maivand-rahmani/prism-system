import * as React from "react";
import { cn } from "@prism-system/ui-core";
import { accentVars, clamp, type Accent } from "./shared.js";

export interface TimeSegment {
  key: string;
  label: string;
  value: number;
  accent: Accent;
  /** Written value for the legend and assistive tech, such as "3 h 30 min". */
  valueText?: string;
}

const describe = (segments: readonly TimeSegment[]) =>
  segments.map((segment) => `${segment.label} ${segment.valueText ?? segment.value}`).join(", ");

export interface TimeBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  segments: readonly TimeSegment[];
  /** The whole the segments are part of, such as 1440 minutes. Defaults to their sum. */
  total?: number;
  /** What the bar measures. The segments are read after it. */
  label: string;
  size?: "sm" | "md" | "lg";
  /**
   * Cuts the bar into this many rounded cells, for time that has natural units:
   * 24 with a `total` of one day gives a cell for every hour.
   */
  cells?: number;
  legend?: boolean;
}

/** One bar split into colored parts, for how a day or week is divided. */
export const TimeBar = React.forwardRef<HTMLDivElement, TimeBarProps>(function TimeBar(
  { segments, total, label, size = "md", cells, legend = false, className, ...props },
  ref,
) {
  const visible = segments.filter((segment) => segment.value > 0);
  const sum = visible.reduce((result, segment) => result + segment.value, 0);
  const rest = Math.max((total ?? sum) - sum, 0);
  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-time-bar", className)}
      data-cells={cells ? "" : undefined}
      data-size={size}
    >
      <div
        aria-label={`${label}: ${describe(visible)}`}
        className="maivand-plr-time-bar-track"
        role="img"
        style={cells ? ({ "--cells": cells } as React.CSSProperties) : undefined}
      >
        {visible.map((segment) => (
          <span
            className="maivand-plr-time-bar-part"
            key={segment.key}
            style={{ ...accentVars(segment.accent), flexGrow: segment.value }}
            title={`${segment.label} ${segment.valueText ?? segment.value}`}
          />
        ))}
        {rest > 0 || sum === 0 ? (
          <span className="maivand-plr-time-bar-rest" style={{ flexGrow: rest || 1 }} />
        ) : null}
      </div>
      {legend ? <ChartLegend segments={visible} /> : null}
    </div>
  );
});

export interface ChartLegendProps extends React.HTMLAttributes<HTMLUListElement> {
  segments: readonly TimeSegment[];
}

export const ChartLegend = React.forwardRef<HTMLUListElement, ChartLegendProps>(
  function ChartLegend({ segments, className, ...props }, ref) {
    return (
      <ul
        ref={ref}
        {...props}
        className={cn("maivand-plr-ui", "maivand-plr-chart-legend", className)}
      >
        {segments.map((segment) => (
          <li key={segment.key} style={accentVars(segment.accent)}>
            <span>{segment.label}</span>
            {segment.valueText ? <b>{segment.valueText}</b> : null}
          </li>
        ))}
      </ul>
    );
  },
);

export interface ColumnChartColumn {
  key: string;
  /** Short axis label, such as "Mon". */
  label: string;
  /** Full name for assistive tech. Defaults to `label`. */
  description?: string;
  segments: readonly TimeSegment[];
  /** Emphasizes the column, for today or the chosen period. */
  highlighted?: boolean;
}

export interface ColumnChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  columns: readonly ColumnChartColumn[];
  label: string;
  /** Top of the scale. Defaults to the tallest column. */
  max?: number;
  /** Drawing height, any CSS length. */
  height?: string;
}

/** Upright stacked bars over time, with an accessible text for each column. */
export const ColumnChart = React.forwardRef<HTMLDivElement, ColumnChartProps>(function ColumnChart(
  { columns, label, max, height = "11rem", className, style, ...props },
  ref,
) {
  const totals = columns.map((column) =>
    column.segments.reduce((sum, segment) => sum + segment.value, 0),
  );
  const top = Math.max(max ?? 0, ...totals, 1);
  return (
    <div
      ref={ref}
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-column-chart", className)}
      style={{ "--chart-height": height, ...style } as React.CSSProperties}
    >
      <ul aria-label={label}>
        {columns.map((column, index) => (
          <li data-highlighted={column.highlighted ? "" : undefined} key={column.key}>
            <span
              aria-label={`${column.description ?? column.label}: ${describe(
                column.segments.filter((segment) => segment.value > 0),
              )}`}
              className="maivand-plr-column-chart-plot"
              role="img"
            >
              <span
                className="maivand-plr-column-chart-stack"
                style={
                  {
                    height: `${((totals[index] ?? 0) / top) * 100}%`,
                    "--i": index,
                  } as React.CSSProperties
                }
              >
                {column.segments
                  .filter((segment) => segment.value > 0)
                  .map((segment) => (
                    <span
                      key={segment.key}
                      style={{ ...accentVars(segment.accent), flexGrow: segment.value }}
                      title={`${segment.label} ${segment.valueText ?? segment.value}`}
                    />
                  ))}
              </span>
            </span>
            <span aria-hidden="true" className="maivand-plr-column-chart-label">
              {column.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
});

export interface ProgressRingProps extends React.HTMLAttributes<HTMLDivElement> {
  /** From 0 to `max`. */
  value: number;
  max?: number;
  accent?: Accent;
  /** Any CSS length. */
  size?: string;
  /** Accessible name. The value is read after it. */
  label: string;
  valueText?: string;
}

/** A round measure with room for a number or icon in the middle. */
export const ProgressRing = React.forwardRef<HTMLDivElement, ProgressRingProps>(
  function ProgressRing(
    {
      value,
      max = 100,
      accent = "forest",
      size = "5rem",
      label,
      valueText,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) {
    const share = max > 0 ? clamp(value / max, 0, 1) : 0;
    const length = 2 * Math.PI * 42;
    return (
      <div
        ref={ref}
        aria-label={label}
        aria-valuemax={max}
        aria-valuemin={0}
        aria-valuenow={clamp(value, 0, max)}
        aria-valuetext={valueText}
        role="progressbar"
        {...props}
        className={cn("maivand-plr-ui", "maivand-plr-progress-ring", className)}
        data-complete={share === 1 ? "" : undefined}
        style={{ ...accentVars(accent), inlineSize: size, blockSize: size, ...style }}
      >
        <svg aria-hidden="true" viewBox="0 0 100 100">
          <circle className="maivand-plr-progress-ring-track" cx="50" cy="50" r="42" />
          {share > 0 ? (
            <circle
              className="maivand-plr-progress-ring-value"
              cx="50"
              cy="50"
              r="42"
              strokeDasharray={length}
              strokeDashoffset={length * (1 - share)}
              style={{ "--ring-length": length } as React.CSSProperties}
            />
          ) : null}
        </svg>
        <span className="maivand-plr-progress-ring-content">{children}</span>
      </div>
    );
  },
);

export interface HeatmapCell {
  key: string;
  /** Read for this cell and shown on hover, such as "3 March, 2 of 3 done". */
  label: string;
  /** Strength from 0 to 1, or null for a day that does not count. */
  value: number | null;
  marked?: boolean;
}

export interface HeatmapProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Cells in reading order, filled column by column. */
  cells: readonly HeatmapCell[];
  /** Cells per column; 7 gives one column per week. */
  rows?: number;
  accent?: Accent;
  /** Summary for assistive tech, such as "18 of 30 days done". */
  label: string;
}

/** A field of small squares for how regular something has been. */
export const Heatmap = React.forwardRef<HTMLDivElement, HeatmapProps>(function Heatmap(
  { cells, rows = 7, accent = "forest", label, className, style, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      aria-label={label}
      role="img"
      {...props}
      className={cn("maivand-plr-ui", "maivand-plr-heatmap", className)}
      style={{ ...accentVars(accent), "--rows": rows, ...style } as React.CSSProperties}
    >
      {cells.map((cell) => (
        <span
          data-marked={cell.marked ? "" : undefined}
          data-off={cell.value === null ? "" : undefined}
          key={cell.key}
          style={{ "--level": clamp(cell.value ?? 0, 0, 1) } as React.CSSProperties}
          title={cell.label}
        />
      ))}
    </div>
  );
});
