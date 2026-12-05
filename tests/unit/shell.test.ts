import { describe, expect, it } from "vitest";
import { createShell, type ShellResult } from "../../src/lib/shell";
import resume from "../../src/data/resume.json";

const text = (r: ShellResult) => r.lines.map((l) => l.text).join("\n");
const shell = () => createShell(resume, { themes: ["mocha", "latte", "gruvbox", "tokyonight"] });

describe("running a command", () => {
  it("whoami prints the name and the headline", () => {
    const out = text(shell().run("whoami"));
    expect(out).toContain("Adrian Nguyen");
    expect(out).toContain("Payments & Distributed Systems");
  });

  it("ignores surrounding whitespace and letter case", () => {
    expect(text(shell().run("  WhoAmI "))).toContain("Adrian Nguyen");
  });

  it("an unknown command says so and points to help", () => {
    const r = shell().run("rm -rf /");
    expect(r.lines[0]).toMatchObject({ tone: "error" });
    expect(text(r)).toContain("command not found: rm");
    expect(text(r)).toContain("help");
  });

  it.each(["constructor", "__proto__", "toString", "hasOwnProperty"])("inherited object keys are not commands: %s", (name) => {
    const r = shell().run(name);
    expect(r.lines[0]).toMatchObject({ tone: "error" });
    expect(text(r)).toContain(`command not found: ${name}`);
  });

  it("an empty line prints nothing", () => {
    expect(shell().run("   ").lines).toEqual([]);
  });
});

describe("help", () => {
  it("lists every command the shell understands", () => {
    const out = text(shell().run("help"));
    for (const c of ["whoami", "now", "projects", "experience", "skills", "contact", "cv", "uses", "neofetch", "fb", "theme", "clear", "exit"]) {
      expect(out).toMatch(new RegExp(`^\\s*${c}\\b`, "m"));
    }
  });
});

describe("theme", () => {
  it("switches to a known theme", () => {
    expect(shell().run("theme gruvbox").effect).toEqual({ type: "theme", name: "gruvbox" });
  });

  it("refuses an unknown theme and lists the real ones", () => {
    const r = shell().run("theme solarized");
    expect(r.effect).toBeUndefined();
    expect(r.lines[0]).toMatchObject({ tone: "error" });
    expect(text(r)).toContain("mocha, latte, gruvbox, tokyonight");
  });

  it("without a name lists the themes", () => {
    const r = shell().run("theme");
    expect(r.effect).toBeUndefined();
    expect(text(r)).toContain("mocha, latte, gruvbox, tokyonight");
  });
});

describe("commands that leave the shell", () => {
  it.each([
    ["fb", { type: "navigate", url: "https://www.facebook.com/1.fudio" }],
    ["cv", { type: "navigate", url: "/cv" }],
    ["uses", { type: "navigate", url: "/uses" }],
    ["clear", { type: "clear" }],
    ["exit", { type: "exit" }],
  ])("%s", (cmd, effect) => {
    expect(shell().run(cmd).effect).toEqual(effect);
  });
});

describe("experience", () => {
  it("lists each job with its date range, newest first", () => {
    const out = text(shell().run("experience"));
    expect(out.indexOf("Qualgo")).toBeLessThan(out.indexOf("Axon"));
    expect(out).toContain("Nov 2023 – Aug 2025");
    expect(out).toContain("1 yr 10 mos");
  });
});

describe("neofetch", () => {
  it("uses the prompt-style host, not something that reads as an email address", () => {
    const out = text(shell().run("neofetch"));
    expect(out).toContain("adrian@fudio101");
    expect(out).not.toMatch(/@[\w-]+\.[a-z]{2,}/i);
  });
});

describe("tab completion", () => {
  it("finishes a unique command and adds a space", () => {
    expect(shell().complete("neo")).toEqual({ value: "neofetch ", options: [] });
  });

  it("offers the candidates when the prefix is ambiguous", () => {
    expect(shell().complete("c")).toEqual({ value: "c", options: ["clear", "contact", "cv"] });
  });

  it("extends to the longest shared prefix", () => {
    expect(shell().complete("con")).toEqual({ value: "contact ", options: [] });
    expect(shell().complete("e")).toEqual({ value: "ex", options: ["exit", "experience"] });
  });

  it("completes theme names after `theme`", () => {
    expect(shell().complete("theme g")).toEqual({ value: "theme gruvbox ", options: [] });
  });

  it("leaves unknown input alone", () => {
    expect(shell().complete("zz")).toEqual({ value: "zz", options: [] });
  });
});

describe("history", () => {
  it("walks back through earlier commands and forward to the draft", () => {
    const sh = shell();
    sh.run("whoami");
    sh.run("help");
    expect(sh.previous("dra")).toBe("help");
    expect(sh.previous("dra")).toBe("whoami");
    expect(sh.previous("dra")).toBe("whoami"); // stops at the oldest
    expect(sh.next("")).toBe("help");
    expect(sh.next("")).toBe("dra"); // back to what was being typed
  });

  it("skips blank lines and repeated commands", () => {
    const sh = shell();
    sh.run("now");
    sh.run("now");
    sh.run("  ");
    expect(sh.previous("")).toBe("now");
    expect(sh.previous("")).toBe("now");
    expect(sh.next("")).toBe("");
  });

  it("leaves a line you are typing alone when you press down without browsing", () => {
    const sh = shell();
    sh.run("whoami");
    expect(sh.next("proj")).toBe("proj");
  });

  it("starts from the newest entry again after each command", () => {
    const sh = shell();
    sh.run("now");
    sh.run("skills");
    sh.previous("");
    sh.previous("");
    sh.run("contact");
    expect(sh.previous("")).toBe("contact");
  });
});
