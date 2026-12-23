import type { NativeTheme } from "@prism-system/native-core";
import {
  compositeOver,
  formatPortableColor,
  parseColor,
} from "@prism-system/contract/tokens/color";

function read(color: string) {
  const parsed = parseColor(color);
  // Generated tokens are always portable, so this only catches a broken override.
  if (!parsed) throw new Error(`"${color}" is not a color React Native can draw.`);
  return parsed;
}

/** The native form of `color-mix(in srgb, color <share>, transparent)`. */
export function withAlpha(color: string, share: number): string {
  const parsed = read(color);
  return formatPortableColor({ ...parsed, a: parsed.a * share });
}

/** The native form of `color-mix(in srgb, color <share>, base)` on an opaque base. */
export function tint(color: string, share: number, base: string): string {
  const parsed = read(color);
  return formatPortableColor(compositeOver({ ...parsed, a: parsed.a * share }, read(base)));
}

const ACCENT = { info: "sky", success: "forest", warning: "honey", danger: "clay" } as const;

/** Ink and quiet fill of a status: the brand's accent pair, or shades of the status color. */
export function statusLook({ colors }: NativeTheme, status: keyof typeof ACCENT) {
  const color = colors.status[status];
  const { accent } = colors;
  return {
    ink: accent?.[ACCENT[status]] ?? color,
    fill: accent?.[`${ACCENT[status]}Soft`] ?? tint(color, 0.14, colors.surface.raised),
  };
}

/** Fill of a chosen checkbox, radio button, or switch. */
export const chosenFill = ({ colors }: NativeTheme) =>
  colors.accent?.forest ?? colors.action.primary;
