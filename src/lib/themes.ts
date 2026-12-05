export const THEMES = ["mocha", "latte", "gruvbox", "tokyonight"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_KEY = "theme";
