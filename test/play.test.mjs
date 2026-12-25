import test from "node:test";
import assert from "node:assert/strict";
import { shows } from "./measure.mjs";
import { Company, Doll } from "../src/core/body.js";
import { STAGE, poseAt } from "../src/core/play.js";
const RAD = Math.PI / 180;
function check(d, name, slack = 2) { // pins hold and limbs stop where the printed ones do
  for (const q of d.puppet.parts) if (q.pin) { const o = d.puppet.parts[q.on], a = d.now(q, q.pin), b = d.now(o, q.pin), gap = Math.hypot(a[0] - b[0], a[1] - b[1]); assert.ok(gap < (slack > 9 ? 0.2 : 0.1), `${name}, ${q.name}: the pin came apart by ${gap.toFixed(2)} cm`); const turned = -(d.bodies[q.i].a - d.bodies[o.i].a) / RAD; assert.ok(turned > q.swing[0] - slack && turned < q.swing[1] + slack, `${name}, ${q.name}: ${turned.toFixed(1)} degrees is outside ${q.swing}`); }
  for (const b of d.bodies) assert.ok([b.x, b.y, b.a].every(Number.isFinite), name);
}
test("through every play all pins hold and all limbs stay within their swing", () => { for (const [n, r] of shows) { const c = new Company(r.show, r.play); while (c.t < r.play.long) { c.step(1 / 30); for (const d of c.dolls) check(d, n, 4); } } });
test("a puppet that gets grabbed and shaken wildly stays in one piece, and calms down", () => {
  for (const [n, r] of shows) for (const p of r.show.puppets) for (const q of p.parts) {
    const d = new Doll(p), pose = { x: 0, y: 0, tilt: 0, flip: 1, big: 1, up: 0, jaw: 0 }; d.place(pose); d.held = { part: q, at: [0, 0], x: 0, y: 10 };
    for (let i = 0; i < 90; i++) { d.held.x = 14 * Math.sin(i * 0.9); d.held.y = 11 + 9 * Math.cos(i * 1.3); d.step(1 / 60, pose, false); check(d, `${n}, ${p.name}, held by the ${q.name}`, 16); }
    d.held.x = 0; d.held.y = 12; for (let i = 0; i < 900; i++) d.step(1 / 60, pose, false); check(d, `${n}, ${p.name}`, 3); assert.ok(d.jolt < 3, `${n}, ${p.name}, held by the ${q.name}: still swings at ${d.jolt.toFixed(1)}`);
  }
});
test("the same play looks the same every time, at any speed of the screen", () => {
  const { show, play } = shows.get("pizza"), run = (dt) => { const c = new Company(show, play); for (let i = 0; i < Math.round(4 / dt); i++) c.step(dt); return c.dolls.map((d) => d.bodies.map((b) => [b.x, b.y, b.a].map((v) => v.toFixed(3)))); };
  assert.deepEqual(run(1 / 60), run(1 / 60)); assert.deepEqual(run(1 / 60), run(1 / 30));
});
test("plays last 11 to 21 seconds, and every line is spoken while its puppet can be seen", () => {
  for (const [n, r] of shows) { assert.ok(r.play.long >= 11 && r.play.long <= 21.1, `${n}: ${r.play.long}`); for (const c of r.play.cues) if (c.kind === "say") { const p = r.show.puppets.find((q) => q.name === c.who), at = poseAt(r.play.tracks.get(c.who), c.t + c.long * 0.6); assert.ok(Math.abs(at.x) < STAGE[0] / 2 && at.y > -p.height * 0.6, `${n}: "${c.text}" comes from nowhere`); } }
});
test("puppets that don't fly stand on the ground", () => { for (const [n, r] of shows) for (const p of r.show.puppets) { const low = Math.min(...p.parts.flatMap((q) => q.loop.map((v) => v[1]))); assert.ok(Math.abs(low) < 0.02, `${n}, ${p.name}`); } });
test("the script tells the hands what the joke needs", async () => {
  const { direction } = await import("../src/core/play.js"), says = (n, who, act) => { const { show, play } = shows.get(n); return play.beats.filter((b) => b.who === who && b.act === act).map((b) => direction(b, show)); };
  assert.equal(says("rex", "bird", "fly")[0], "The bird flies right up to the T. rex.");
  assert.equal(says("yoga", "flamingo", "wave")[0], "Move the other leg of the flamingo up and down.");
});
