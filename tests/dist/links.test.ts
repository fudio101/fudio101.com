import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { distFiles } from "./helpers";

// Astro's generated redirect stub (/fb/) is not a page: its one link is the "redirecting" fallback text.
const pages = distFiles()
  .filter((f) => f.endsWith(".html"))
  .map((f) => readFileSync(f, "utf8"))
  .filter((html) => !html.includes('http-equiv="refresh"'));
/** Every opening <a ...> tag across the built pages. */
const anchors = () => pages.flatMap((html) => [...html.matchAll(/<a\s[^>]*>/g)].map((m) => m[0]));
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const OWN = /^https?:\/\/(?:www\.)?fudio101\.com(?:[/?#:]|$)/;

describe("external links", () => {
  const external = anchors().filter((a) => /^https?:\/\//.test(attr(a, "href") ?? "") && !OWN.test(attr(a, "href")!));

  it("exist to be checked", () => {
    expect(external.length).toBeGreaterThan(5);
  });

  it.each(external.map((a) => [attr(a, "href"), a]))("%s opens in a new tab safely", (_, tag) => {
    expect(attr(tag, "target")).toBe("_blank");
    expect(attr(tag, "rel")).toMatch(/\bnoopener\b/);
  });

  it("keeps rel=me on the profile links", () => {
    const me = external.filter((a) => /\bme\b/.test(attr(a, "rel") ?? ""));
    expect(me.length).toBeGreaterThan(0);
  });
});

describe("internal links", () => {
  it("stay in the same tab", () => {
    const tags = anchors().filter((a) => attr(a, "href")?.startsWith("/"));
    expect(tags.length).toBeGreaterThan(5);
    expect(tags.filter((a) => attr(a, "target"))).toEqual([]);
  });
});
