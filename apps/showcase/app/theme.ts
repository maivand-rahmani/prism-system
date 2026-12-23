/**
 * App-owned theme boot for the showcase.
 *
 * The package themes itself from `:root[data-prism-theme]`, so the attribute has
 * to exist before the first paint. The inline script below runs as the first
 * child of `<body>`, reads the saved choice (or the OS preference), paints the
 * document, and adds the one `theme-color` meta. Next must not render that meta
 * as well: React removes what it rendered when the page changes, and removing a
 * node a script already took out breaks the navigation.
 */

export type AppTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "prism-theme";

/** Matches the System A Meridian paper / green-black canvas at the top of the page. */
export const THEME_COLORS: Record<AppTheme, string> = {
  light: "#f3f1ea",
  dark: "#0f1210",
};

export const THEME_BOOT_SCRIPT = `(function () {
  try {
    var key = ${JSON.stringify(THEME_STORAGE_KEY)};
    var colors = ${JSON.stringify(THEME_COLORS)};
    var stored = window.localStorage.getItem(key);
    var prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = stored === "dark" || stored === "light" ? stored : prefersDark ? "dark" : "light";
    var root = document.documentElement;
    var color = colors[theme];
    root.dataset.prismTheme = theme;
    root.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", color);
  } catch (error) {
    /* A blocked storage read must never block the first paint. */
  }
})();`;

/** Read the theme the boot script already applied. */
export function readThemeFromDocument(): AppTheme {
  return document.documentElement.dataset.prismTheme === "dark" ? "dark" : "light";
}

/**
 * Apply a theme after hydration. The single `theme-color` meta is kept live so
 * the status bar and browser chrome follow an explicit toggle, not just the OS.
 */
export function applyTheme(theme: AppTheme, options: { persist?: boolean } = {}): void {
  const root = document.documentElement;
  root.dataset.prismTheme = theme;
  root.style.colorScheme = theme;

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = THEME_COLORS[theme];

  if (options.persist !== false) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* Storage can be unavailable (private mode); the theme still applies. */
    }
  }
}
