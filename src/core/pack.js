// Lays all pieces out on as few pages as possible, in real size and without overlaps. The pages fit both A4 and Letter.
import { bounds, inside } from "./shapes.js";
export const AREA = [19, 24.6]; // the part of a page for pieces, in cm
export const GAP = 0.3; // at least this much paper between two pieces
const G = 0.25, NX = Math.floor(AREA[0] / G), NY = Math.floor(AREA[1] / G);
export const quarterTurn = ([x, y], n) => [[x, y], [-y, x], [-x, -y], [y, -x]][n];
export function pieces(show) {
  return [...show.puppets.flatMap((p, n) => p.parts.map((q) => ({ name: p.parts.length > 1 ? q.name : p.name, owner: p, tint: n, part: q, loop: q.loop, windows: q.windows }))), ...show.scenery.map((s) => ({ name: s.name, thing: s, tint: 4, loop: s.loop, windows: s.windows }))];
}
// The small squares a piece needs, with half the gap around it. Squares are filled from inside the outline, then the edge is walked.
function mask(loop, quarter) {
  const t = loop.map((p) => quarterTurn(p, quarter)), b = bounds(t), pad = GAP / 2 + 0.02, x0 = b[0] - pad, y0 = b[1] - pad, w = Math.ceil((b[2] + pad - x0) / G), h = Math.ceil((b[3] + pad - y0) / G), on = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inside(t, x0 + (i + 0.5) * G, y0 + (j + 0.5) * G)) on[j * w + i] = 1;
  for (let i = 0; i < t.length; i++) { const a = t[i], c = t[(i + 1) % t.length], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.08) || 1; for (let k = 0; k < n; k++) { const x = a[0] + ((c[0] - a[0]) * k) / n, y = a[1] + ((c[1] - a[1]) * k) / n; for (let v = Math.floor((y - pad - y0) / G); v <= Math.floor((y + pad - y0) / G); v++) for (let u = Math.floor((x - pad - x0) / G); u <= Math.floor((x + pad - x0) / G); u++) if (u >= 0 && v >= 0 && u < w && v < h) on[v * w + u] = 1; } }
  const cells = []; for (let k = 0; k < on.length; k++) if (on[k]) cells.push([k % w, Math.floor(k / w)]);
  return { quarter, x0, y0, w, h, cells };
}
export function pack(show) {
  const list = pieces(show).map((p) => ({ ...p, turns: [0, 1, 2, 3].map((q) => mask(p.loop, q)).filter((m) => m.w <= NX && m.h <= NY) })), tall = (p) => Math.max(...p.turns.map((m) => m.h)); let best = null;
  for (const by of [tall, (p) => p.turns[0].cells.length, (p) => p.turns[0].w * p.turns[0].h]) { const pages = fill([...list].sort((a, b) => by(b) - by(a))), cost = pages.length * 1e4 + Math.max(...pages.at(-1).map((i) => i.y)); if (!best || cost < best.cost) best = { pages, cost }; }
  return best.pages;
}
function fill(list) {
  const pages = [];
  const spot = (page, p) => { let best = null; for (const m of p.turns) for (let j = 0; j <= NY - m.h && (!best || j + m.h <= best.end); j++) for (let i = 0; i <= NX - m.w; i++) { if (m.cells.some(([a, b]) => page.used[(j + b) * NX + i + a])) continue; const end = j + m.h, cost = end * 100 + i + (m.quarter ? 30 : 0); if (!best || cost < best.cost) best = { m, i, j, end, cost }; break; } return best; };
  for (const p of list) { let page = null, at = null; for (const g of pages) if ((at = spot(g, p))) { page = g; break; } if (!page) { page = { used: new Uint8Array(NX * NY), items: [] }; pages.push(page); at = spot(page, p); } for (const [a, b] of at.m.cells) page.used[(at.j + b) * NX + at.i + a] = 1; page.items.push({ piece: p, quarter: at.m.quarter, x: at.i * G - at.m.x0, y: at.j * G - at.m.y0 }); }
  return pages.map((p) => p.items);
}
