import type { ImageStyle, TextStyle, ViewStyle } from "react-native";

import { usePrismTheme, type NativeTheme } from "../theme/provider.js";

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Build styles from the theme once per theme, not once per render.
 *
 * ```ts
 * const useStyles = createStyles(({ colors, tokens }) => ({
 *   root: { backgroundColor: colors.surface.raised, padding: tokens.spacing.scale[4] },
 * }));
 * ```
 */
export function createStyles<const T extends NamedStyles>(
  build: (theme: NativeTheme) => T,
): () => T {
  const cache = new WeakMap<NativeTheme, T>();
  return function useStyles() {
    const theme = usePrismTheme();
    const cached = cache.get(theme);
    if (cached) return cached;
    const styles = build(theme);
    cache.set(theme, styles);
    return styles;
  };
}
