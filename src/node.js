// Shared by the command line and the MCP server: check a play and save it as a page and a preview picture.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseRecipe } from "./core/recipe.js";
import { sampler } from "./core/picture.js";
import { judge } from "./core/report.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "play";

export function playPage(recipe) {
  const page = fs.readFileSync(path.join(root, "shadowpin.html"), "utf8");
  const data = `<script type="application/json" id="play-recipe">${JSON.stringify(recipe).replace(/</g, "\\u003c")}</script>\n`;
  const at = page.lastIndexOf('<script type="module">');
  return page.slice(0, at) + data + page.slice(at);
}

// The puppets as drawn and three moments of the play, as one PNG file. This is how an AI can look at its own design.
export function snapshot(show, play, width = 1140) {
  const pic = sampler(show, play), height = Math.round((width * pic.height) / pic.width), W = width * 2, H = height * 2, k = W / pic.width, px = Buffer.alloc(W * H * 3), hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  for (const { polys, color } of pic.shapes) { // even and odd crossings, so that windows stay open
    const c = hex(color), rows = new Map(); let top = Infinity, low = -Infinity; for (const l of polys) for (const p of l) { top = Math.min(top, p[1] * k); low = Math.max(low, p[1] * k); }
    for (const l of polys) for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length], y0 = p[1] * k, y1 = q[1] * k, a = Math.max(0, Math.ceil(Math.min(y0, y1) - 0.5)), b = Math.min(H - 1, Math.ceil(Math.max(y0, y1) - 0.5) - 1); for (let j = a; j <= b; j++) { if (!rows.has(j)) rows.set(j, []); rows.get(j).push(p[0] * k + ((j + 0.5 - y0) / (y1 - y0)) * (q[0] - p[0]) * k); } }
    for (const [j, hits] of rows) { hits.sort((u, v) => u - v); for (let i = 0; i + 1 < hits.length; i += 2) for (let q = Math.max(0, Math.round(hits[i])); q < Math.min(W, Math.round(hits[i + 1])); q++) px.set(c, (j * W + q) * 3); }
  }
  const rows = Buffer.alloc((width * 3 + 1) * height); // four dots become one, for smooth edges
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) for (let c = 0; c < 3; c++) { const at = (j * 2 * W + i * 2) * 3 + c; rows[j * (width * 3 + 1) + 1 + i * 3 + c] = (px[at] + px[at + 3] + px[at + W * 3] + px[at + W * 3 + 3]) >> 2; }
  const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(b.length + 8); out.writeUInt32BE(body.length); b.copy(out, 4); let crc = 0xffffffff; for (const v of b) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; } out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, b.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(width); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

// Writes <name>.html, and <name>.png if a picture is wanted, once the puppets work. Existing files are
// never replaced: the next play with the same name gets a number.
export function savePlay(input, folder, { withPicture = false } = {}) {
  const recipe = parseRecipe(input), { show, play, ...report } = judge(recipe), look = () => snapshot(show, play);
  if (!report.works) return { ...report, look };
  fs.mkdirSync(folder, { recursive: true });
  let base = path.join(folder, fileName(recipe.name));
  for (let i = 2, first = base; fs.existsSync(`${base}.html`) || fs.existsSync(`${base}.png`); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, playPage(recipe), { flag: "wx" });
  if (withPicture) fs.writeFileSync(`${base}.png`, look(), { flag: "wx" });
  return { ...report, look, html: `${base}.html`, ...(withPicture && { picture: `${base}.png` }) };
}
