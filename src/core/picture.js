// The theatre as flat shapes in centimetres, for the picture an AI gets back and for the printed pages. The page itself draws softer shadows.
import { STAGE } from "./play.js";
import { Company } from "./body.js";
export const SHADOW = "#24100f";
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), join = (l) => `#${l.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
export const mix = (a, b, t) => { const p = hex(a), q = hex(b); return join(p.map((v, i) => v + (q[i] - v) * t)); };
// A dark light would hide the play, so every color becomes bright enough to glow.
export function glow(c) { const v = hex(c), l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; return l < 165 ? mix(c, "#ffe9c0", Math.min(0.85, (165 - l) / 130)) : c; }
export const rectangle = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// From the drawing of a puppet to a spot on the sheet: bigger when it is near the lamp, turned around when its stick is.
export function onSheet(doll) { const { x } = doll.base, k = doll.big, f = doll.flip; return ([u, v]) => [x + (u - x) * k * f, v * k]; }
export function thing(s) { const m = (l) => l.map(([x, y]) => [x + s.x, y + s.up]); return { loops: [m(s.loop), ...s.windows.map((w) => m(w.loop))], lights: s.windows.filter((w) => w.color).map((w) => ({ loop: m(w.loop), color: w.color })) }; }
export function frame(show, dolls) {
  const [w, h] = STAGE, sheet = glow(show.light), out = [{ polys: [rectangle(-w / 2, 0, w / 2, h)], color: mix(sheet, "#ffffff", 0.35) }];
  const put = (loops, color) => out.push({ polys: loops, color });
  for (const s of show.scenery) { const t = thing(s); for (const l of t.lights) put([l.loop], mix(l.color, "#ffffff", 0.2)); put(t.loops, mix(SHADOW, sheet, 0.12)); }
  for (const d of [...dolls].sort((a, b) => b.big - a.big)) {
    const see = onSheet(d), color = mix(SHADOW, sheet, Math.min(0.5, (d.big - 1) * 0.1)); if (d.big > 5) continue;
    for (const b of d.bodies) for (const o of b.part.windows) if (o.color) put([o.loop.map((p) => see(d.now(b.part, p)))], o.color);
    for (const b of d.bodies) put([b.part.loop, ...b.part.windows.map((o) => o.loop)].map((l) => l.map((p) => see(d.now(b.part, p)))), color);
  }
  return out;
}
export const atHome = (show) => show.puppets.map((p) => ({ puppet: p, base: { x: p.x, y: p.up }, big: 1, flip: 1, bodies: p.parts.map((q) => ({ part: q })), now: (q, [x, y]) => [x + p.x, y + p.up] }));
// The whole company as drawn, and three moments of the play below it, in one picture of 36 by 33 cm.
export function sampler(show, play) {
  const out = [{ polys: [rectangle(0, 0, 38, 36.4)], color: "#0b2126" }], [w, h] = STAGE, place = (shapes, x, y, k) => { for (const s of shapes) { const polys = s.polys.map((l) => cut(l, w, h).map(([u, v]) => [x + (u + w / 2) * k, y + (h - v) * k])).filter((l) => l.length > 2); if (polys.length) out.push({ polys, color: s.color }); } };
  place(frame(show, atHome(show)), 1, 1, 1); const beats = play.beats.filter((b) => b.says), picked = (beats.length > 3 ? [0, 0.5, 1].map((u) => beats[Math.round(u * (beats.length - 1))]) : beats).map((b) => b.t0 + (b.t1 - b.t0) * 0.7), company = new Company(show, play);
  picked.forEach((t, i) => { while (company.t < t) company.step(1 / 60); place(frame(show, company.dolls), 1 + i * 12.2, 26.2, 11.6 / w); });
  return { shapes: out, width: 38, height: 36.4 };
}
function cut(l, w, h) { // keeps what is on the sheet
  for (const [a, b, c] of [[1, 0, w / 2], [-1, 0, w / 2], [0, 1, 0], [0, -1, h]]) { const out = [], f = (p) => a * p[0] + b * p[1] + c; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const u = f(l[j]), v = f(l[i]); if (u >= 0 !== v >= 0) { const t = u / (u - v); out.push([l[j][0] + (l[i][0] - l[j][0]) * t, l[j][1] + (l[i][1] - l[j][1]) * t]); } if (v >= 0) out.push(l[i]); } l = out; }
  return l;
}
