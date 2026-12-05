import { readFileSync, statSync } from "node:fs";
import { basename, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { distFiles, readDist, textOf } from "./helpers";

const files = distFiles();
const rel = (f: string) => relative(process.cwd(), f);
// latin1 maps every byte to one char, so byte patterns survive in binary files too.
const read = (f: string) => readFileSync(f, "latin1");

describe("privacy guard", () => {
  // 100.64.0.0/10 is the CGNAT range Tailscale hands out (100.64.* to 100.127.*).
  const forbidden: [string, RegExp][] = [
    // Any IPv4 at all: a static site has no reason to print one, and naming
    // the real VPS address here would publish it in this public repo.
    ["an IPv4 address", /\b(?:\d{1,3}\.){3}\d{1,3}\b/],
    ["a tailnet (100.64.0.0/10) address", /\b100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/],
    ["a Tailscale MagicDNS name (ts.net)", /ts\.net/i],
    ["a gmail address", /@gmail\.com/i],
    ["a mailto: link", /mailto:/i],
  ];

  it("scans a non-trivial number of files", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(forbidden)("no file contains %s", (_, pattern) => {
    const hits = files.filter((f) => pattern.test(read(f))).map(rel);
    expect(hits).toEqual([]);
  });
});

describe("content security policy", () => {
  // nginx/security-headers.conf allows fonts from 'self' only. A data: font
  // (Vite inlines small files) would be blocked and fall back silently.
  it("has no data: fonts in the built CSS", () => {
    const hits = files.filter((f) => f.endsWith(".css") && /url\(\s*["']?data:(?:font|application\/font)/i.test(read(f))).map(rel);
    expect(hits).toEqual([]);
  });
});

describe("no email address", () => {
  // Vite and Astro ship strings like "@fontsource/..." that are not addresses, so
  // match a word right before the @ and a dotted host right after.
  const email = /[\w.+-]+@[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}\b/i;
  it("is in no HTML or JS file", () => {
    const hits = files.filter((f) => /\.(html|js)$/.test(f) && email.test(read(f))).map(rel);
    expect(hits).toEqual([]);
  });
});

describe("uses page", () => {
  // Naming the admin UI, monitoring or CI runner of the VPS that serves this
  // site would hand out its attack surface.
  const exposing = /arcane|prometheus|grafana|fail2ban|adguard|\brunner\b|wakapi|garmin/i;
  it("stays generic about the host's own tooling", () => {
    expect(textOf(readDist("uses/index.html"))).not.toMatch(exposing);
  });
});

describe("avatar images", () => {
  const images = files.filter((f) => /\.(avif|webp|jpe?g|png|gif)$/i.test(f));
  const avatars = images.filter((f) => basename(f).startsWith("avatar"));

  it.each(["avif", "webp"])("ships a resized avatar as %s", (ext) => {
    expect(avatars.some((f) => f.endsWith(`.${ext}`))).toBe(true);
  });

  it("has no image over 150 KB", () => {
    const big = images.filter((f) => statSync(f).size > 150 * 1024).map(rel);
    expect(big).toEqual([]);
  });

  it("has no C2PA or Exif metadata in any image", () => {
    const dirty = images.filter((f) => /c2pa|Exif\0\0/i.test(read(f))).map(rel);
    expect(dirty).toEqual([]);
  });
});

describe("404 page", () => {
  it("has no canonical link to a URL that does not exist and is noindex", () => {
    const html = readDist("404.html");
    expect(html).not.toMatch(/rel="canonical"/);
    expect(html).not.toMatch(/property="og:url"/);
    expect(html).toMatch(/<meta name="robots" content="noindex"/);
  });

  it("other pages keep their canonical", () => {
    expect(readDist("uses/index.html")).toContain('<link rel="canonical" href="https://fudio101.com/uses/"');
  });
});

describe("CV page", () => {
  it("does not freeze a running duration at build time", () => {
    expect(textOf(readDist("cv/index.html"))).not.toMatch(/Present · \d/);
  });
});

describe("tone", () => {
  // The owner is not job hunting; the site must not say so.
  const jobHunting = /open to (?:work|opportunities)|looking for (?:a |new )?(?:job|work|role|opportunit)|available for hire|hire me/i;

  it("no HTML page uses job-hunting wording", () => {
    const pages = files.filter((f) => f.endsWith(".html"));
    expect(pages.length).toBeGreaterThanOrEqual(5);
    const hits = pages.filter((f) => jobHunting.test(read(f))).map(rel);
    expect(hits).toEqual([]);
  });
});
