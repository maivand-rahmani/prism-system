"use client";

/** One editor per kind of value. Each writes the literal the canonical format stores. */
import { Button, Input, NumberField, Slider } from "@prism-system/ui-system-a";
import {
  contrastRatio,
  parseColor,
  parseEasing,
  parseShadow,
  type NativeShadowLayer,
} from "@prism-system/contract/tokens";
import * as React from "react";
import { formatColor, fromOklch, pairsOf, toOklch, type Oklch } from "./model/color";
import { literalAt, type TokenDocument, type TokenLiteral } from "./model/document";
import { shortName, themeOf } from "./model/findings";
import { splitUnit, withUnit } from "./model/scale";

type EditorProps = {
  path: string;
  /** The effective literal, with links already followed. */
  value: TokenLiteral;
  onChange: (value: TokenLiteral, gesture?: string) => void;
};

/**
 * A value as text. It is committed on Enter or when focus leaves, so a half
 * typed color never repaints the preview. Arrow keys step a number at once.
 */
export function LiteralInput({
  path,
  value,
  onChange,
  label,
  invalid,
  describedBy,
}: EditorProps & { label: string; invalid?: boolean; describedBy?: string }) {
  const [text, setText] = React.useState(String(value));
  React.useEffect(() => setText(String(value)), [value]);

  const parse = (raw: string): TokenLiteral => {
    const trimmed = raw.trim();
    return typeof value === "number" && trimmed !== "" && Number.isFinite(Number(trimmed))
      ? Number(trimmed)
      : trimmed;
  };
  const submit = () => {
    if (text.trim() !== String(value)) onChange(parse(text));
  };
  const step = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const direction = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
    const parts = direction === 0 ? null : splitUnit(text.trim());
    if (!parts) return;
    event.preventDefault();
    const small = path.startsWith("typography.weight.")
      ? 100
      : path.startsWith("layers.")
        ? 1
        : { rem: 0.0625, em: 0.005, ms: 10, s: 0.01, "": 0.05 }[parts.unit];
    const amount = parts.amount + direction * (small ?? 1) * (event.shiftKey ? 4 : 1);
    const next = withUnit(amount, parts.unit);
    onChange(parse(next), `${path}:step`);
  };
  return (
    <Input
      size="sm"
      className="studio-literal"
      aria-label={label}
      aria-describedby={describedBy}
      invalid={invalid}
      spellCheck={false}
      autoComplete="off"
      dir="ltr"
      value={text}
      onChange={(event) => setText(event.currentTarget.value)}
      onBlur={submit}
      onKeyDown={(event) => {
        if (event.key === "Enter") submit();
        else if (event.key === "Escape" && text !== String(value)) {
          event.stopPropagation();
          setText(String(value));
        } else step(event);
      }}
    />
  );
}

const CHANNELS = [
  {
    key: "l",
    label: "Lightness",
    max: 1,
    step: 0.005,
    show: (n: number) => `${(n * 100).toFixed(1)}%`,
  },
  { key: "c", label: "Chroma", max: 0.3, step: 0.002, show: (n: number) => n.toFixed(3) },
  { key: "h", label: "Hue", max: 360, step: 1, show: (n: number) => `${Math.round(n)}°` },
  {
    key: "a",
    label: "Opacity",
    max: 1,
    step: 0.01,
    show: (n: number) => `${Math.round(n * 100)}%`,
  },
] as const;

/** The browser's own picker, which also has an eyedropper in most browsers. */
export function ColorPick({ path, value, onChange }: EditorProps) {
  const parsed = parseColor(String(value));
  return (
    <label className="studio-pick">
      <input
        type="color"
        value={parsed ? formatColor({ ...parsed, a: 1 }) : "#000000"}
        onChange={(event) => onChange(event.currentTarget.value, `${path}:color`)}
      />
      <span>Pick</span>
    </label>
  );
}

export function ColorEditor({
  path,
  value,
  onChange,
  document,
}: EditorProps & { document: TokenDocument }) {
  const parsed = parseColor(String(value));
  // Hue has no meaning for a gray, so the sliders keep their own position until
  // the value changes from somewhere else.
  const [position, setPosition] = React.useState<{ of: string; at: Oklch } | null>(null);
  const at =
    position && position.of === String(value)
      ? position.at
      : parsed
        ? toOklch(parsed)
        : { l: 0.5, c: 0, h: 0, a: 1 };
  const move = (next: Oklch) => {
    const literal = formatColor(fromOklch(next));
    setPosition({ of: literal, at: next });
    onChange(literal, `${path}:color`);
  };
  const track = (key: "l" | "c" | "h" | "a", max: number) =>
    `linear-gradient(to right, ${Array.from({ length: 13 }, (_, index) =>
      formatColor(fromOklch({ ...at, a: key === "a" ? index / 12 : 1, [key]: (max * index) / 12 })),
    ).join(", ")})`;
  return (
    <div className="studio-color-editor">
      <div className="studio-channels">
        {CHANNELS.filter(({ key }) => key !== "a" || at.a < 1).map(
          ({ key, label, max, step, show }) => (
            <div className="studio-channel" key={key} dir="ltr">
              <span id={`${path}-${key}`}>{label}</span>
              <span className="studio-track" style={{ backgroundImage: track(key, max) }} />
              <Slider
                aria-labelledby={`${path}-${key}`}
                aria-valuetext={show(at[key])}
                min={0}
                max={max}
                step={step}
                value={at[key]}
                onChange={(event) => move({ ...at, [key]: event.currentTarget.valueAsNumber })}
              />
              <output>{show(at[key])}</output>
            </div>
          ),
        )}
      </div>
      <ContrastList path={path} value={value} document={document} />
    </div>
  );
}

function ContrastList({
  path,
  value,
  document,
}: {
  path: string;
  value: TokenLiteral;
  document: TokenDocument;
}) {
  const name = shortName(path);
  const theme = themeOf(path);
  const color = parseColor(String(value));
  const pairs = pairsOf(name);
  if (!color || pairs.length === 0) return null;
  return (
    <ul className="studio-contrast" aria-label={`Contrast of ${name}`}>
      {pairs.map(({ foreground, background, required }) => {
        const other = foreground === name ? background : foreground;
        const literal = String(literalAt(document, `themes.${theme}.color.${other}`));
        const against = parseColor(literal);
        if (!against) return null;
        const [front, back] = foreground === name ? [color, against] : [against, color];
        const ratio = Math.floor(contrastRatio(front, back) * 100) / 100;
        const passes = ratio >= required;
        return (
          <li key={other} data-passes={passes}>
            <span
              className="studio-sample"
              aria-hidden="true"
              style={{ color: formatColor(front), backgroundColor: formatColor(back) }}
            >
              Aa
            </span>
            <span>
              {foreground === name ? "on" : "under"} {other}
            </span>
            <span className="studio-number">
              {ratio.toFixed(2)} {passes ? "passes" : `needs ${required}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const readLayers = (literal: TokenLiteral): NativeShadowLayer[] | null => {
  try {
    return parseShadow(String(literal));
  } catch {
    return null;
  }
};

const writeLayers = (layers: NativeShadowLayer[]): string =>
  layers.length === 0
    ? "none"
    : layers
        .map(({ offsetX, offsetY, blurRadius, spreadDistance, color, inset }) => {
          const parsed = parseColor(color) ?? { r: 0, g: 0, b: 0, a: 1 };
          const lengths = [
            offsetX,
            offsetY,
            blurRadius,
            ...(spreadDistance ? [spreadDistance] : []),
          ];
          const px = lengths.map((length) => (length === 0 ? "0" : `${length}px`)).join(" ");
          return `${inset ? "inset " : ""}${px} ${formatColor(parsed)}`;
        })
        .join(", ");

const LENGTHS = [
  ["offsetX", "X", -64],
  ["offsetY", "Y", -64],
  ["blurRadius", "Blur", 0],
  ["spreadDistance", "Spread", -64],
] as const;

export function ShadowEditor({ path, value, onChange }: EditorProps) {
  const layers = readLayers(value);
  if (!layers) {
    return (
      <p className="studio-hint">
        This shadow has no layer form. Edit it as text, with two offsets and a color per layer.
      </p>
    );
  }
  const update = (index: number, patch: Partial<NativeShadowLayer>) =>
    onChange(
      writeLayers(layers.map((layer, at) => (at === index ? { ...layer, ...patch } : layer))),
      `${path}:shadow`,
    );
  return (
    <div className="studio-layers">
      {layers.map((layer, index) => {
        const color = parseColor(layer.color) ?? { r: 0, g: 0, b: 0, a: 1 };
        const name = `Layer ${index + 1}`;
        return (
          <fieldset key={index} className="studio-layer">
            <legend>{name}</legend>
            {LENGTHS.map(([key, label, min]) => (
              <label key={key}>
                <span>{label}</span>
                <NumberField
                  min={min}
                  max={128}
                  value={layer[key]}
                  onChange={(event) => {
                    const next = event.currentTarget.valueAsNumber;
                    if (Number.isFinite(next)) update(index, { [key]: next });
                  }}
                />
              </label>
            ))}
            <label className="studio-pick">
              <input
                type="color"
                value={formatColor({ ...color, a: 1 })}
                onChange={(event) => {
                  const next = parseColor(event.currentTarget.value);
                  if (next) update(index, { color: formatColor({ ...next, a: color.a }) });
                }}
              />
              <span>Color</span>
            </label>
            <div className="studio-channel" dir="ltr">
              <span id={`${path}-${index}-alpha`}>Opacity</span>
              <Slider
                aria-labelledby={`${path}-${index}-alpha`}
                aria-valuetext={`${Math.round(color.a * 100)}%`}
                min={0}
                max={1}
                step={0.01}
                value={color.a}
                onChange={(event) =>
                  update(index, {
                    color: formatColor({ ...color, a: event.currentTarget.valueAsNumber }),
                  })
                }
              />
              <output>{Math.round(color.a * 100)}%</output>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Remove ${name.toLowerCase()}`}
              onClick={() => onChange(writeLayers(layers.filter((_, at) => at !== index)))}
            >
              Remove
            </Button>
          </fieldset>
        );
      })}
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() =>
          onChange(
            writeLayers([
              ...layers,
              {
                offsetX: 0,
                offsetY: 4,
                blurRadius: 12,
                spreadDistance: 0,
                color: layers.at(-1)?.color ?? "rgb(0 0 0 / 12%)",
              },
            ]),
          )
        }
      >
        Add layer
      </Button>
    </div>
  );
}

export function EasingEditor({
  path,
  value,
  onChange,
  duration,
}: EditorProps & { duration: string }) {
  const [run, setRun] = React.useState(0);
  let points: readonly [number, number, number, number] | null = null;
  try {
    points = parseEasing(String(value));
  } catch {
    points = null;
  }
  if (!points) {
    return <p className="studio-hint">Use a cubic-bezier() curve or an easing keyword.</p>;
  }
  const [x1, y1, x2, y2] = points;
  const plot = (x: number, y: number) => `${10 + x * 80} ${80 - y * 60}`;
  const update = (index: number, next: number) => {
    if (!Number.isFinite(next)) return;
    const changed = [x1, y1, x2, y2].map((point, at) => (at === index ? next : point));
    onChange(`cubic-bezier(${changed.join(", ")})`, `${path}:easing`);
  };
  return (
    <div className="studio-easing">
      <svg viewBox="0 0 100 100" role="img" aria-label={`Curve ${points.join(", ")}`}>
        <path className="studio-axis" d={`M ${plot(0, 0)} H 90 M ${plot(0, 1)} H 90`} />
        <path
          className="studio-handle"
          d={`M ${plot(0, 0)} L ${plot(x1, y1)} M ${plot(1, 1)} L ${plot(x2, y2)}`}
        />
        <path
          className="studio-curve"
          d={`M ${plot(0, 0)} C ${plot(x1, y1)}, ${plot(x2, y2)}, ${plot(1, 1)}`}
        />
      </svg>
      <div className="studio-points">
        {["X1", "Y1", "X2", "Y2"].map((label, index) => (
          <label key={label}>
            <span>{label}</span>
            <NumberField
              step={0.01}
              {...(index % 2 === 0 ? { min: 0, max: 1 } : { min: -2, max: 3 })}
              value={points[index]}
              onChange={(event) => update(index, event.currentTarget.valueAsNumber)}
            />
          </label>
        ))}
      </div>
      <div className="studio-run">
        <span
          key={run}
          data-run={run > 0}
          style={{ animationDuration: duration, animationTimingFunction: String(value) }}
        />
      </div>
      <Button type="button" size="sm" variant="outline" onClick={() => setRun(run + 1)}>
        Play
      </Button>
    </div>
  );
}
