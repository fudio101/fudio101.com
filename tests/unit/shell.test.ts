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
    for (const c of ["whoami", "now", "projects", "experience", "skills", "contact", "cv", "uses", "neofetch", "theme", "clear", "exit"]) {
      expect(out).toMatch(new RegExp(`^\\s*${c}\\b`, "m"));
    }
  });
});

describe("fb", () => {
  it("is not a command: contact already lists Facebook", () => {
    const sh = shell();
    expect(text(sh.run("help"))).not.toMatch(/^\s*fb\b/m);
    expect(text(sh.run("contact"))).toContain("facebook.com");
    expect(sh.chips).not.toContain("fb");
    expect(sh.complete("f")).toEqual({ value: "f", options: [] });
    expect(sh.suggest("f")).toBe("");
    const r = sh.run("fb");
    expect(r.lines[0]).toMatchObject({ tone: "error" });
    expect(text(r)).toContain("command not found: fb");
    expect(r.effect).toBeUndefined();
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

  describe("colors per segment", () => {
    const withArt = () => createShell(resume, { themes: ["mocha", "latte"], portrait: "##\n##\n##\n##\n##\n##\n##\n##\n##\n##\n" });
    const row = (sh: ReturnType<typeof withArt>, needle: string) => sh.run("neofetch").lines.find((l) => l.text.includes(needle))!;

    it("keeps the art plain and paints the header accent", () => {
      const parts = row(withArt(), "adrian@fudio101").parts!;
      expect(parts[0].text).toContain("##");
      expect(parts[0].tone).toBeUndefined();
      expect(parts.find((p) => p.text === "adrian@fudio101")).toMatchObject({ tone: "accent" });
    });

    it("mutes the dashed rule", () => {
      expect(row(withArt(), "----").parts!.find((p) => /^-+$/.test(p.text))).toMatchObject({ tone: "muted" });
    });

    it("paints a label accent-2 and leaves its value plain", () => {
      const parts = row(withArt(), "Host:").parts!;
      expect(parts.find((p) => p.text.trim() === "Host:")).toMatchObject({ tone: "accent-2" });
      const value = parts.find((p) => p.text === "Qualgo Technologies Vietnam")!;
      expect(value).toBeDefined();
      expect(value.tone).toBeUndefined();
    });

    it("colors the info the same way without the portrait", () => {
      const parts = row(shell(), "Host:").parts!;
      expect(parts[0]).toMatchObject({ text: "Host: ", tone: "accent-2" });
      expect(parts[1]).toEqual({ text: "Qualgo Technologies Vietnam" });
    });

    it("every label is accent-2, and the parts spell out the line text", () => {
      const lines = withArt().run("neofetch").lines;
      for (const label of ["OS:", "Host:", "Uptime:", "Shell:", "Packages:", "Location:", "Themes:"]) {
        const parts = lines.find((l) => l.text.includes(label))!.parts!;
        expect(parts.find((p) => p.text.trim() === label)).toMatchObject({ tone: "accent-2" });
      }
      for (const l of lines) expect(l.parts!.map((p) => p.text).join("")).toBe(l.text);
    });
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

describe("suggest (inline autosuggestion)", () => {
  it("has nothing to say about an empty line", () => {
    expect(shell().suggest("")).toBe("");
    expect(shell().suggest("   ")).toBe("");
  });

  it("finishes a command name", () => {
    expect(shell().suggest("wh")).toBe("oami");
    expect(shell().suggest("neo")).toBe("fetch");
  });

  it("picks the first of several matches alphabetically", () => {
    expect(shell().suggest("c")).toBe("lear"); // clear, contact, cv
    expect(shell().suggest("e")).toBe("xit"); // exit, experience
  });

  it("has nothing for a finished or unknown command", () => {
    expect(shell().suggest("cv")).toBe("");
    expect(shell().suggest("zz")).toBe("");
  });

  it("ignores letter case but keeps what was typed", () => {
    expect(shell().suggest("WH")).toBe("oami");
  });

  it("does not suggest a command name after the word was ended with a space", () => {
    expect(shell().suggest("wh ")).toBe("");
  });

  it("completes theme names after `theme `", () => {
    expect(shell().suggest("theme g")).toBe("ruvbox");
    expect(shell().suggest("theme ")).toBe("gruvbox"); // alphabetical: gruvbox, latte, mocha, tokyonight
    expect(shell().suggest("theme gruvbox")).toBe("");
    expect(shell().suggest("theme zz")).toBe("");
  });

  it("prefers the newest history entry that starts with the input, like fish", () => {
    const sh = shell();
    sh.run("theme latte");
    sh.run("theme mocha");
    sh.run("whoami");
    expect(sh.suggest("th")).toBe("eme mocha"); // not "eme" + a command name
    expect(sh.suggest("theme l")).toBe("atte");
    expect(sh.suggest("c")).toBe("lear"); // no history for c: falls back to commands
  });

  it("history wins over the alphabetical command", () => {
    const sh = shell();
    sh.run("contact");
    expect(sh.suggest("c")).toBe("ontact"); // not "lear"
  });
});

describe("chips (clickable command row)", () => {
  it("offers the commands worth a tap, in the order help lists them", () => {
    expect(shell().chips).toEqual(["help", "whoami", "now", "projects", "experience", "neofetch", "cv", "uses", "theme", "exit"]);
  });

  it("every chip is a command that runs", () => {
    const sh = shell();
    for (const name of sh.chips) expect(text(sh.run(name))).not.toContain("command not found");
  });
});
