import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { THEMES, THEME_COLORS } from "../../src/lib/themes";

// The browser-bar color is a copy of each theme's --bg; keep the two in step.
const css = readFileSync(resolve(import.meta.dirname, "../../src/styles/global.css"), "utf8");

describe("theme-color", () => {
  it.each(THEMES)("%s matches its --bg in global.css", (theme) => {
    const block = css.match(new RegExp(`\\[data-theme="${theme}"\\][^{]*\\{([^}]*)\\}`))?.[1] ?? "";
    expect(block.match(/--bg:\s*(#[\da-f]{6})/i)?.[1]).toBe(THEME_COLORS[theme]);
  });
});
