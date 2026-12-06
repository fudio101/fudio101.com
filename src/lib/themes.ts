export const THEMES = ["mocha", "latte", "gruvbox", "tokyonight"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_KEY = "theme";

/** Each theme's --bg, for <meta name="theme-color"> (the mobile browser bar). */
export const THEME_COLORS: Record<Theme, string> = {
  mocha: "#1e1e2e",
  latte: "#eff1f5",
  gruvbox: "#282828",
  tokyonight: "#1a1b26",
};

/** Apply and remember a theme. Browser only; the theme-color meta follows via Base.astro. */
export function setTheme(name: Theme) {
  document.documentElement.dataset.theme = name;
  try {
    localStorage.setItem(THEME_KEY, name);
  } catch {}
}
