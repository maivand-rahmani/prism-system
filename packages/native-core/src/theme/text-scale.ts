/**
 * Android 14 and later enlarge small text more than large text. It applies the
 * same curve to a line height, so a 23 dp line around 16 dp text grows less than
 * the text and lines close up. These are the platform's own curves, by the
 * user's font scale; the first row is the size before scaling.
 */
const SIZES = [0, 8, 10, 12, 14, 18, 20, 24, 30, 100];
const CURVES: readonly (readonly [scale: number, sizes: readonly number[]])[] = [
  [1, SIZES],
  [1.15, [0, 9.2, 11.5, 13.8, 16.4, 19.8, 21.8, 25.2, 30, 100]],
  [1.3, [0, 10.4, 13, 15.6, 18.8, 21.6, 23.6, 26.4, 30, 100]],
  [1.5, [0, 12, 15, 18, 22, 24, 26, 28, 30, 100]],
  [1.8, [0, 14.4, 18, 21.6, 24.4, 27.6, 30.8, 32.8, 34.8, 100]],
  [2, [0, 16, 20, 24, 26, 30, 34, 36, 38, 100]],
];

function interpolate(value: number, from: readonly number[], to: readonly number[]): number {
  const found = from.findIndex((edge) => value <= edge);
  const right = found === -1 ? from.length - 1 : Math.max(1, found);
  const [x0 = 0, x1 = 1, y0 = 0, y1 = 1] = [from[right - 1], from[right], to[right - 1], to[right]];
  return y0 + ((value - x0) / (x1 - x0)) * (y1 - y0);
}

function curve(scale: number): readonly number[] {
  const upper = CURVES.findIndex(([at]) => scale <= at);
  if (upper === 0) return SIZES;
  const [high, highSizes] = CURVES[upper === -1 ? CURVES.length - 1 : upper]!;
  if (upper === -1 || high === scale) return highSizes;
  const [low, lowSizes] = CURVES[upper - 1]!;
  const share = (scale - low) / (high - low);
  return highSizes.map((size, index) => lowSizes[index]! + (size - lowSizes[index]!) * share);
}

/** Size on an Android 14 screen of a text or line that is `size` before scaling. */
export function androidScaledSize(size: number, fontScale: number): number {
  return interpolate(size, SIZES, curve(fontScale));
}

/**
 * The line height to ask Android for, so that after its scaling the line is
 * still `ratio` times as tall as the text.
 */
export function androidLineHeight(fontSize: number, ratio: number, fontScale: number): number {
  return interpolate(androidScaledSize(fontSize, fontScale) * ratio, curve(fontScale), SIZES);
}
