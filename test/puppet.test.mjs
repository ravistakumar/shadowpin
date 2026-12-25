import test from "node:test";
import assert from "node:assert/strict";
import { shows, recipes, inCard, toEdge, loopsOf, spin, islands } from "./measure.mjs";
import { judge } from "../src/core/report.js";
import { parseRecipe } from "../src/core/recipe.js";
const each = function* () { for (const [name, r] of shows) for (const p of r.show.puppets) for (const q of p.parts) yield { name: `${name}, ${p.name}, ${q.name}`, p, q }; };
const swings = (q, n = 12) => Array.from({ length: n + 1 }, (_, i) => q.swing[0] + ((q.swing[1] - q.swing[0]) * i) / n);

test("every example works, and has nothing to complain about", () => { for (const [n, r] of shows) assert.deepEqual([n, r.works, r.problems, r.tips], [n, true, [], []]); });
test("every piece comes off the paper in one piece", () => {
  for (const { name, q } of each()) assert.equal(islands(q).length, 1, name);
  for (const [n, r] of shows) for (const s of r.show.scenery) assert.equal(islands(s).length, 1, `${n}, ${s.name}`);
});
test("no neck is thinner than about 5 mm: with 2 mm shaved off the outline it still holds together, and so do the bars between windows", () => {
  const all = [...[...each()].map(({ name, q }) => [name, q]), ...[...shows].flatMap(([n, r]) => r.show.scenery.map((s) => [`${n}, ${s.name}`, s]))], whole = (q, shave) => islands(q, shave).filter((a) => a > 0.12).length;
  for (const [name, q] of all) assert.deepEqual([whole({ loop: q.loop, windows: [] }, 0.2), whole(q, 0.15)], [1, 1], name);
});
test("both holes of a joint lie on card, with at least 5 mm of it from the middle to any edge", () => {
  for (const { name, p, q } of each()) if (q.pin) for (const o of [q, p.parts[q.on]]) { assert.ok(inCard(o, ...q.pin), name); const d = toEdge(loopsOf(o), ...q.pin); assert.ok(d >= 0.5, `${name}: only ${d.toFixed(2)} cm on ${o.name}`); }
});
test("a limb covers its joint through its whole swing, and never runs into the pin of another limb", () => {
  for (const { name, p, q } of each()) if (q.pin) {
    assert.ok(q.swing[0] <= 0 && q.swing[1] >= 0 && q.swing[1] - q.swing[0] >= 12, name); const below = new Set([q]); for (const o of p.parts) for (const z of p.parts) if (z.pin && below.has(p.parts[z.on])) below.add(z);
    const others = p.parts.filter((o) => o.pin && !below.has(o) && Math.hypot(o.pin[0] - q.pin[0], o.pin[1] - q.pin[1]) > 0.01);
    for (const o of others) for (const a of swings(q, 40)) { const at = spin(o.pin, q.pin, -a); assert.ok(toEdge([q.loop], ...at) > 0.2, `${name} at ${a.toFixed(0)} degrees touches the pin of ${o.name}`); }
  }
});
test("two pins are never closer than the heads of two paper fasteners", () => { for (const r of shows.values()) for (const p of r.show.puppets) { const l = p.parts.filter((q) => q.pin && !q.shared); for (const a of l) for (const b of l) if (a !== b) assert.ok(Math.hypot(a.pin[0] - b.pin[0], a.pin[1] - b.pin[1]) > 0.9, `${p.name}: ${a.name}, ${b.name}`); } });
test("windows keep card around them, and an eye lets light through", () => {
  for (const { name, q } of each()) for (const w of q.windows) { const rest = [q.loop, ...q.windows.filter((o) => o !== w).map((o) => o.loop)], d = Math.min(...w.loop.map((p) => toEdge(rest, ...p))); assert.ok(d > 0.3, `${name}: ${d.toFixed(2)} cm`); assert.ok(w.area > 0.14, name); }
});
test("sticks are taped on solid card and end far below the stage", () => {
  for (const r of shows.values()) for (const p of r.show.puppets) {
    assert.equal(p.sticks.filter((s) => s.main).length, 1, p.name); assert.ok(p.sticks.length <= 4);
    for (const s of p.sticks) { assert.ok(inCard(s.part, ...s.at) && toEdge(loopsOf(s.part), ...s.at) > 0.25, `${p.name}, ${s.part.name}`); assert.ok(s.at[1] - s.long <= -10, `${p.name}: the hand would show`); }
    for (const s of p.sticks) if (!s.main) assert.ok(Math.abs(s.at[0] - s.part.pin[0]) > 0.9, `${p.name}, ${s.part.name}: the stick pushes straight at the pin`);
    const main = p.sticks.find((s) => s.main); assert.ok(main.at[1] - main.tape[1][1] >= 0.7, `${p.name}: too little room for tape`); for (const q of p.parts) if (q.pin && q.pin[1] < main.at[1]) assert.ok(Math.abs(q.pin[0] - main.at[0]) > 0.65, `${p.name}: the main stick lies on pin ${q.letter}`); assert.ok(Math.abs(main.at[0] - p.com[0]) < Math.max(2, p.width * 0.2), `${p.name} would hang crooked`);
  }
});
test("a stop thread is tight at both ends of the swing, and nowhere before", () => {
  let n = 0; for (const { name, q } of each()) if (q.stop) { n++; const gap = (a) => { const v = spin(q.stop.to, q.pin, a); return Math.hypot(v[0] - q.stop.from[0], v[1] - q.stop.from[1]); }; for (const a of q.swing) assert.ok(Math.abs(gap(a) - q.stop.long) < 0.02, name); for (const a of swings(q).slice(1, -1)) assert.ok(gap(a) < q.stop.long + 0.01, name); } assert.ok(n > 0);
});
test("small slips are mended: a pin beside the card, a loose bit, a limb that points up", () => {
  const oval = (size, at) => ({ shape: "oval", size, at }), r = judge(parseRecipe({ name: "x", puppets: [{ name: "a", height: 12, x: 0, parts: [{ name: "body", shapes: [oval([6, 8], [0, 4]), oval([2, 2], [0, 9.3])] }, { name: "arm", pin: { to: "body", at: [3.6, 5], swing: [-30, 30] }, moves: "loose", shapes: [{ shape: "line", points: [[3.6, 5], [6, 11]], thick: 1 }] }] }], play: [{ who: "a", says: "Hi" }] }));
  assert.deepEqual(r.problems, []); assert.ok(r.mended.length >= 3, String(r.mended)); const p = r.show.puppets[0]; assert.equal(p.parts[1].moves, "tight"); for (const q of p.parts) assert.equal(islands(q).length, 1); for (const q of p.parts) assert.ok(toEdge(loopsOf(q), ...p.parts[1].pin) > 0.5);
});
test("big slips are explained by name", () => {
  const oval = (size, at) => ({ shape: "oval", size, at }), run = (parts) => judge(parseRecipe({ name: "x", puppets: [{ name: "Bob", height: 12, x: 0, parts }], play: [{ who: "Bob", says: "Hi" }] })).problems.join(" "), body = { name: "body", shapes: [oval([6, 8], [0, 4])] };
  assert.match(run([{ name: "body", shapes: [oval([3, 3], [0, 2]), oval([3, 3], [0, 9])] }]), /"Bob".*falls into 2 pieces/);
  assert.match(run([body, { name: "hat", pin: { to: "body", at: [9, 9] }, shapes: [oval([3, 3], [9, 9])] }]), /pin "hat"/);
  assert.match(run([body, { name: "heart", pin: { to: "body", at: [0, 4] }, shapes: [oval([2, 2], [0, 4])] }]), /never see "heart"/);
  assert.match(run([{ ...body, holes: [oval([2, 2], [3, 4])] }]), /too close to the edge/);
});
test("the same recipe always gives the same puppets", () => { const r = recipes.get("yoga"), f = () => JSON.stringify(judge(r).show.puppets.map((p) => p.parts.map((q) => [q.loop, q.pin, q.swing, q.windows.map((w) => w.loop)]))); assert.equal(f(), f()); });
