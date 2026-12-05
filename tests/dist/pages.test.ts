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
