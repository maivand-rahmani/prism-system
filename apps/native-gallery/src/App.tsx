import { Caveat_500Medium } from "@expo-google-fonts/caveat/500Medium";
import { Caveat_700Bold } from "@expo-google-fonts/caveat/700Bold";
import { Literata_400Regular } from "@expo-google-fonts/literata/400Regular";
import { Literata_600SemiBold } from "@expo-google-fonts/literata/600SemiBold";
import { Literata_700Bold } from "@expo-google-fonts/literata/700Bold";
import { Manrope_400Regular } from "@expo-google-fonts/manrope/400Regular";
import { Manrope_500Medium } from "@expo-google-fonts/manrope/500Medium";
import { Manrope_600SemiBold } from "@expo-google-fonts/manrope/600SemiBold";
import { Manrope_700Bold } from "@expo-google-fonts/manrope/700Bold";
import { PrismProvider, usePrismTheme } from "@prism-system/native-core";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { BackHandler, I18nManager } from "react-native";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";

import { Home } from "./Home";
import { ScreenFrame } from "./ScreenFrame";
import { SCREENS, type ScreenId } from "./screens";
import { FONTS, SYSTEM, type GallerySettings } from "./settings";

export default function App() {
  const [fontsReady, fontError] = useFonts({
    Caveat_500Medium,
    Caveat_700Bold,
    Literata_400Regular,
    Literata_600SemiBold,
    Literata_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });
  const [settings, setSettings] = useState<GallerySettings>({
    scheme: "system",
    direction: I18nManager.isRTL ? "rtl" : "ltr",
  });

  // Without the bundled fonts the platform fonts still show every component.
  if (!fontsReady && !fontError) return null;
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <PrismProvider
        tokens={SYSTEM.tokens}
        scheme={settings.scheme}
        direction={settings.direction}
        fonts={fontError ? undefined : FONTS}
      >
        <Navigator settings={settings} onSettingsChange={setSettings} />
      </PrismProvider>
    </SafeAreaProvider>
  );
}

interface NavigatorProps {
  settings: GallerySettings;
  onSettingsChange: (settings: GallerySettings) => void;
}

/** Two levels are enough here, so the gallery needs no navigation package. */
function Navigator({ settings, onSettingsChange }: NavigatorProps) {
  const { scheme } = usePrismTheme();
  const [open, setOpen] = useState<ScreenId | null>(null);

  useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setOpen(null);
      return true;
    });
    return () => subscription.remove();
  }, [open]);

  const screen = SCREENS.find(({ id }) => id === open);
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {screen ? (
        <ScreenFrame key={screen.id} title={screen.title} onBack={() => setOpen(null)}>
          <screen.Component />
        </ScreenFrame>
      ) : (
        <Home settings={settings} onSettingsChange={onSettingsChange} onOpen={setOpen} />
      )}
    </>
  );
}
