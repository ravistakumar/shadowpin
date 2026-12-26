// Puppets that swing: every part is a piece of card with its real weight, held by the same pins that get printed.
import { poseAt } from "./play.js";
const RAD = Math.PI / 180, PULL = 620, TICK = 1 / 480; // cm per second per second, a little softer than on earth so that you can enjoy it
const turn = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
// Angles go counter-clockwise here. A swing of [lo, hi] clockwise is [-hi, -lo].
export class Doll {
  constructor(puppet) {
    this.puppet = puppet; this.time = 0; this.held = null; const total = puppet.mass, order = [], visit = (q) => { order.push(q); for (const o of puppet.parts) if (o.on === q.i) visit(o); }; visit(puppet.root);
    this.bodies = puppet.parts.map((q) => ({ part: q, x: q.com[0], y: q.com[1], a: 0, vx: 0, vy: 0, w: 0, im: total / q.mass, iq: total / (q.mass * (q.inertia + 0.4)) }));
    this.links = order.slice(1).map((q) => { const a = this.bodies[q.on], b = this.bodies[q.i], up = this.lift(q); return { q, a, b, pa: [q.pin[0] - a.part.com[0], q.pin[1] - a.part.com[1]], pb: [q.pin[0] - b.part.com[0], q.pin[1] - b.part.com[1]], lo: -q.swing[1] * RAD, hi: -q.swing[0] * RAD, up, want: 0 }; });
    this.grip = puppet.sticks[0]?.at ?? puppet.com; this.root = this.bodies[puppet.root.i]; this.base = { x: 0, y: 0, tilt: 0 }; this.big = 1; this.flip = 1; this.jolt = 0;
  }
  // Which end of its swing lifts a limb: -1 is the first one, 1 the second.
  lift(q) { const h = (deg) => turn([q.com[0] - q.pin[0], q.com[1] - q.pin[1]], -deg * RAD)[1]; return h(q.swing[1]) >= h(q.swing[0]) ? 1 : -1; }
  place(pose) { // puts the whole puppet somewhere at once, with its limbs as drawn
    const a = -pose.tilt * RAD; for (const b of this.bodies) { const v = turn([b.part.com[0], b.part.com[1]], a); b.x = pose.x + v[0]; b.y = pose.y + v[1]; b.a = a; b.vx = b.vy = b.w = 0; } this.base = { x: pose.x, y: pose.y, tilt: pose.tilt }; this.big = pose.big; this.flip = pose.flip; this.time = 0; this.last = null;
  }
  spot(b, p) { const v = turn(p, b.a); return [b.x + v[0], b.y + v[1]]; }
  // A push at a point of a body, so that it ends up closer to where it should be.
  nudge(b, r, dx, dy, k = 1) { const l = Math.hypot(dx, dy); if (l < 1e-9) return; const nx = dx / l, ny = dy / l, c = r[0] * ny - r[1] * nx, w = b.im + b.iq * c * c, p = (l * k) / w; b.x += nx * p * b.im; b.y += ny * p * b.im; b.a += c * p * b.iq; }
  step(dt, pose, holdStick = true) {
    this.time = Math.min(this.time + dt, 0.05); this.big += (pose.big - this.big) * Math.min(1, dt * 14); this.flip = pose.flip;
    while (this.time >= TICK) { this.time -= TICK; this.tick(TICK, pose, holdStick); }
  }
  tick(h, pose, holdStick) {
    const { bodies, links, root } = this, b0 = this.base, k = 1 - Math.exp(-h * 40);
    b0.x += (pose.x - b0.x) * k; b0.y += (pose.y - b0.y) * k; b0.tilt += (pose.tilt - b0.tilt) * k;
    const drag = Math.exp(-h * 0.55), slow = Math.exp(-h * 0.9);
    for (const b of bodies) { b.vy -= PULL * h; b.vx *= drag; b.vy *= drag; b.w *= slow; b.px = b.x; b.py = b.y; b.pa = b.a; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; }
    const hold = this.held;
    for (let n = 0; n < 3; n++) {
      if (hold) { const b = bodies[hold.part.i], r = turn(hold.at, b.a); this.nudge(b, r, hold.x - b.x - r[0], hold.y - b.y - r[1], 0.6); }
      if (holdStick) { const want = -b0.tilt * RAD, soft = 0.5; root.a += (want - root.a) * soft; const r = turn([this.grip[0] - root.part.com[0], this.grip[1] - root.part.com[1]], root.a), g = turn(this.grip, want); root.x += (b0.x + g[0] - root.x - r[0]) * soft; root.y += (b0.y + g[1] - root.y - r[1]) * soft; }
      for (const l of links) this.link(l, h, n, pose);
    }
    for (let n = 0; n < (hold ? 4 : 1); n++) for (const l of links) { this.stop(l); this.join(l); }
    let fast = 0; for (const b of bodies) { b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; b.w = (b.a - b.pa) / h; const v = Math.hypot(b.vx, b.vy); if (v > 420) { b.vx *= 420 / v; b.vy *= 420 / v; } b.w = Math.max(-40, Math.min(40, b.w)); fast = Math.max(fast, Math.abs(b.w)); }
    this.jolt = fast;
    // The pins rub a little, so everything comes to rest.
    for (const l of links) { const rub = 1 - Math.exp(-h * (l.q.moves === "loose" ? 1.5 : 7)), d = (l.b.w - l.a.w) * rub, s = l.a.iq + l.b.iq; l.b.w -= (d * l.b.iq) / s; if (l.a !== root || !holdStick) l.a.w += (d * l.a.iq) / s; }
  }
  link(l, h, n, pose) {
    this.join(l); const { a, b, q } = l, s = a.iq + b.iq; let rel = b.a - a.a, want = null;
    if (q.moves !== "loose" && n === 0 && this.held?.part !== q) {
      let u = 0; if (q.moves === "stick") u = pose.up * l.up; else if (q.moves === "talk") u = pose.jaw * -l.up; // "u" runs from one end of the swing to the other
      const aim = -(u >= 0 ? u * q.swing[1] : -u * q.swing[0]) * RAD; l.want += (aim - l.want) * (1 - Math.exp(-h * (q.moves === "talk" ? 45 : 16))); want = l.want;
      const pull = q.moves === "tight" ? 0.03 : q.moves === "talk" ? 0.05 : 0.02, d = (want - rel) * pull; b.a += (d * b.iq) / s; a.a -= (d * a.iq) / s; rel = b.a - a.a;
    }
    this.stop(l);
  }
  stop(l) { // a limb never goes past the end of its swing
    const { a, b } = l, s = a.iq + b.iq, rel = b.a - a.a, off = rel < l.lo ? l.lo - rel : rel > l.hi ? l.hi - rel : 0; if (off) { b.a += (off * b.iq) / s; a.a -= (off * a.iq) / s; }
  }
  join(l) { // the two holes of a pin belong on top of each other
    const { a, b } = l, ra = turn(l.pa, a.a), rb = turn(l.pb, b.a), dx = a.x + ra[0] - b.x - rb[0], dy = a.y + ra[1] - b.y - rb[1], d = Math.hypot(dx, dy); if (d < 1e-9) return;
    const nx = dx / d, ny = dy / d, ca = ra[0] * ny - ra[1] * nx, cb = rb[0] * ny - rb[1] * nx, p = d / (a.im + b.im + a.iq * ca * ca + b.iq * cb * cb);
    a.x -= nx * p * a.im; a.y -= ny * p * a.im; a.a -= ca * p * a.iq; b.x += nx * p * b.im; b.y += ny * p * b.im; b.a += cb * p * b.iq;
  }
  // Where a point of the drawing is now.
  now(q, p) { const b = this.bodies[q.i]; return this.spot(b, [p[0] - q.com[0], p[1] - q.com[1]]); }
}
// The whole company, moved along the play in small equal steps, so that it always looks the same.
export class Company {
  constructor(show, play) { this.show = show; this.play = play; this.dolls = show.puppets.map((p) => new Doll(p)); this.rewind(); }
  rewind() { this.t = 0; this.rest = 0; for (const d of this.dolls) { const p = poseAt(this.play.tracks.get(d.puppet.name), 0); d.place(p); for (let i = 0; i < 60; i++) d.step(1 / 60, p); } }
  jump(t) { this.t = t; this.rest = 0; for (const d of this.dolls) { const p = poseAt(this.play.tracks.get(d.puppet.name), t); d.place(p); for (let i = 0; i < 30; i++) d.step(1 / 60, p); } }
  step(dt, only = null) { this.rest = Math.min(this.rest + dt, 0.1); while (this.rest >= 1 / 120) { this.rest -= 1 / 120; this.t += 1 / 120; for (const d of this.dolls) if (!only || only(d)) d.step(1 / 120, poseAt(this.play.tracks.get(d.puppet.name), this.t)); } }
}
