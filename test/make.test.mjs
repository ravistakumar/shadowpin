import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { parseRecipe, plain, MOST } from "../src/core/recipe.js"; import { judge } from "../src/core/report.js"; import { DEEDS, SOUNDS, CROWD } from "../src/core/play.js"; import { MUSIC } from "../src/core/recipe.js";
import { fresh, ACTS, MOODS, starsOf, inShow, join, leave, edit, addLine, dropLine, titled } from "../src/core/make.js";
const dir = new URL("../examples/", import.meta.url), shows = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => plain(parseRecipe(fs.readFileSync(new URL(f, dir), "utf8")))), good = (r, what) => { const j = judge(parseRecipe(r)); assert.ok(j.works, `${what}: ${j.problems.join(" ")}`); return j; };
test("every move and every mood is one the theatre knows", () => {
  for (const [k, a] of Object.entries(ACTS)) { assert.ok(DEEDS.includes(k)); if (a.sound) assert.ok(SOUNDS.includes(a.sound)); if (a.crowd) assert.ok(CROWD.includes(a.crowd)); } for (const m of MOODS) assert.ok(MUSIC.includes(m.music));
});
test("any two puppets can share a stage, without covering each other much", () => {
  const stars = starsOf(shows); assert.ok(stars.length >= 12);
  for (const a of stars) for (const b of stars) if (a !== b) { const alone = { ...shows[0], scenery: [], puppets: [a], play: [{ who: a.name, do: "talk", says: "Hi." }] }, r = join(alone, b), { show } = good(r, `${a.name} and ${b.name}`), [p, q] = show.puppets, both = Math.min(p.x + p.box[2], q.x + q.box[2]) - Math.max(p.x + p.box[0], q.x + q.box[0]); assert.ok(both < 9, `${a.name} covers ${b.name} by ${both}`); }
});
test("a puppet can join and leave every show, and the show still works", () => {
  for (const r of shows) { const p = starsOf(shows).find((s) => !inShow(r, s.name)), more = join(r, p); assert.equal(more.puppets.length, r.puppets.length + 1); assert.equal(more.play.at(-1).who, p.name); assert.deepEqual(leave(more, p.name), r); assert.equal(join(more, p), null); let one = r; while (one.puppets.length > 1) one = leave(one, one.puppets[0].name); good(one, r.name); assert.equal(leave(one, one.puppets[0].name), null); }
});
test("a line can be written, moved to another puppet, acted out, added and taken away", () => {
  for (const r of shows) {
    const before = JSON.stringify(r); let n = edit(r, 0, { says: "  My   own words " }); assert.equal(n.play[0].says, "My own words"); n = edit(n, 0, { who: r.puppets.at(-1).name }); assert.equal(n.play[0].who, r.puppets.at(-1).name); assert.equal(n.play[0].to, undefined);
    for (const act of Object.keys(ACTS)) { const m = edit(n, 0, { act }); assert.equal(m.play[0].do, act); assert.equal(m.play[0].says, "My own words"); parseRecipe(m); }
    const more = addLine(r, 0); assert.equal(more.play.length, r.play.length + 1); assert.notEqual(more.play[1].who, more.play[0].who); assert.deepEqual(dropLine(more, 1).play.length, r.play.length); assert.equal(JSON.stringify(r), before);
  }
  let full = shows[0]; for (let i = 0; i < 30 && full; i++) { const next = addLine(full, 0); if (!next) break; full = next; } assert.equal(full.play.length, MOST.beats);
  const last = { ...shows[0], play: [{ who: shows[0].puppets[0].name, do: "talk", says: "Hi." }] }; assert.equal(dropLine(last, 0), null);
});
test("a hand-made show gets a name that fits", () => { for (const r of shows) assert.ok(titled(r).length <= 44 && /^The /.test(titled(r))); });
test("a new show starts with two lines, and a giant keeps away from the others", () => {
  for (const r of shows) { const n = fresh(r); assert.equal(n.play.length, 2); assert.ok(n.puppets.length <= 2); good(n, r.name); const big = edit(n, 0, { act: "loom" }); good(big, r.name); const other = n.puppets.find((p) => p.name !== big.play[0].who); assert.ok(Math.sign(big.play[0].to[0]) !== Math.sign(other.x) || !other.x); }
});
