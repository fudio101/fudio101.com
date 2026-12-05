import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import resume from "../../src/data/resume.json";

export { resume };

const DIST = resolve(import.meta.dirname, "../../dist");

if (!existsSync(DIST)) {
  throw new Error(`dist/ not found at ${DIST}. Run "npm run build" first, or use "npm run verify".`);
}

/** Every file under dist/, as absolute paths. */
export function distFiles(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? distFiles(join(dir, e.name)) : [join(dir, e.name)],
  );
}

/** Read a built file. A missing page is a test failure, not a crash with a bare ENOENT. */
export function readDist(path: string): string {
  const file = join(DIST, path);
  if (!existsSync(file)) throw new Error(`dist/${path} was not built`);
  return readFileSync(file, "utf8");
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Visible text of a page: tags dropped, entities decoded, whitespace collapsed. */
export function textOf(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, dec, hex, name) =>
      dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : (ENTITIES[name] ?? m),
    )
    .replace(/\s+/g, " ");
}
