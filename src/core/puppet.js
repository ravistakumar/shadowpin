// Turns a drawing into card that holds: one piece per part, holes that line up, limbs that can swing, and sticks in the right spot.
import { Grid, STEP } from "./grid.js";
import { outlines, bounds, area, disc, capsule } from "./shapes.js";
export const HOLE = 0.15; // half the width of a hole for a pin: 3 mm in all
export const EAR = 0.72; // round card around every hole
export const NECK = 0.5; // nothing you cut out gets thinner than this
export const RIM = 0.5; // card between a window and the edge
export const BAR = 0.4; // card between two windows
export const HEAD = 0.35; // half the width of the head of a paper fastener
export const PAGE = [18.2, 24.4]; // the biggest piece that fits on a page
export const HANDLE = 14; // how far a stick goes on below the ground, so that hands stay out of sight
const RAD = Math.PI / 180, spin = ([x, y], [px, py], deg) => { const a = -deg * RAD, c = Math.cos(a), s = Math.sin(a); return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]; };
export const swung = spin; // degrees go clockwise
const fmt = (p) => `[${p.map((v) => Math.round(v * 10) / 10).join(", ")}]`;

// A shape in centimetres. Lines and small things get thick enough to cut.
function sized(p, k, least) {
  const q = { ...p, at: p.at.map((v) => v * k), size: p.size.map((v) => Math.max(least, v * k)) };
  if (p.points) q.points = p.points.map((z) => z.map((v) => v * k)); if (p.thick) q.thick = Math.max(least, p.thick * k); return q;
}
const polysOf = (shapes, k, least) => shapes.flatMap((p) => outlines(sized(p, k, least)));

// One piece of card. pins: where holes go. Returns its outline, windows and grid, and says what it had to mend.
function card(what, art, k, pins, say) {
  const polys = polysOf(art.shapes, k, NECK + 0.06), b = bounds(polys.flat());
  pins = pins.filter((p) => { const d = Math.hypot(Math.max(b[0] - p.at[0], 0, p.at[0] - b[2]), Math.max(b[1] - p.at[1], 0, p.at[1] - b[3])); if (d <= 1.5) return true; say.problem(`${what}: the pin "${p.name}" at ${fmt(p.at.map((v) => v / k))} is ${d < 100 ? `${d.toFixed(1)} cm` : "far"} away from it. Put the pin where both parts overlap.`); return false; });
  const grid = new Grid(bounds([...polys.flat(), ...pins.map((p) => p.at)])), units = (c) => [grid.x(c) / k, grid.y(c) / k];
  let f = grid.field(polys), solid = (c) => f[c] < 0; const add = (more) => { const g = grid.field(more); for (let c = 0; c < grid.size; c++) if (g[c] < f[c]) f[c] = g[c]; };
  // A pin a little beside the card gets a bridge. Further away is a mistake in the drawing.
  for (const p of pins) {
    const c = grid.at(...p.at); if (!solid(c)) { let best = -1, d = Infinity; for (let q = 0; q < grid.size; q++) if (solid(q) && f[q] < -0.2) { const e = Math.hypot(grid.x(q) - p.at[0], grid.y(q) - p.at[1]); if (e < d) { d = e; best = q; } } if (best < 0 || d > 1.5) { say.problem(`${what}: the pin "${p.name}" at ${fmt(p.at.map((v) => v / k))} is ${best < 0 ? "far" : `${(d).toFixed(1)} cm`} away from it. Put the pin where both parts overlap.`); continue; } p.extra = [capsule(...p.at, grid.x(best), grid.y(best), EAR * 2)]; add(p.extra); say.mended("moved a pin onto the card"); }
  }
  add(pins.map((p) => disc(...p.at, EAR)));
  // Pieces that almost touch are joined. The others are named.
  for (let n = 0; n < 8; n++) {
    const { all, tag } = grid.islands(solid); if (all.length < 2) break;
    const main = grid.distance((c) => tag[c] === all[0].tag); let worst = null, joined = false;
    for (const other of all.slice(1)) {
      let at = other.cells[0]; for (const c of other.cells) if (main[c] < main[at]) at = c; if (main[at] > 0.8) { worst = other; continue; }
      let to = -1, d = Infinity; const r = Math.ceil(main[at] / STEP) + 1; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const c = at + j * grid.nx + i; if (tag[c] === all[0].tag && Math.hypot(i, j) < d) { d = Math.hypot(i, j); to = c; } }
      const u = [grid.x(at), grid.y(at)], v = [grid.x(to), grid.y(to)], l = Math.hypot(u[0] - v[0], u[1] - v[1]) || 1, e = [(u[0] - v[0]) / l * 0.3, (u[1] - v[1]) / l * 0.3]; add([capsule(u[0] + e[0], u[1] + e[1], v[0] - e[0], v[1] - e[1], 0.62)]); say.mended("joined two loose bits"); joined = true; break;
    }
    if (!joined) { const c = worst.cells[worst.cells.length >> 1]; say.problem(`${what} falls into ${all.length} pieces when you cut it out. The one near ${fmt(units(c))} touches nothing. Make it overlap the rest.`); break; }
  }
  // Necks: where the card can't hold a coin 5 mm wide, it gets thicker along the way.
  const depth = () => { const d = grid.distance((c) => !solid(c)); for (let c = 0; c < grid.size; c++) d[c] = Math.max(d[c] - 0.06, -f[c]); return d; };
  let deep = depth();
  for (let n = 0; n < 4; n++) {
    const wide = (c) => deep[c] >= NECK / 2 - 0.035, { all, tag } = grid.islands(wide), body = grid.islands(solid); if (!all.length) break;
    const from = new Int32Array(grid.size).fill(-2), queue = [], more = []; for (const c of all[0].cells) { from[c] = -1; queue.push(c); }
    const met = new Set([all[0].tag]);
    for (let h = 0; h < queue.length; h++) { const c = queue[h]; if (tag[c] && !met.has(tag[c])) { met.add(tag[c]); const path = []; for (let q = c; q >= 0; q = from[q]) path.push([grid.x(q), grid.y(q)]); const thin = path.filter((p, i) => i % 3 === 0 || i === path.length - 1); for (let i = 1; i < thin.length; i++) more.push(capsule(...thin[i - 1], ...thin[i], 0.6)); } for (const m of [c - 1, c + 1, c - grid.nx, c + grid.nx]) if (m >= 0 && m < grid.size && from[m] === -2 && solid(m)) { from[m] = c; queue.push(m); } }
    // Long thin strands, such as whiskers, get thicker too. Short points, such as claws, may stay sharp.
    const near = grid.distance(wide), strand = body.all[0].cells.filter((c) => near[c] > 0.9).sort((a, b) => deep[b] - deep[a]), done = [];
    for (const c of strand) { const x = grid.x(c), y = grid.y(c); if (done.length < 300 && !done.some((q) => Math.hypot(q[0] - x, q[1] - y) < 0.2)) { done.push([x, y]); more.push(disc(x, y, 0.29, 16)); } }
    if (!more.length) break; add(more); deep = depth(); say.mended("made a thin spot thicker");
  }
  // Windows. Each keeps its distance from the edge, the pins and the other windows, so the card stays in one piece.
  const windows = [], taken = new Float32Array(grid.size).fill(9), hidden = pins.map((p) => p.at);
  art.holes.forEach((h, i) => {
    const s = sized(h, k, 0.5), g = grid.field(outlines(s)), before = g.reduce((a, v) => a + (v < 0 ? 1 : 0), 0) * STEP * STEP;
    if (h.look && Math.min(...s.size) >= 1 && Math.hypot(...h.look) > 0.1) { // the dark of an eye, held by the edge it looks at
      const l = Math.hypot(...h.look), e = [h.look[0] / l, h.look[1] / l], r = 0.29 * Math.min(...s.size), t = 1 / Math.hypot(e[0] / (s.size[0] / 2), e[1] / (s.size[1] / 2)) - r * 0.6, pupil = grid.field([disc(...spin([s.at[0] + e[0] * t, s.at[1] + e[1] * t], s.at, s.turn), r)]);
      for (let c = 0; c < grid.size; c++) g[c] = Math.max(g[c], -pupil[c]);
    }
    for (let c = 0; c < grid.size; c++) { g[c] = Math.max(g[c], RIM - deep[c], BAR - taken[c]); for (const p of hidden) { const x = grid.x(c) - p[0], y = grid.y(c) - p[1]; if (x * x + y * y < 1.5) g[c] = Math.max(g[c], EAR - 0.05 - Math.hypot(x, y)); } }
    const loops = grid.trace(g).filter((l) => area(l) > 0.14), after = loops.reduce((a, l) => a + area(l), 0), at = `${what}, hole ${i + 1}`;
    if (after < before * 0.4) { say.problem(`${at} at ${fmt(h.points ? h.points[0] : h.at)} is too close to the edge, to a pin or to another hole. Windows need 5 mm of card around them. Move it, or make it smaller.`); return; }
    const own = grid.field(loops); for (let c = 0; c < grid.size; c++) if (own[c] < taken[c]) taken[c] = own[c];
    for (const loop of loops) { const b = bounds(loop), w = b[2] - b[0], t = b[3] - b[1], round = area(loop) / (w * t); windows.push({ loop, box: b, area: area(loop), ...(h.color && { color: h.color }), how: Math.max(w, t) < 0.85 && round > 0.7 && w / t < 1.35 && t / w < 1.35 ? "punch" : "knife" }); }
  });
  let edge = grid.trace(f); if (!edge.length) { say.problem(`${what} is flat, so there is nothing to cut out. Draw it with real width and height.`); edge = grid.trace(grid.field([disc((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 1)])); }
  const loop = edge[0], gaps = edge.slice(1).filter((l) => -area(l) > 0.8).map((l) => l.slice().reverse()); // smaller gaps are simply filled
  for (const l of gaps) windows.push({ loop: l, box: bounds(l), area: area(l), how: "knife", gap: true });
  const rims = grid.field([loop]), open = windows.length ? grid.field(windows.map((w) => w.loop)) : null, cells = []; for (let c = 0; c < grid.size; c++) if (rims[c] < 0 && !(open && open[c] < 0)) cells.push(c);
  const real = grid.distance((c) => !(rims[c] < 0 && !(open && open[c] < 0)));
  return { loop, windows, grid, cells, depth: real, dark: (x, y) => { const c = grid.at(x, y); return c >= 0 && real[c] > 0; }, deepAt: (x, y) => { const c = grid.at(x, y); return c < 0 ? 0 : real[c]; }, near: (x, y) => { const c = grid.at(x, y); return c < 0 ? 9 : rims[c]; }, box: bounds(loop) };
}
// Weight, balance point and how hard it is to turn, all for card of the same thickness.
function weigh(c) { let x = 0, y = 0, q = 0; for (const k of c.cells) { x += c.grid.x(k); y += c.grid.y(k); } const n = Math.max(1, c.cells.length); x /= n; y /= n; for (const k of c.cells) q += (c.grid.x(k) - x) ** 2 + (c.grid.y(k) - y) ** 2; return { mass: n * STEP * STEP, com: [x, y], inertia: (q / n) }; }

// How much bigger or smaller to draw it, so that it has the right height and no piece is too big for a page.
function scaleOf(art, height, wide) {
  const all = bounds(art.flat(2)), w = all[2] - all[0], h = all[3] - all[1]; let k = Math.min(height / Math.max(h, 1e-6), wide / Math.max(w, 1e-6)); const asked = k;
  for (const polys of art) { const b = bounds(polys.flat()), s = [b[2] - b[0], b[3] - b[1]].sort((a, c) => a - c); k = Math.min(k, (PAGE[0] - EAR) / Math.max(s[0], 1e-6), (PAGE[1] - EAR) / Math.max(s[1], 1e-6)); }
  return { k, high: h * k, shrunk: k < asked * 0.98 || asked * h < height * 0.98 };
}
const raw = (o) => o.shapes.flatMap((p) => outlines({ ...p }));

export function buildPuppet(p, letters, report) {
  const w = `"${p.name}"`, say = { problem: (s) => report.problems.push(s), mended: (s) => report.mended.push(s) }, size = scaleOf(p.parts.map(raw), p.height, 26), k = size.k;
  if (size.high < Math.min(4, p.height * 0.5)) say.problem(`${w} is much too wide for its height. At ${p.height} cm high it would not fit in the theatre. Make it taller or narrower.`); else if (size.shrunk) say.mended("made a big puppet fit the page");
  const index = (n) => p.parts.findIndex((q) => q.name === n), parts = p.parts.map((q, i) => ({ name: q.name, i, on: q.pin ? index(q.pin.to) : -1, moves: q.moves, swing: q.pin?.swing.slice(), pin: q.pin?.at.map((v) => v * k) }));
  // Two limbs at almost the same spot share one pin: one in front, one behind.
  for (const a of parts) if (a.pin) for (const b of parts.slice(0, a.i)) if (b.pin && b.on === a.on && !a.shared) { const d = Math.hypot(a.pin[0] - b.pin[0], a.pin[1] - b.pin[1]); if (d < EAR + HEAD + 0.05) { if (b.shared || b.sharing) { say.problem(`${w}: "${a.name}", "${b.name}" and another part share one spot. Two parts can share a pin, not three. Move one at least 1.5 cm away.`); break; } a.shared = b; b.sharing = a; a.pin = b.pin.slice(); } }
  for (const q of parts) if (q.pin) q.letter = q.shared ? q.shared.letter : letters();
  const pinsOn = (q) => parts.filter((o) => o.pin && (o === q || o.on === q.i) && !(o.shared && o.on === q.i)).map((o) => ({ at: o.pin, name: o.name }));
  for (const q of parts) Object.assign(q, card(`${w}, "${q.name}"`, p.parts[q.i], k, pinsOn(q), say));
  // From here on x = 0 is the middle of the main part and y = 0 the ground.
  const root = parts.find((q) => q.on < 0) ?? parts[0], low = Math.min(...parts.map((q) => q.box[1])), mid = (root.box[0] + root.box[2]) / 2;
  const shift = (x, y) => [x - mid, y - low], move = (l) => l.map(([x, y]) => shift(x, y));
  for (const q of parts) { q.loop = move(q.loop); q.box = bounds(q.loop); for (const o of q.windows) { o.loop = move(o.loop); o.box = bounds(o.loop); } q.grid.x0 -= mid; q.grid.y0 -= low; if (q.pin) q.pin = shift(...q.pin); Object.assign(q, weigh(q)); }
  const units = (x, y) => [(x + mid) / k, (y + low) / k], few = (q, n = 3) => q.cells.filter((_, i) => i % n === 0).map((c) => [q.grid.x(c), q.grid.y(c)]);

  const kids = (q) => parts.filter((o) => o.on === q.i), below = (q) => [q, ...kids(q).flatMap(below)]; // a limb with everything that hangs on it
  const pins = parts.filter((q) => q.pin && !q.shared);
  for (const q of parts) if (q.pin) {
    // The edge of a limb must not run into the pin of another one. Where it would, it stops a little earlier.
    const mine = new Set(below(q)), others = pins.filter((o) => !mine.has(o) && Math.hypot(o.pin[0] - q.pin[0], o.pin[1] - q.pin[1]) > 0.01);
    const state = (o, deg) => { const c = spin(o.pin, q.pin, -deg), d = q.near(...c); return d > HEAD ? 1 : d < -HEAD ? -1 : 0; }, asked = q.swing.slice();
    for (const o of others) {
      const was = state(o, 0); if (!was) { say.problem(`${w}: the edge of "${q.name}" lies right on the pin of "${o.name}" at ${fmt(units(...o.pin))}, so it would catch. Move that pin 1 cm further away from "${q.name}", or let "${q.name}" cover it completely.`); continue; }
      for (const s of [0, 1]) { const way = s ? 1 : -1, end = Math.abs(q.swing[s]); for (let a = 0; a <= end; a += 2) if (state(o, a * way) !== was) { q.swing[s] = way * Math.max(0, a - 6); break; } }
    }
    if (q.swing.some((v, i) => Math.abs(v - asked[i]) > 1)) say.mended("stopped a limb before it hits another pin");
    if (q.swing[1] - q.swing[0] < 12) { if (asked[1] - asked[0] < 12) q.swing = [Math.min(q.swing[0], 0), Math.max(q.swing[1], 0)]; else if (!report.problems.length) say.problem(`${w}: "${q.name}" can hardly move, because another pin is in its way. Put the pins further apart.`); }
    // A limb that is always inside the rest makes no shadow of its own.
    const spots = few(q, 5), rest = parts.filter((o) => !mine.has(o)); let best = 0;
    for (const deg of [0, q.swing[0], q.swing[1], q.swing[0] / 2, q.swing[1] / 2]) { let out = 0; for (const s of spots) { const [x, y] = spin(s, q.pin, deg); if (!rest.some((o) => o.near(x, y) < 0)) out++; } best = Math.max(best, out / spots.length); }
    q.seen = best; if (best < 0.25) say.problem(`${w}: you would never see "${q.name}", because it lies inside the other parts. A shadow only shows the outline. Let it stick out, or cut it as a hole.`);
    // Loose card hangs straight down from its pin. A limb that is drawn pointing up needs a tight pin.
    const arm = below(q).reduce((a, o) => [a[0] + o.com[0] * o.mass, a[1] + o.com[1] * o.mass, a[2] + o.mass], [0, 0, 0]), cx = arm[0] / arm[2] - q.pin[0], cy = arm[1] / arm[2] - q.pin[1];
    if (q.moves === "loose" && cy > 0.35 * Math.hypot(cx, cy)) { q.moves = "tight"; say.mended("made a pin tight, so a limb stays up"); }
  }
  // Windows that another part covers stay dark.
  for (const q of parts) for (const o of q.windows) if (!o.gap) { const n = []; for (let x = o.box[0] + 0.1; x < o.box[2]; x += 0.15) for (let y = o.box[1] + 0.1; y < o.box[3]; y += 0.15) if (q.near(x, y) < 0 && !q.dark(x, y)) n.push([x, y]); const shut = n.filter(([x, y]) => parts.some((z) => z !== q && z.dark(x, y))).length; if (n.length && shut / n.length > 0.6) { const other = parts.find((z) => z !== q && n.some(([x, y]) => z.dark(x, y))); say.problem(`${w}: "${other.name}" covers a hole of "${q.name}" at ${fmt(units((o.box[0] + o.box[2]) / 2, (o.box[1] + o.box[3]) / 2))}, so no light gets through. Move the hole, or cut it in "${other.name}".`); } }
  // In front or behind: the shadow looks the same, so only what bumps matters. Limbs that share a pin or cross each other take different sides.
  const sweep = (q) => { const g = new Set(), spots = few(q, 4); for (let i = 0; i <= 6; i++) for (const s of spots) { const [x, y] = spin(s, q.pin, q.swing[0] + ((q.swing[1] - q.swing[0]) * i) / 6); g.add(`${Math.round(x / 0.3)} ${Math.round(y / 0.3)}`); } return g; };
  for (const q of parts) if (q.pin) { q.sweep = sweep(q); const cross = (front) => parts.slice(0, q.i).filter((o) => o.pin && o.on === q.on && o.front === front).reduce((n, o) => { let c = 0; for (const s of q.sweep) if (o.sweep.has(s)) c++; return n + c; }, 0); q.front = q.shared ? !q.shared.front : cross(true) <= cross(false); }

  // The main stick goes down through the balance point, taped where no limb swings behind the card.
  const mass = parts.reduce((s, q) => s + q.mass, 0), com = [0, 1].map((i) => parts.reduce((s, q) => s + q.com[i] * q.mass, 0) / mass), behind = parts.filter((q) => q.pin && !q.front && q.on === root.i), blocked = (x, y) => pins.some((o) => Math.hypot(o.pin[0] - x, o.pin[1] - y) < 0.55) || behind.some((q) => q.sweep.has(`${Math.round(x / 0.3)} ${Math.round(y / 0.3)}`));
  let main = null;
  for (const strict of [true, false]) {
    for (let x = root.box[0] + 0.3; x < root.box[2]; x += 0.2) {
      let top = null, lit = 0; const runs = []; for (let y = root.box[3]; y > root.box[1] - 0.2; y -= 0.1) { const ok = root.deepAt(x, y) > 0.32 && !(strict && blocked(x, y)); if (ok && top === null) top = y; if (!ok && top !== null) { runs.push([top, y + 0.1]); top = null; } if (root.near(x, y) < 0 && !root.dark(x, y)) lit++; }
      for (const [a, b] of runs) { const long = a - b; if (long < 1.1) continue; const cost = Math.abs(x - com[0]) + Math.max(0, com[1] + 0.8 - a) * 1.1 + Math.max(0, 3.5 - long) * 0.7 + lit * 0.02 + pins.reduce((n, o) => n + (o.pin[1] < a ? Math.max(0, 0.9 - Math.abs(o.pin[0] - x)) * 9 : 0), 0); /* further down it must not lie on a pin */ if (!main || cost < main.cost - 1e-9) main = { cost, x, top: a, end: b }; }
    }
    if (main) break;
  }
  const sticks = [];
  if (main) { const y = Math.min(main.top - 0.15, Math.max(com[1] + 2.4, main.end + 1.6)), end = Math.max(main.end + 0.15, y - 4.5); sticks.push({ part: root, main: true, at: [main.x, y], tape: [[main.x, y], [main.x, end]], long: Math.ceil(y + HANDLE) }); }
  else say.problem(`${w}: there is no solid spot for the main stick on "${root.name}". It needs a strip of card without holes, at least 7 mm wide and 1 cm high.`);
  for (const q of parts) if (q.pin && (q.moves === "stick" || q.moves === "talk")) {
    let best = null; for (const c of q.cells) if (q.depth[c] > 0.36) { const x = q.grid.x(c), y = q.grid.y(c), far = Math.hypot(x - q.pin[0], y - q.pin[1]), d = far + Math.min(0.6, q.depth[c]) + 3 * Math.min(1.6, Math.abs(x - q.pin[0])); /* beside the pin, or pushing up would not turn it */ if (far > 0.6 && (!best || d > best.d) && !kids(q).some((o) => Math.hypot(o.pin[0] - x, o.pin[1] - y) < 0.7)) best = { d, x, y }; }
    if (best) sticks.push({ part: q, at: [best.x, best.y], long: Math.ceil(best.y + HANDLE) }); else { q.moves = "tight"; say.mended("left out a stick that had no room"); }
  }
  if (sticks.length > 4) say.problem(`${w} has ${sticks.length} sticks, and you have two hands. Keep "stick" and "talk" for at most three parts.`);
  // A thread on the back stops a limb at both ends of its swing. It fits where limb and card lie on top of each other.
  for (const q of parts) if (q.pin && q.swing[1] - q.swing[0] < 280 && q.swing[1] - q.swing[0] > 20) {
    const o = parts[q.on], m = (q.swing[0] + q.swing[1]) / 2, half = ((q.swing[1] - q.swing[0]) / 2) * RAD; let best = null;
    for (let a = 0; a < 360; a += 6) for (let r = 1.2; r <= 4.5; r += 0.3) { const u = [q.pin[0] + r * Math.cos(a * RAD), q.pin[1] + r * Math.sin(a * RAD)], v = spin(u, q.pin, -m); if (o.deepAt(...u) < 0.35 || q.deepAt(...v) < 0.35 || pins.some((z) => Math.hypot(z.pin[0] - u[0], z.pin[1] - u[1]) < 0.8)) continue; if (!best || r > best.r) best = { r, from: u, to: v }; }
    if (best && best.r >= 1.5 && 2 * best.r * Math.sin(half / 2) >= 1) q.stop = { from: best.from, to: best.to, long: 2 * best.r * Math.sin(half / 2) };
  }
  const box = bounds(parts.flatMap((q) => q.loop));
  return { name: p.name, voice: p.voice, x: p.x, up: p.up, k, parts, root, sticks, com, mass, box, height: box[3], width: box[2] - box[0], units };
}
export function buildThing(s, report) {
  const w = `The scenery "${s.name}"`, size = scaleOf([raw(s)], s.height, 34), say = { problem: (t) => report.problems.push(t), mended: (t) => report.mended.push(t) }, c = card(w, s, size.k, [], say), mid = (c.box[0] + c.box[2]) / 2, low = c.box[1], move = (l) => l.map(([x, y]) => [x - mid, y - low]);
  c.grid.x0 -= mid; c.grid.y0 -= low;
  const loop = move(c.loop); return { name: s.name, dark: c.dark, deepAt: c.deepAt, x: s.x, up: s.up, loop, box: bounds(loop), windows: c.windows.map((o) => { const l = move(o.loop); return { ...o, loop: l, box: bounds(l) }; }) };
}
export function build(recipe) {
  const report = { problems: [], mended: [] }; let n = 0; const letters = () => { const i = n++; return i < 26 ? String.fromCharCode(65 + i) : `${String.fromCharCode(65 + (i % 26))}${Math.floor(i / 26) + 1}`; };
  const puppets = recipe.puppets.map((p) => buildPuppet(p, letters, report)), scenery = recipe.scenery.map((s) => buildThing(s, report));
  return { name: recipe.name, line: recipe.line, light: recipe.light, music: recipe.music, puppets, scenery, problems: [...new Set(report.problems)], mended: report.mended };
}
