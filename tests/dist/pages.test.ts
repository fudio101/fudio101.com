import { describe, expect, it } from "vitest";
import { readDist, resume, textOf } from "./helpers";

describe("homepage is server-rendered (no JS needed)", () => {
  const text = textOf(readDist("index.html"));

  it("shows the name", () => {
    expect(text).toContain(resume.basics.name);
  });

  it.each(resume.projects.map((p) => p.name))("shows project %s", (name) => {
    expect(text).toContain(name);
  });

  it.each(resume.work.map((w) => w.name))("shows employer %s", (name) => {
    expect(text).toContain(name);
  });

  it.each(resume.openSource.map((o) => o.name))("shows open-source entry %s", (name) => {
    expect(text).toContain(name);
  });

  it.each(resume.now.items)("shows now item: %s", (item) => {
    expect(text).toContain(item);
  });
});

describe("CV page", () => {
  const html = readDist("cv/index.html");
  const text = textOf(html);

  it.each(resume.work.flatMap((w) => w.highlights.map((h) => [w.name, h])))("keeps full highlight (%s): %s", (_, h) => {
    expect(text).toContain(h);
  });

  it("has no photo", () => {
    expect(html).not.toMatch(/<img\b/i);
    expect(html).not.toMatch(/avatar/i);
  });
});

describe("uses page", () => {
  const text = textOf(readDist("uses/index.html"));

  it.each(resume.uses.map((g) => g.name))("lists group %s", (name) => {
    expect(text).toContain(name);
  });
});

describe("redirects and errors", () => {
  it("/fb redirects to Facebook", () => {
    const html = readDist("fb/index.html");
    expect(html).toContain("https://www.facebook.com/1.fudio");
    expect(html).toMatch(/http-equiv="refresh"/i);
  });

  it("has a 404 page", () => {
    expect(readDist("404.html")).toMatch(/<html/i);
  });
});

describe("every page shares the same chrome", () => {
  const pages: [string, string][] = [
    ["index.html", ""],
    ["cv/index.html", "/cv"],
    ["uses/index.html", "/uses"],
    ["404.html", ""],
  ];
  const navOf = (html: string) => html.match(/<nav aria-label="Pages"[\s\S]*?<\/nav>/)?.[0] ?? "";

  it.each(pages)("%s has the cv and uses links, theme and shell buttons in its nav", (file) => {
    const nav = navOf(readDist(file));
    expect(nav).toMatch(/href="\/cv"/);
    expect(nav).toMatch(/href="\/uses"/);
    expect(nav).toMatch(/data-theme-cycle/);
    expect(nav).toMatch(/data-shell-open/);
    // Navigation lives in the header only: no extra actions, and the prompt is the way home.
    expect(nav).not.toMatch(/data-print/);
    expect(nav).not.toMatch(/href="\/"/);
  });

  it.each(pages)("%s ships the shell dialog", (file) => {
    expect(readDist(file)).toMatch(/<dialog id="shell"/);
  });

  it.each(pages)("%s marks only its own page as current", (file, path) => {
    const links = navOf(readDist(file)).match(/<a\b[^>]*>/g) ?? [];
    const current = links.filter((a) => /aria-current="page"/.test(a)).map((a) => a.match(/href="([^"]+)"/)?.[1]);
    expect(current).toEqual(path ? [path] : []);
  });

  it.each(pages)("%s keeps its JS-only buttons hidden until the script runs", (file) => {
    const buttons = readDist(file).match(/<button\b[^>]*data-(?:shell-open|theme-cycle|print)\b[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThanOrEqual(2);
    for (const b of buttons) expect(b).toMatch(/\shidden\b/);
  });

  it("the homepage's prompt is not a link to itself; the others link home", () => {
    expect(readDist("index.html")).not.toMatch(/<a class="host"/);
    for (const [file] of pages.slice(1)) expect(readDist(file)).toMatch(/<a class="host"[^>]*href="\/"/);
  });

  it("puts the print button on the CV sheet, not in the header", () => {
    const html = readDist("cv/index.html");
    expect(html.match(/<header class="top[\s\S]*?<\/header>/)?.[0]).not.toMatch(/data-print/);
    expect(html.match(/<article class="sheet[\s\S]*<\/article>/)?.[0]).toMatch(/data-print/);
  });

  it.each(pages)("%s has one theme-color per OS scheme: Mocha dark, Latte light", (file) => {
    const metas = readDist(file).match(/<meta name="theme-color"[^>]*>/g) ?? [];
    expect(metas).toHaveLength(2);
    expect(metas.join("")).toMatch(/content="#1e1e2e" media="\(prefers-color-scheme: dark\)"/);
    expect(metas.join("")).toMatch(/content="#eff1f5" media="\(prefers-color-scheme: light\)"/);
  });
});
