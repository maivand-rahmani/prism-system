/**
 * App-owned theme boot for the reference app.
 *
 * The package themes itself from `:root[data-prism-theme]`, so the attribute has
 * to exist before the first paint. The inline script below runs as the first
 * child of `<body>`, reads the saved choice (or the OS preference), paints the
 * document, and rewrites the two `theme-color` metas into one live value.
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
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas.length === 0) {
      var meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      meta.setAttribute("content", color);
      document.head.appendChild(meta);
    } else {
      for (var index = 0; index < metas.length; index += 1) {
        if (index === 0) {
          metas[index].setAttribute("content", color);
          metas[index].removeAttribute("media");
        } else if (metas[index].parentNode) {
          metas[index].parentNode.removeChild(metas[index]);
        }
      }
    }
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

  const color = THEME_COLORS[theme];
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = color;
    document.head.append(meta);
  } else {
    metas.forEach((meta, index) => {
      if (index === 0) {
        meta.content = color;
        meta.removeAttribute("media");
      } else {
        meta.remove();
      }
    });
  }

  if (options.persist !== false) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* Storage can be unavailable (private mode); the theme still applies. */
    }
  }
}
