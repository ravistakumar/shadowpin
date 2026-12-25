// Card on a fine grid of small squares: how far every spot is from the edge, what hangs together, and where the edge runs.
import { area } from "./shapes.js";
export const STEP = 0.1; // in cm
export const REACH = 0.8;
export class Grid {
  constructor([x0, y0, x1, y1], pad = 1.2) { this.x0 = x0 - pad; this.y0 = y0 - pad; this.nx = Math.ceil((x1 - x0 + pad * 2) / STEP) + 1; this.ny = Math.ceil((y1 - y0 + pad * 2) / STEP) + 1; this.size = this.nx * this.ny; if (!(this.size > 0 && this.size < 400000)) throw new Error("grid too big"); }
  x(k) { return this.x0 + (k % this.nx) * STEP; }
  y(k) { return this.y0 + Math.floor(k / this.nx) * STEP; }
  at(x, y) { const i = Math.round((x - this.x0) / STEP), j = Math.round((y - this.y0) / STEP); return i < 0 || j < 0 || i >= this.nx || j >= this.ny ? -1 : j * this.nx + i; }
  // Signed distance to the edge of some outlines together: negative inside. Exact near the edge, cut off at REACH.
  field(polys, reach = REACH) {
    const out = new Float32Array(this.size).fill(reach), { nx, ny, x0, y0 } = this;
    for (const p of polys) {
      let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
      const i0 = Math.max(0, Math.floor((a - reach - x0) / STEP)), i1 = Math.min(nx - 1, Math.ceil((c + reach - x0) / STEP)), j0 = Math.max(0, Math.floor((b - reach - y0) / STEP)), j1 = Math.min(ny - 1, Math.ceil((d + reach - y0) / STEP)), w = i1 - i0 + 1; if (w < 1 || j1 < j0) continue;
      const near = new Float32Array(w * (j1 - j0 + 1)).fill(reach * reach), hits = Array.from({ length: j1 - j0 + 1 }, () => []);
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [ax, ay] = p[j], [bx, by] = p[i], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey || 1;
        const u0 = Math.max(i0, Math.floor((Math.min(ax, bx) - reach - x0) / STEP)), u1 = Math.min(i1, Math.ceil((Math.max(ax, bx) + reach - x0) / STEP)), v0 = Math.max(j0, Math.floor((Math.min(ay, by) - reach - y0) / STEP)), v1 = Math.min(j1, Math.ceil((Math.max(ay, by) + reach - y0) / STEP));
        for (let v = v0; v <= v1; v++) {
          const y = y0 + v * STEP; if (ay > y !== by > y) hits[v - j0].push(((bx - ax) * (y - ay)) / (by - ay) + ax);
          let s = 0, e = 1; if (ey) { s = (y - reach - ay) / ey; e = (y + reach - ay) / ey; if (s > e) [s, e] = [e, s]; s = Math.max(0, Math.min(1, s)); e = Math.max(0, Math.min(1, e)); } // the piece of this side that is near this row
          const xa = ax + ex * s, xb = ax + ex * e, from = Math.max(u0, Math.floor((Math.min(xa, xb) - reach - x0) / STEP)), to = Math.min(u1, Math.ceil((Math.max(xa, xb) + reach - x0) / STEP));
          for (let u = from; u <= to; u++) { const x = x0 + u * STEP, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l)), q = (x - ax - t * ex) ** 2 + (y - ay - t * ey) ** 2, k = (v - j0) * w + u - i0; if (q < near[k]) near[k] = q; }
        }
      }
      for (let v = j0; v <= j1; v++) {
        const h = hits[v - j0].sort((m, n) => m - n); let n = 0;
        for (let u = i0; u <= i1; u++) { while (n < h.length && h[n] < x0 + u * STEP) n++; const e = Math.sqrt(near[(v - j0) * w + u - i0]), s = n % 2 ? -e : e, k = v * nx + u; if (s < out[k]) out[k] = s; }
      }
    }
    return out;
  }
  // How far every spot is from the nearest marked spot, in cm (Felzenszwalb and Huttenlocher).
  distance(is) {
    const { nx, ny } = this, BIG = 1e12, d = new Float64Array(this.size), n = Math.max(nx, ny), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let k = 0; k < this.size; k++) d[k] = is(k) ? 0 : BIG;
    const line = (start, jump, len) => {
      for (let q = 0; q < len; q++) f[q] = d[start + q * jump];
      let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
      for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; }
      k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[start + q * jump] = (q - v[k]) ** 2 + f[v[k]]; }
    };
    for (let i = 0; i < nx; i++) line(i, nx, ny);
    for (let j = 0; j < ny; j++) line(j * nx, 1, nx);
    for (let k = 0; k < this.size; k++) d[k] = Math.sqrt(d[k]) * STEP;
    return d;
  }
  // The separate islands of marked spots, biggest first.
  islands(is) {
    const { nx } = this, tag = new Int32Array(this.size), all = [], todo = []; let n = 0;
    for (let s = 0; s < this.size; s++) if (!tag[s] && is(s)) {
      const cells = []; tag[s] = ++n; todo.push(s);
      while (todo.length) { const k = todo.pop(), i = k % nx; cells.push(k); for (const m of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (m >= 0 && m < this.size && !tag[m] && is(m)) { tag[m] = n; todo.push(m); } }
      all.push({ tag: n, cells });
    }
    all.sort((a, b) => b.cells.length - a.cells.length); return { all, tag };
  }
  // The lines around everything below zero, as closed loops: outer edges have an area above zero, edges of holes below.
  trace(field) {
    const { nx, ny, x0, y0 } = this, f = Float64Array.from(field); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) f[k] = Math.max(f[k], 1e-3); if (Math.abs(f[k]) < 1e-9) f[k] = 1e-9; }
    const next = new Map(), pts = new Map(), pt = (a, b) => { const k = a < b ? a * this.size + b : b * this.size + a; if (!pts.has(k)) { const t = f[a] / (f[a] - f[b]), ax = a % nx, ay = (a - ax) / nx, bx = b % nx, by = (b - bx) / nx; pts.set(k, [x0 + (ax + (bx - ax) * t) * STEP, y0 + (ay + (by - ay) * t) * STEP]); } return k; };
    const TABLE = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, c = [a, a + 1, a + 1 + nx, a + nx], m = (f[a] < 0 ? 1 : 0) + (f[a + 1] < 0 ? 2 : 0) + (f[a + 1 + nx] < 0 ? 4 : 0) + (f[a + nx] < 0 ? 8 : 0); for (const [p, q] of TABLE[m] ?? []) next.set(pt(c[q], c[(q + 1) % 4]), pt(c[p], c[(p + 1) % 4])); }
    const loops = []; while (next.size) { const loop = []; let k = next.keys().next().value; while (next.has(k)) { loop.push(pts.get(k)); const n = next.get(k); next.delete(k); k = n; } if (loop.length > 4) loops.push(loop); }
    const big = loops.reduce((a, b) => (Math.abs(area(b)) > Math.abs(a) ? area(b) : a), 0); // the biggest loop is an outer edge
    return loops.map((l) => tidy(big < 0 ? l.reverse() : l)).filter((l) => l.length > 2).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  }
}
// Leaves out points that lie on a straight line between their neighbours.
function tidy(loop) { const keep = []; for (let i = 0; i < loop.length; i++) { const a = keep.at(-1) ?? loop.at(-1), b = loop[i], c = loop[(i + 1) % loop.length], ex = c[0] - a[0], ey = c[1] - a[1], l = Math.hypot(ex, ey); if (l > 0.7 || Math.abs((b[0] - a[0]) * ey - (b[1] - a[1]) * ex) / (l || 1) > 0.002) keep.push(b); } return keep; }
