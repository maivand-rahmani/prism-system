import type { NativeTheme } from "@prism-system/native-core";
import {
  compositeOver,
  contrastRatio,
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

/** WCAG AA for text of a normal size. */
const READABLE = 4.5;

/** Ink and quiet fill of a status. Ink falls back to the text color when its own is too pale. */
export function statusLook({ colors }: NativeTheme, status: keyof NativeTheme["colors"]["status"]) {
  const color = colors.status[status];
  const fill = tint(color, 0.14, colors.surface.raised);
  const readable = contrastRatio(read(color), read(fill)) >= READABLE;
  return { ink: readable ? color : colors.text.primary, fill };
}

/** Fill of a chosen checkbox, radio button, or switch. */
export const chosenFill = ({ colors }: NativeTheme) => colors.action.primary;
