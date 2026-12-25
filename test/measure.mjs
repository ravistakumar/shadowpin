// Measures the finished pieces from their outlines alone, with its own code, so that it can disagree with the program.
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { judge } from "../src/core/report.js";
import { EXAMPLE } from "../src/core/prompt.js";
export const names = ["monster", "pizza", "rex", "cat", "sweater", "yoga"];
const read = (n) => fs.readFileSync(new URL(`../examples/${n}.json`, import.meta.url), "utf8");
export const recipes = new Map([...names.map((n) => [n, parseRecipe(read(n))]), ["guide example", parseRecipe(EXAMPLE)]]);
export const shows = new Map([...recipes].map(([n, r]) => [n, judge(r)]));
export const loopsOf = (q) => [q.loop, ...q.windows.map((w) => w.loop)];
const crosses = (loops, x, y) => { let n = 0; for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [c, d] = l[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) n++; } return n; };
export const inCard = (q, x, y) => crosses(loopsOf(q), x, y) % 2 === 1; // even and odd crossings: windows are holes
export const toEdge = (loops, x, y) => { let best = Infinity; for (const l of loops) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y)); } return best; };
export const spin = ([x, y], [px, py], clockwise) => { const a = (-clockwise * Math.PI) / 180, dx = x - px, dy = y - py; return [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)]; };
// The card as small squares, then the separate islands in it. With "shave" that much is taken off every edge first.
export function islands(q, shave = 0, G = 0.1) {
  const loops = loopsOf(q), xs = q.loop.map((p) => p[0]), ys = q.loop.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.ceil((Math.max(...xs) - x0) / G), h = Math.ceil((Math.max(...ys) - y0) / G), on = new Uint8Array(w * h), out = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + 0.5) * G, y = y0 + (j + 0.5) * G; if (crosses(loops, x, y) % 2 && (!shave || toEdge(loops, x, y) >= shave)) on[j * w + i] = 1; }
  for (let c = 0; c < on.length; c++) if (on[c] === 1) { const pile = [c]; let n = 0; on[c] = 2; while (pile.length) { const k = pile.pop(), i = k % w; n++; for (const [ok, m] of [[i > 0, k - 1], [i < w - 1, k + 1], [k >= w, k - w], [k < w * (h - 1), k + w]]) if (ok && on[m] === 1) { on[m] = 2; pile.push(m); } } out.push(n * G * G); }
  return out.sort((a, b) => b - a);
}
