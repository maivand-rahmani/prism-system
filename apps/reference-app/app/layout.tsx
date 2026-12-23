import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
// @prism-system:styles:begin
import "@prism-system/ui-harbor/styles.css";
import "@prism-system/ui-system-a/styles.css";
import "@prism-system/ui-system-b/styles.css";
import "@prism-system/ui-system-plr/styles.css";
// @prism-system:styles:end
import "./fonts.css";
import "./reference.css";
import { THEME_BOOT_SCRIPT, THEME_COLORS } from "./theme";

export const metadata: Metadata = {
  title: "Maivand reference app",
  description: "A fixed composition for validating interchangeable design systems.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* Runs before the app paints: the package theme keys off data-prism-theme. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
