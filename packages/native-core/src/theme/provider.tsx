import type { Direction } from "@prism-system/contract";
import type { NativeTokens } from "@prism-system/contract/tokens";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { I18nManager, useColorScheme } from "react-native";

import type { FontRegistry } from "./fonts.js";
import { useReducedMotion } from "./motion.js";

export type ColorScheme = "light" | "dark";

/** Everything a native component needs to draw itself. */
export interface NativeTheme {
  scheme: ColorScheme;
  /** Semantic colors of the active scheme. */
  colors: NativeTokens["themes"][ColorScheme]["color"];
  /** The full token tree of the active system. */
  tokens: NativeTokens;
  direction: Direction;
  /** The user asked the system to reduce motion. */
  reducedMotion: boolean;
  fonts: FontRegistry;
  preferredFamilies: readonly string[];
}

export interface PrismProviderProps {
  /** Tokens of the design system, from its `./tokens` entry. */
  tokens: NativeTokens;
  /** `system` follows the device setting. Defaults to `system`. */
  scheme?: ColorScheme | "system";
  /** Defaults to the direction React Native started with. */
  direction?: Direction;
  /** Fonts the application has loaded; see {@link FontRegistry}. */
  fonts?: FontRegistry;
  /** Families to try first for the current language. */
  preferredFamilies?: readonly string[];
  children?: ReactNode;
}

const NO_FONTS: FontRegistry = {};
const NO_FAMILIES: readonly string[] = [];

const ThemeContext = createContext<NativeTheme | null>(null);

/**
 * Supplies tokens and platform preferences to every component below it.
 *
 * It renders no view of its own. Nesting is allowed, so a preview can show
 * another scheme, direction, or system inside the current one.
 */
export function PrismProvider({
  tokens,
  scheme = "system",
  direction = I18nManager.isRTL ? "rtl" : "ltr",
  fonts = NO_FONTS,
  preferredFamilies = NO_FAMILIES,
  children,
}: PrismProviderProps) {
  const deviceScheme = useColorScheme() === "dark" ? "dark" : "light";
  const reducedMotion = useReducedMotion();
  const activeScheme = scheme === "system" ? deviceScheme : scheme;

  const theme = useMemo<NativeTheme>(
    () => ({
      scheme: activeScheme,
      colors: tokens.themes[activeScheme].color,
      tokens,
      direction,
      reducedMotion,
      fonts,
      preferredFamilies,
    }),
    [activeScheme, tokens, direction, reducedMotion, fonts, preferredFamilies],
  );

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The active theme. Throws outside a provider, because tokens have no default. */
export function usePrismTheme(): NativeTheme {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error("Prism components must be rendered inside <PrismProvider tokens={...}>.");
  }
  return theme;
}
