import type { Direction } from "@prism-system/contract";
import type { ColorScheme, PrismProviderProps } from "@prism-system/native-core";
import {
  DesignSystem as SystemPlr,
  systemPlrNativeTokens,
} from "@prism-system/ui-system-plr-native";

export interface GallerySettings {
  scheme: ColorScheme | "system";
  direction: Direction;
}

/** Families are registered under the names that the token source lists. */
export const FONTS: NonNullable<PrismProviderProps["fonts"]> = {
  Manrope: {
    400: "Manrope_400Regular",
    500: "Manrope_500Medium",
    600: "Manrope_600SemiBold",
    700: "Manrope_700Bold",
  },
  Literata: {
    400: "Literata_400Regular",
    600: "Literata_600SemiBold",
    700: "Literata_700Bold",
  },
  Caveat: { 500: "Caveat_500Medium", 700: "Caveat_700Bold" },
};

/** The system on show. Another native system is added here and nowhere else. */
export const SYSTEM = { definition: SystemPlr, tokens: systemPlrNativeTokens };
