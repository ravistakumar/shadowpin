// Draws the theatre: a warm lamp behind a sheet, soft shadows, curtains and a small audience.
import { STAGE } from "../core/play.js";
import { onSheet, thing, glow, mix } from "../core/picture.js";
export const SLAB = 'Rockwell, "Rockwell Nova", "Roboto Slab", "Bookman Old Style", Georgia, serif';
const [CW, CH] = STAGE, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sheetOf = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const DARK = "#1a0808", ROOM = "#061417";
const HEADS = [{ x: 0.05, r: 1, kind: "bun" }, { x: 0.185, r: 0.82, kind: "ears" }, { x: 0.32, r: 1.02, kind: "curls" }, { x: 0.455, r: 0.72, kind: "tails" }, { x: 0.585, r: 0.95, kind: "bear" }, { x: 0.725, r: 0.8, kind: "spikes" }, { x: 0.86, r: 1.02, kind: "hat" }, { x: 0.975, r: 0.85, kind: "bow" }];
// A flame-like flicker that is the same every time and never flashes.
const flicker = (t) => 0.5 + 0.22 * Math.sin(t * 7.1) + 0.16 * Math.sin(t * 11.7 + 1) + 0.12 * Math.sin(t * 3.3 + 2);
export class Theatre {
  constructor(calm) { this.calm = calm; this.mood = { laugh: 0, gasp: 0, aww: 0, clap: 0 }; this.time = 0; this.open = 0; this.key = ""; }
  load(show) { this.show = show; this.light = glow(show.light); this.key = ""; }
  react(kind) { this.mood[kind] = 1; }
  // Where the sheet goes: box is the free area [left, top, right, bottom], with room for the lines below it.
  fit(W, H, dpr, [l, t, r, b], { heads = 0.2, foot = b } = {}) {
    const key = [W, H, dpr, l, t, r, b, foot].join(); if (key === this.key) return; this.key = key; this.W = W; this.H = H; this.dpr = dpr;
    const talk = Math.max(58, Math.min(100, (b - t) * 0.15)), side = (r - l) * 0.055, w = Math.min(r - l - side * 2, (b - t - talk) * (CW / CH)), h = (w * CH) / CW, x = (l + r - w) / 2, y = t + Math.max(0, (b - t - talk - h) * 0.5);
    this.sheet = { x, y, w, h, k: w / CW }; this.talk = { y: y + h, h: talk }; const size = Math.min((r - l) * 0.05, w * 0.06) * (heads / 0.2); this.house = { l, r, size, foot: Math.max(foot, y + h + talk * 0.8 + size * 2.15) }; this.paint();
  }
  spot(px, py) { const s = this.sheet; return [(px - s.x) / s.k - CW / 2, CH - (py - s.y) / s.k]; }
  paint() { // everything that stays the same between two frames
    const { dpr, sheet: s, light } = this, w = Math.round(s.w * dpr), h = Math.round(s.h * dpr);
    const g = this.lit = sheetOf(w, h), x = g.getContext("2d"), ray = x.createRadialGradient(w * 0.5, h * 0.56, 0, w * 0.5, h * 0.56, w * 0.66); ray.addColorStop(0, mix(light, "#fff6dc", 0.8)); ray.addColorStop(0.35, mix(light, "#fff0c4", 0.42)); ray.addColorStop(0.72, light); ray.addColorStop(1, mix(light, "#6b1d05", 0.5)); x.fillStyle = ray; x.fillRect(0, 0, w, h);
    let n = 11; const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647; // the weave of the cloth
    x.lineWidth = Math.max(1, dpr * 0.6); for (let i = 0; i < w; i += 3 * dpr) { x.strokeStyle = `rgba(120,50,0,${0.012 + rnd() * 0.03})`; x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i < h; i += 3 * dpr) { x.strokeStyle = `rgba(120,50,0,${0.012 + rnd() * 0.03})`; x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
    this.ink = sheetOf(w, h); this.soft = sheetOf(w, h);
    // Scenery is taped to the sheet, so its shadow is sharp.
    const c = this.still = sheetOf(w, h), y = c.getContext("2d"), k = s.k * dpr, at = ([u, v]) => [(u + CW / 2) * k, (CH - v) * k];
    for (const o of this.show.scenery) { const m = thing(o); for (const l of m.lights) { y.fillStyle = l.color; y.beginPath(); path(y, l.loop.map(at)); y.fill(); } y.fillStyle = "#3a1a10"; y.beginPath(); for (const l of m.loops) path(y, l.map(at)); y.fill("evenodd"); }
    // One curtain, wide open. It is squeezed together when it opens.
    const cw = Math.round(w * 0.62), ch = Math.round((s.h * 1.1) * dpr), v = this.cloth = sheetOf(cw, ch), z = v.getContext("2d"), folds = 6; for (let i = 0; i < folds; i++) { const a = (i / folds) * cw, b = ((i + 1) / folds) * cw, q = z.createLinearGradient(a, 0, b, 0); q.addColorStop(0, "#052b2d"); q.addColorStop(0.35, "#0f6e69"); q.addColorStop(0.55, "#17938a"); q.addColorStop(0.8, "#0a4f4e"); q.addColorStop(1, "#052b2d"); z.fillStyle = q; z.beginPath(); z.moveTo(a, 0); z.lineTo(b + 1, 0); z.lineTo(b + 1, ch * 0.975); z.quadraticCurveTo((a + b) / 2, ch * 1.02, a, ch * 0.975); z.fill(); }
    const dusk = z.createLinearGradient(0, 0, 0, ch); dusk.addColorStop(0, "rgba(2,14,16,.62)"); dusk.addColorStop(0.4, "rgba(2,14,16,.05)"); dusk.addColorStop(1, "rgba(2,14,16,.4)"); z.globalCompositeOperation = "source-atop"; z.fillStyle = dusk; z.fillRect(0, 0, cw, ch); z.fillStyle = "#e9a83c"; z.fillRect(0, ch * 0.935, cw, ch * 0.014);
  }
  step(dt) { this.time += dt; for (const k in this.mood) this.mood[k] = Math.max(0, this.mood[k] - dt / (k === "clap" ? 2.4 : 1.3)); }
  draw(x, { dolls, talk = null, open = 1, stage = null, held = null }) {
    const { dpr, sheet: s, W, H } = this, f = this.calm ? 0.5 : flicker(this.time), k = s.k * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.imageSmoothingEnabled = true;
    x.fillStyle = ROOM; x.fillRect(0, 0, W, H);
    const cx = s.x + s.w / 2, cy = s.y + s.h * 0.55, spill = x.createRadialGradient(cx, cy, s.w * 0.2, cx, cy, s.w * 0.95); spill.addColorStop(0, "rgba(255,150,40,.42)"); spill.addColorStop(0.55, "rgba(190,80,20,.16)"); spill.addColorStop(1, "rgba(60,20,0,0)"); x.globalAlpha = (0.72 + f * 0.28) * (0.25 + 0.75 * open); x.fillStyle = spill; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    // the sheet
    x.save(); x.beginPath(); x.rect(s.x, s.y, s.w, s.h); x.clip(); x.drawImage(this.lit, s.x, s.y, s.w, s.h); x.fillStyle = "#5a1a00"; x.globalAlpha = 0.1 * (1 - f); x.fillRect(s.x, s.y, s.w, s.h); x.globalAlpha = 1;
    x.globalCompositeOperation = "multiply"; x.drawImage(this.still, s.x, s.y, s.w, s.h);
    const sway = this.calm ? 0 : Math.sin(this.time * 5.3) * 0.04, groups = []; for (const d of [...dolls].sort((a, b) => b.big - a.big)) { const g = groups.at(-1); if (g && Math.abs(g.big - d.big) < 0.03) g.dolls.push(d); else groups.push({ big: d.big, dolls: [d] }); }
    for (const g of groups) this.shadow(x, g.dolls, g.big, k, sway);
    x.globalCompositeOperation = "source-over"; const edge = x.createLinearGradient(s.x, 0, s.x + s.w, 0); edge.addColorStop(0, "rgba(30,8,0,.55)"); edge.addColorStop(0.09, "rgba(30,8,0,0)"); edge.addColorStop(0.91, "rgba(30,8,0,0)"); edge.addColorStop(1, "rgba(30,8,0,.55)"); x.fillStyle = edge; x.fillRect(s.x, s.y, s.w, s.h); x.restore();
    if (held) this.hand(x, held);
    this.frame(x, open, f); this.audience(x, f * (0.3 + 0.7 * open)); if (talk) this.words(x, talk);
  }
  // The lamp is not a point, so a puppet away from the sheet gets a soft edge: the same shadow many times, a little apart.
  shadow(x, dolls, big, k, sway) {
    const { ink, soft, sheet: s } = this, z = 1 - 1 / big, blur = (0.028 + (z / (1 - z)) * 0.42) * k, q = Math.min(1, 3.2 / Math.max(3.2, blur)), i = ink.getContext("2d"), a = soft.getContext("2d"), w = Math.ceil(ink.width * q), h = Math.ceil(ink.height * q), kk = k * q;
    i.setTransform(1, 0, 0, 1, 0, 0); i.clearRect(0, 0, w + 2, h + 2); i.setTransform(kk, 0, 0, -kk, (CW / 2 + sway * (big - 1)) * kk, CH * kk);
    for (const d of dolls) {
      const see = onSheet(d);
      for (const b of d.bodies) for (const o of b.part.windows) if (o.color) { x.fillStyle = o.color; x.beginPath(); path(x, o.loop.map((p) => { const [u, v] = see(d.now(b.part, p)); return [s.x + (u + CW / 2) * s.k, s.y + (CH - v) * s.k]; })); x.fill(); }
      i.strokeStyle = "rgba(40,12,8,.42)"; i.lineCap = "round"; for (const t of d.puppet.sticks) { const [u, v] = see(d.now(t.part, t.at)), lean = t.main ? -Math.sin((d.base.tilt * Math.PI) / 180) * 5 : 0; i.lineWidth = (t.main ? 0.24 : 0.13) * big; i.beginPath(); i.moveTo(u, v); i.lineTo(u + lean, Math.min(-2, v - 12)); i.stroke(); }
      i.fillStyle = DARK; for (const b of d.bodies) { i.beginPath(); for (const l of [b.part.loop, ...b.part.windows.map((o) => o.loop)]) path(i, l.map((p) => see(d.now(b.part, p)))); i.fill("evenodd"); }
    }
    const n = blur < 2.2 ? 5 : blur < 9 ? 14 : 24, r = blur * q; a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = "source-over"; a.globalAlpha = 1; a.clearRect(0, 0, w + 2, h + 2); a.globalCompositeOperation = "lighter"; a.globalAlpha = 1 / n;
    for (let j = 0; j < n; j++) { const e = Math.sqrt((j + 0.5) / n) * r, t = j * 2.39996; a.drawImage(ink, 0, 0, w, h, Math.cos(t) * e, Math.sin(t) * e, w, h); }
    x.globalAlpha = clamp(1.25 - (big - 1) * 0.12) * clamp((6.2 - big) / 2.5); x.drawImage(soft, 0, 0, w, h, s.x, s.y, s.w, s.h); x.globalAlpha = 1;
  }
  hand(x, [px, py]) { x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, 13, 0, TAU); x.stroke(); }
  frame(x, open, f) {
    const { sheet: s } = this, p = Math.max(7, s.w * 0.017), out = s.w * 0.052, side = s.w * (0.5 - 0.485 * open) + out, top = s.y - s.h * 0.02;
    for (const m of [1, -1]) { x.save(); x.translate(m > 0 ? s.x - out : s.x + s.w + out, top); x.scale(m, 1); x.drawImage(this.cloth, 0, 0, side + p * 0.6, s.h * 1.055); x.globalCompositeOperation = "source-over"; const g = x.createLinearGradient(side - s.w * 0.05, 0, side + p * 0.6, 0); g.addColorStop(0, "rgba(255,170,60,0)"); g.addColorStop(1, `rgba(255,180,70,${(0.2 + 0.16 * f) * open})`); x.fillStyle = g; x.fillRect(0, 0, side + p * 0.6, s.h * 1.03); x.restore(); }
    // the scalloped edge on top
    const n = 9, a = s.x - out - p * 0.2, w = s.w + out * 2 + p * 0.4, high = s.h * 0.085, y0 = s.y - s.h * 0.045; for (let i = 0; i < n; i++) { const u = a + (w * i) / n, v = w / n, g = x.createLinearGradient(u, 0, u + v, 0); g.addColorStop(0, "#073b3c"); g.addColorStop(0.5, "#1a9a90"); g.addColorStop(1, "#073b3c"); x.fillStyle = g; x.beginPath(); x.moveTo(u, y0); x.lineTo(u + v + 0.5, y0); x.lineTo(u + v + 0.5, y0 + high * 0.5); x.quadraticCurveTo(u + v / 2, y0 + high * 1.65, u, y0 + high * 0.5); x.fill(); x.strokeStyle = "#e9a83c"; x.lineWidth = Math.max(1.5, s.w * 0.0034); x.beginPath(); x.moveTo(u, y0 + high * 0.5); x.quadraticCurveTo(u + v / 2, y0 + high * 1.65, u + v, y0 + high * 0.5); x.stroke(); }
    x.fillStyle = "#c98a2b"; x.fillRect(a - p * 0.4, y0 - p * 0.75, w + p * 0.8, p * 0.9); x.fillStyle = "#0b3134"; x.fillRect(a - p * 0.2, s.y + s.h, w + p * 0.4, p * 1.2); x.fillStyle = `rgba(255,190,90,${0.55 + 0.25 * f})`; x.fillRect(a, s.y + s.h, w, Math.max(1.5, p * 0.16));
  }
  words(x, { text, at, grow = 1, hint = false }) { // the line, below whoever says it
    const { sheet: s, talk: t } = this, room = s.w * 0.98; let size = Math.min(t.h * 0.46, s.w * 0.058, 58), lines = [text]; const fits = (l) => l.every((q) => x.measureText(q).width <= room);
    x.textBaseline = "alphabetic"; x.textAlign = "center"; x.font = `700 ${size}px ${SLAB}`; if (!fits(lines)) { const w = text.split(" "); let best = null; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(" "), w.slice(i).join(" ")], m = Math.max(...l.map((q) => x.measureText(q).width)); if (!best || m < best.m) best = { m, l }; } if (best) lines = best.l; size = Math.min(size, t.h * 0.33); while (size > 9 && (x.font = `700 ${size}px ${SLAB}`) && !fits(lines)) size -= 0.5; }
    const wide = Math.max(...lines.map((q) => x.measureText(q).width)), cx = clamp(s.x + (at + CW / 2) * s.k, s.x + wide / 2, s.x + s.w - wide / 2), y = t.y + s.w * 0.02 + t.h * (lines.length > 1 ? 0.34 : 0.44) + size * 0.3; x.globalAlpha = clamp(grow);
    x.fillStyle = hint ? "#ffb84a" : "#fff1d2"; lines.forEach((l, i) => x.fillText(l, cx, y + i * size * 1.12)); const tip = clamp(s.x + (at + CW / 2) * s.k, s.x + 12, s.x + s.w - 12), q = t.y + s.w * 0.02 + 3; if (hint) { x.globalAlpha = 1; return; } x.fillStyle = "#ffb84a"; x.beginPath(); x.moveTo(tip, q - 1); x.lineTo(tip + 7, q + 8); x.lineTo(tip - 7, q + 8); x.fill(); x.globalAlpha = 1;
  }
  audience(x, f) {
    const { l, r, foot, size } = this.house, m = this.mood, t = this.time, calm = this.calm ? 0.3 : 1; x.lineJoin = "round";
    HEADS.forEach((h, i) => {
      const ph = i * 1.7, R = size * h.r, laugh = m.laugh * Math.abs(Math.sin(t * 13 + ph)) * 0.16, gasp = Math.sin(Math.min(1, m.gasp * 1.25) * Math.PI) * 0.3, clap = m.clap * Math.abs(Math.sin(t * 9 + ph)) * 0.1, bx = l + (r - l) * h.x + (Math.sin(t * 0.7 + ph) * 0.05 + m.aww * Math.sin(t * 2.2) * 0.14 + (h.kind === "tails" ? -0.18 : 0)) * size * calm, by = foot + size * 0.2 - (laugh + gasp + clap) * size * calm;
      x.save(); x.translate(bx, by); x.rotate(m.aww * 0.13 * Math.sin(ph + 1) + 0.03 * Math.sin(t * 0.9 + ph)); x.beginPath(); body(x, R); x.fillStyle = "#020a0c"; x.strokeStyle = `rgba(255,170,70,${0.42 + 0.3 * f})`; x.lineWidth = Math.max(1.5, size * 0.055); x.stroke(); x.beginPath(); body(x, R); x.fill();
      const parts = new Path2D(); hair(parts, h.kind, R); x.stroke(parts); x.fill(parts); x.fillRect(-R * 1.62, R * 0.32, R * 3.24, size * 4);
      if (m.clap > 0.05) for (const [w, c] of [[R * 0.36 + size * 0.11, x.strokeStyle], [R * 0.36, "#020a0c"]]) { x.lineCap = "round"; x.lineWidth = w; x.strokeStyle = c; const up = Math.min(1, m.clap * 3), in_ = 0.2 + 0.3 * Math.abs(Math.sin(t * 11 + ph)); x.beginPath(); for (const s of [-1, 1]) { x.moveTo(s * R * 1.1, R * 0.7); x.quadraticCurveTo(s * R * 1.45, -R * 0.5 * up, s * R * in_, -R * 1.5 * up); } x.stroke(); x.fillStyle = c; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(0, 0); x.ellipse(s * R * in_, -R * 1.62 * up, w * 0.72, w * 1.02, s * 0.25, 0, TAU); } x.fill(); }
      x.restore();
    });
  }
}
function path(x, l) { x.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) x.lineTo(l[i][0], l[i][1]); x.closePath(); }
function body(x, R) { x.moveTo(-R * 1.55, R * 0.6); x.bezierCurveTo(-R * 1.4, R * 0.05, -R * 0.7, 0, 0, 0); x.bezierCurveTo(R * 0.7, 0, R * 1.4, R * 0.05, R * 1.55, R * 0.6); }
function hair(p, kind, R) {
  const c = (a, b, r, s = r) => { p.moveTo(a * R + r * R, b * R); p.ellipse(a * R, b * R, r * R, s * R, 0, 0, TAU); }, tri = (...q) => { if ((q[2] - q[0]) * (q[5] - q[1]) < (q[3] - q[1]) * (q[4] - q[0])) q = [q[0], q[1], q[4], q[5], q[2], q[3]];  p.moveTo(q[0] * R, q[1] * R); p.lineTo(q[2] * R, q[3] * R); p.lineTo(q[4] * R, q[5] * R); p.closePath(); };
  c(0, -0.82, 0.8, 0.88); if (kind === "bun") c(0, -1.9, 0.36); if (kind === "ears") { tri(-0.75, -1.1, -0.72, -2.1, -0.1, -1.6); tri(0.75, -1.1, 0.72, -2.1, 0.1, -1.6); } if (kind === "curls") for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; c(Math.cos(a) * 0.86, -0.85 - Math.sin(a) * 0.86, 0.33); } if (kind === "tails") { c(-1.08, -0.95, 0.38, 0.52); c(1.08, -0.95, 0.38, 0.52); }
  if (kind === "hat") { p.rect(-1.12 * R, -1.62 * R, 2.24 * R, 0.2 * R); p.rect(-0.62 * R, -2.4 * R, 1.24 * R, 0.85 * R); } if (kind === "spikes") for (let i = 0; i < 6; i++) { const a = (0.12 + i * 0.152) * Math.PI; tri(Math.cos(a - 0.22) * 0.76, -0.85 - Math.sin(a - 0.22) * 0.82, Math.cos(a) * 1.25, -0.85 - Math.sin(a) * 1.32, Math.cos(a + 0.22) * 0.76, -0.85 - Math.sin(a + 0.22) * 0.82); } if (kind === "bear") { c(-0.62, -1.55, 0.34); c(0.62, -1.55, 0.34); } if (kind === "bow") { tri(0, -1.72, -0.62, -2.15, -0.62, -1.4); tri(0, -1.72, 0.62, -2.15, 0.62, -1.4); }
}
