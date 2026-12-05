import type resumeData from "../data/resume.json";
import { formatDateRange, formatDuration } from "./format";

export type Resume = typeof resumeData;

export type Tone = "accent" | "accent-2" | "muted" | "error" | "ok";

/** A run of text inside a line that has its own tone. */
export interface Part {
  text: string;
  tone?: Tone;
}

/**
 * One output line. `href` turns the whole line into a link. `text` is always
 * the full plain text; `parts`, when present, split it into toned segments.
 */
export interface Line {
  text: string;
  tone?: Tone;
  href?: string;
  parts?: Part[];
}

/** Something the page must do besides printing. */
export type Effect =
  | { type: "clear" }
  | { type: "exit" }
  | { type: "theme"; name: string }
  /** Same-tab navigation to a page on this site. */
  | { type: "navigate"; url: string };

export interface ShellResult {
  lines: Line[];
  effect?: Effect;
}

export interface ShellOptions {
  themes: string[];
  /** ASCII portrait for `neofetch`, one string with newlines. */
  portrait?: string;
  now?: Date;
}

interface Command {
  summary: string;
  /** Shown as a tappable chip under the prompt. */
  chip?: boolean;
  run(args: string[]): ShellResult;
}

const out = (...lines: (string | Line)[]): ShellResult => ({
  lines: lines.map((l) => (typeof l === "string" ? { text: l } : l)),
});

export function createShell(resume: Resume, options: ShellOptions) {
  const { basics } = resume;

  const themes = options.themes;
  const pad = (s: string, n: number) => s.padEnd(n);
  const link = (text: string, href: string): Line => ({ text, href });
  const navigate = (url: string, note: string): ShellResult => ({
    lines: [{ text: note, tone: "muted" }],
    effect: { type: "navigate", url },
  });

  const commands: Record<string, Command> = {
    help: {
      summary: "this list",
      chip: true,
      run: () =>
        out(
          ...Object.entries(commands).map(([name, c]) => `  ${pad(name, 12)}${c.summary}`),
          "",
          { text: "Tab completes, ↑/↓ walks history, Esc or `exit` closes the shell.", tone: "muted" },
        ),
    },
    whoami: {
      summary: "who I am",
      chip: true,
      run: () =>
        out(
          { text: `${basics.name} (${basics.nativeName})`, tone: "accent" },
          basics.label,
          `${basics.location.city}, Vietnam`,
          "",
          basics.summary,
        ),
    },
    now: {
      summary: "what I'm focused on these days",
      chip: true,
      run: () =>
        out(
          ...resume.now.items.map((i) => `• ${i}`),
          { text: `updated ${resume.now.updated}`, tone: "muted" },
        ),
    },
    projects: {
      summary: "things I've built",
      chip: true,
      run: () => {
        const w = Math.max(...resume.projects.map((p) => p.name.length)) + 2;
        return out(
          ...resume.projects.flatMap((p): Line[] => [
            { text: `${pad(p.name, w)}${p.keywords.join(" · ")}`, tone: "accent" },
            { text: `${" ".repeat(w)}${p.description}` },
            { text: `${" ".repeat(w)}${p.url}`, href: p.url, tone: "muted" },
          ]),
          "",
          { text: "upstream:", tone: "accent" },
          ...resume.openSource.map((o) => link(`  ${o.name}: ${o.summary}`, o.url)),
        );
      },
    },
    experience: {
      summary: "where I've worked",
      chip: true,
      run: () =>
        out(
          ...resume.work.flatMap((j): Line[] => [
            {
              text: `${pad(formatDateRange(j.startDate, j.endDate), 22)}${j.position} @ ${j.name}`,
              tone: "accent",
            },
            { text: `${" ".repeat(22)}${formatDuration(j.startDate, j.endDate, options.now)} · ${j.summary}` },
          ]),
          "",
          link("full CV: /cv", "/cv"),
        ),
    },
    skills: {
      summary: "tools of the trade",
      run: () => out(...resume.skills.map((s) => `${pad(s.name, 12)}${s.keywords.join(", ")}`)),
    },
    contact: {
      summary: "where to find me",
      run: () =>
        out(
          ...basics.profiles.map((p) => link(`${pad(p.network, 10)}${p.url}`, p.url)),
          { text: basics.contactNote, tone: "muted" },
        ),
    },
    neofetch: {
      summary: "system info, sort of",
      chip: true,
      run: () => out(...neofetch()),
    },
    cv: { summary: "open the printable CV", chip: true, run: () => navigate("/cv", "opening /cv …") },
    uses: { summary: "my homelab and tools", chip: true, run: () => navigate("/uses", "opening /uses …") },
    theme: {
      summary: `switch colors: ${themes.join(", ")}`,
      chip: true,
      run: ([name]) => {
        if (!name) return out(`themes: ${themes.join(", ")}`, { text: "usage: theme <name>", tone: "muted" });
        if (!themes.includes(name)) {
          return out({ text: `no such theme: ${name}`, tone: "error" }, `themes: ${themes.join(", ")}`);
        }
        return { lines: [{ text: `theme → ${name}`, tone: "ok" }], effect: { type: "theme", name } };
      },
    },
    clear: { summary: "clear the screen", run: () => ({ lines: [], effect: { type: "clear" } }) },
    exit: { summary: "back to the page", chip: true, run: () => ({ lines: [], effect: { type: "exit" } }) },
  };

  function neofetch(): Line[] {
    const start = resume.work.at(-1)!.startDate;
    // Same host-style prompt as the site; "name@domain.tld" would read as an email address.
    const host = `${basics.name.split(" ")[0].toLowerCase()}@${basics.handle}`;
    const field = (label: string, value: string): Part[] => [{ text: `${label}: `, tone: "accent-2" }, { text: value }];
    const info: Part[][] = [
      [{ text: host, tone: "accent" }],
      [{ text: "-".repeat(host.length), tone: "muted" }],
      field("OS", "Go · TypeScript"),
      field("Host", resume.work[0].name),
      field("Uptime", `${formatDuration(start, undefined, options.now)} shipping software`),
      field("Shell", "Claude Code"),
      field("Packages", `${resume.projects.length} projects, ${resume.openSource.length} upstreams`),
      field("Location", basics.location.city),
      field("Themes", themes.join(", ")),
    ];
    const art = (options.portrait ?? "").split("\n").filter((l, i, a) => l.trim() || i < a.length - 1);
    const width = art.length ? Math.max(...art.map((l) => l.length)) + 3 : 0;
    const rows = Math.max(art.length, info.length);
    const top = Math.max(0, Math.floor((art.length - info.length) / 2));
    return Array.from({ length: rows }, (_, i) => {
      const parts = art.length ? [{ text: (art[i] ?? "").padEnd(width) }, ...(info[i - top] ?? [])] : info[i];
      return { text: parts.map((p) => p.text).join(""), parts };
    });
  }

  const history: string[] = [];
  let cursor = 0; // history.length means "the line being typed"
  let draft = "";

  function remember(line: string) {
    if (line && history.at(-1) !== line) history.push(line);
    cursor = history.length;
    draft = "";
  }

  /** ↑: the previous command, keeping `current` as the draft to come back to. */
  function previous(current: string): string {
    if (cursor === history.length) draft = current;
    cursor = Math.max(0, cursor - 1);
    return history[cursor] ?? draft;
  }

  /** ↓: the next command, or the draft once past the newest. Not browsing: `current` stays as typed. */
  function next(current: string): string {
    if (cursor === history.length) return current;
    cursor = Math.min(history.length, cursor + 1);
    return cursor === history.length ? draft : history[cursor];
  }

  function run(input: string): ShellResult {
    remember(input.trim());
    const [name, ...args] = input.trim().split(/\s+/).filter(Boolean);
    if (!name) return { lines: [] };
    // hasOwn: `constructor` and `__proto__` must not resolve to Object.prototype.
    const key = name.toLowerCase();
    const command = Object.hasOwn(commands, key) ? commands[key] : undefined;
    if (!command) {
      return out(
        { text: `command not found: ${name}`, tone: "error" },
        { text: "type `help` to see what I understand", tone: "muted" },
      );
    }
    return command.run(args);
  }

  /**
   * Bash-style Tab: a unique match is finished with a trailing space; several
   * matches extend to their longest shared prefix and come back as options.
   */
  function complete(input: string): { value: string; options: string[] } {
    const themeArg = /^(\s*theme\s+)(\S*)$/i.exec(input);
    const [head, word, pool] = themeArg
      ? [themeArg[1], themeArg[2], themes]
      : /^\s*\S*$/.test(input)
        ? ["", input.trim().toLowerCase(), Object.keys(commands)]
        : [input, null, []];
    if (word === null) return { value: input, options: [] };
    const matches = pool.filter((c) => c.startsWith(word)).sort();
    if (matches.length === 0) return { value: input, options: [] };
    if (matches.length === 1) return { value: `${head}${matches[0]} `, options: [] };
    let prefix = matches[0];
    while (!matches.every((m) => m.startsWith(prefix))) prefix = prefix.slice(0, -1);
    return { value: head + prefix, options: matches };
  }

  /**
   * Fish-style ghost text: the rest of the best match for `input`, or "" when
   * nothing fits. The newest history entry that starts with the input wins,
   * then command names (or theme names after `theme `) alphabetically.
   */
  function suggest(input: string): string {
    const typed = input.trimStart().toLowerCase();
    if (!typed.trim()) return "";
    const past = history.findLast((h) => h.length > typed.length && h.toLowerCase().startsWith(typed));
    if (past) return past.slice(typed.length);
    const themeWord = /^theme\s+(\S*)$/.exec(typed)?.[1];
    const [word, pool] = themeWord !== undefined ? [themeWord, themes] : [typed, Object.keys(commands)];
    if (/\s/.test(word)) return "";
    const match = [...pool].sort().find((c) => c.startsWith(word) && c !== word);
    return match ? match.slice(word.length) : "";
  }

  const chips = Object.entries(commands).filter(([, c]) => c.chip).map(([name]) => name);

  return { run, complete, previous, next, suggest, chips };
}
