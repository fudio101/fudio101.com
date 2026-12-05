// Turns the avatar into the ASCII portrait `neofetch` prints.
// Run once after changing the photo: npm run ascii
// Usage: node scripts/ascii-portrait.mjs <image> <out.txt> [columns]
import sharp from "sharp";
import { writeFileSync } from "node:fs";

const [src, dest, colsArg] = process.argv.slice(2);
const cols = Number(colsArg ?? 40);
// Terminal cells are about twice as tall as wide.
const rows = Math.round(cols * 0.5);
// Light → dark. Dark hair and glasses get the dense glyphs.
const RAMP = " .:-=+*#%@";

const { width: W } = await sharp(src).metadata();
// Head and shoulders: a centered square a bit below the top (fractions of the photo).
const crop = { left: Math.round(W * 0.15), top: Math.round(W * 0.15), width: Math.round(W * 0.7), height: Math.round(W * 0.7) };
const { data, info } = await sharp(src)
  .extract(crop)
  .resize(cols, rows, { fit: "fill" })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const px = (x, y) => {
  const i = (y * info.width + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
// The backdrop is a flat gray: anything close to the corner color is blank.
const bg = px(0, 0);
const isBackdrop = ([r, g, b]) => Math.hypot(r - bg[0], g - bg[1], b - bg[2]) < 28;
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const subject = [];
for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!isBackdrop(px(x, y))) subject.push(lum(px(x, y)));
const lo = Math.min(...subject);
const hi = Math.max(...subject);

const lines = [];
for (let y = 0; y < rows; y++) {
  let line = "";
  for (let x = 0; x < cols; x++) {
    const p = px(x, y);
    if (isBackdrop(p)) { line += " "; continue; }
    const t = 1 - (lum(p) - lo) / (hi - lo || 1); // 0 light … 1 dark
    line += RAMP[Math.min(RAMP.length - 1, Math.max(1, Math.round(t * (RAMP.length - 1))))];
  }
  lines.push(line.trimEnd());
}
writeFileSync(dest, lines.join("\n") + "\n");
console.log(lines.join("\n"));
