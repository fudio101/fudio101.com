import { describe, expect, it } from "vitest";
import { isExternal, linkAttrs } from "../../src/lib/links";

describe("isExternal", () => {
  it.each([
    "https://github.com/fudio101",
    "http://example.com",
    "https://www.facebook.com/1.fudio",
    "https://nownownow.com/about",
  ])("%s is external", (url) => expect(isExternal(url)).toBe(true));

  it.each(["/cv", "/uses", "/", "#main", "https://fudio101.com/cv", "https://www.fudio101.com/", "tel:+10000000000"])(
    "%s stays in this tab",
    (url) => expect(isExternal(url)).toBe(false),
  );

  it("does not mistake a lookalike host for our own", () => {
    expect(isExternal("https://fudio101.com.evil.example/")).toBe(true);
    expect(isExternal("https://notfudio101.com/")).toBe(true);
  });
});

describe("linkAttrs", () => {
  it("opens an external link in a new tab without leaking the opener", () => {
    expect(linkAttrs("https://github.com/fudio101")).toEqual({ target: "_blank", rel: "noopener noreferrer" });
  });

  it("keeps an extra rel such as me", () => {
    expect(linkAttrs("https://github.com/fudio101", "me")).toEqual({ target: "_blank", rel: "me noopener noreferrer" });
  });

  it("leaves an internal link alone but keeps its rel", () => {
    expect(linkAttrs("/cv")).toEqual({});
    expect(linkAttrs("/cv", "me")).toEqual({ rel: "me" });
  });
});
