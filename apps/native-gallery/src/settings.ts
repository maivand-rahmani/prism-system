import type { Direction } from "@prism-system/contract";
import type { ColorScheme, PrismProviderProps } from "@prism-system/native-core";
import { DesignSystem } from "prism:system";

export interface GallerySettings {
  scheme: ColorScheme | "system";
  direction: Direction;
}

/**
 * Families are registered under the names that the token source lists. These are the fonts of
 * System PLR; a system whose fonts are missing here shows its fallback platform font.
 */
export const FONTS: NonNullable<PrismProviderProps["fonts"]> = {
  Onest: {
    400: "Onest_400Regular",
    500: "Onest_500Medium",
    600: "Onest_600SemiBold",
    700: "Onest_700Bold",
  },
  Literata: {
    400: "Literata_400Regular",
    600: "Literata_600SemiBold",
    700: "Literata_700Bold",
  },
  Caveat: { 500: "Caveat_500Medium", 700: "Caveat_700Bold" },
};

/** The system on show. `metro.config.js` decides which package `prism:system` is. */
export const SYSTEM = { definition: DesignSystem, tokens: DesignSystem.tokens };
