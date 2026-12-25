// Every puppet is made of simple shapes. Here each one becomes a list of points, with y going up.
export const SHAPES = ["oval", "box", "triangle", "star", "heart", "drop", "moon", "half", "polygon", "blob", "line"];
const TAU = Math.PI * 2, around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
export const disc = (x, y, r, n = 28) => around(n, (t) => [x + r * Math.cos(t), y + r * Math.sin(t)]);
export function capsule(x0, y0, x1, y1, thick) {
  const a = Math.atan2(y1 - y0, x1 - x0), r = thick / 2, out = [];
  for (let i = 0; i <= 10; i++) { const t = a - Math.PI / 2 + (i / 10) * Math.PI; out.push([x1 + r * Math.cos(t), y1 + r * Math.sin(t)]); }
  for (let i = 0; i <= 10; i++) { const t = a + Math.PI / 2 + (i / 10) * Math.PI; out.push([x0 + r * Math.cos(t), y0 + r * Math.sin(t)]); }
  return out;
}
// Shapes that fit in a box from -1 to 1. They are stretched to the size that is asked for.
const UNIT = {
  oval: () => around(48, (t) => [Math.cos(t), Math.sin(t)]),
  triangle: () => [[0, 1], [-1, -1], [1, -1]],
  star: () => around(10, (t, i) => { const r = i % 2 ? 0.5 : 1; return [(r * Math.sin(t)) / 0.951, (r * Math.cos(t) - 0.0955) / 0.9045]; }),
  heart: () => around(48, (t) => [Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14.5]),
  drop: () => around(40, (t) => [Math.sin(t) * Math.sin(t / 2) * 1.299, Math.cos(t)]),
  moon: () => [...Array.from({ length: 25 }, (_, i) => { const t = Math.PI / 2 + (i / 24) * Math.PI; return [Math.cos(t) * 2 + 1, Math.sin(t)]; }), ...Array.from({ length: 23 }, (_, i) => { const t = -Math.PI / 2 - ((i + 1) / 24) * Math.PI; return [Math.cos(t) * 1.1 + 1, Math.sin(t)]; })],
  half: () => Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return [Math.cos(t), Math.sin(t) * 2 - 1]; }),
};
function box(w, h) {
  const r = Math.min(w, h) * 0.12;
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: 5 }, (_, i) => { const t = (q + i / 4) * (Math.PI / 2); return [sx * (w / 2 - r) + r * Math.cos(t), sy * (h / 2 - r) + r * Math.sin(t)]; }));
}
// A smooth line through all points.
function smooth(p, closed) {
  const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 8; k++) { const t = k / 8; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  }
  if (!closed) out.push(p.at(-1));
  return out;
}
// One shape can give several outlines: a line is a chain of short round pieces.
export function outlines(p) {
  const a = (-p.turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), place = (l) => l.map(([x, y]) => [p.at[0] + x * c - y * s, p.at[1] + x * s + y * c]);
  if (p.shape === "polygon") return [place(p.points)];
  if (p.shape === "blob") return [place(smooth(p.points, true))];
  if (p.shape === "line") { const all = p.points.length > 2 ? smooth(p.points, false) : p.points, l = [all[0]]; for (const [i, q] of all.entries()) if (i && (i === all.length - 1 || Math.hypot(q[0] - l.at(-1)[0], q[1] - l.at(-1)[1]) > p.thick * 0.06)) l.push(q); /* steps nobody could see are left out */ return l.slice(1).map((q, i) => place(capsule(...l[i], ...q, p.thick))); }
  const [w, h] = p.size;
  return [place(p.shape === "box" ? box(w, h) : UNIT[p.shape]().map(([x, y]) => [(x * w) / 2, (y * h) / 2]))];
}
export const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] * p[i][1] - p[i][0] * p[j][1]) / 2; return a; };
export function bounds(points) { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of points) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } return b; }
export function inside(poly, x, y) { let is = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is; } return is; }
