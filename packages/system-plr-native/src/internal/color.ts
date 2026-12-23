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
