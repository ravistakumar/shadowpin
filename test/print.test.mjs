import test from "node:test";
import assert from "node:assert/strict";
import { shows, inCard, loopsOf } from "./measure.mjs";
import { pack, AREA, quarterTurn, pieces } from "../src/core/pack.js";
import { allPages, layers } from "../src/core/sheets.js";
import { parseRecipe } from "../src/core/recipe.js";
import { judge } from "../src/core/report.js";
const wild = judge(parseRecipe({ name: `<b>"Tom" & Co</b>`, line: "<i>x</i>", puppets: [{ name: "<u>a</u>", height: 22, x: 0, parts: [{ name: "<s>b</s>", shapes: [{ shape: "box", size: [16, 22], at: [0, 0] }] }] }], play: [{ who: "<u>a</u>", says: "<script>alert(1)</script>" }] }));
const placed = (it) => it.piece.loop.map((p) => { const [x, y] = quarterTurn(p, it.quarter); return [x + it.x, y + it.y]; });
test("every piece is printed exactly once, in real size, inside the page", () => {
  assert.ok(AREA[0] <= 19.2 && AREA[1] <= 26); // A4 is 21 x 29.7, Letter 21.6 x 27.9
  for (const [n, r] of shows) { const items = pack(r.show).flat(); assert.equal(items.length, pieces(r.show).length); assert.equal(new Set(items.map((i) => i.piece.loop)).size, r.pieces, n); for (const it of items) for (const [x, y] of placed(it)) assert.ok(x >= 0 && y >= 0 && x <= AREA[0] && y <= AREA[1], `${n}, ${it.piece.name}`); }
});
test("pieces never touch: at least 2 mm between any two", () => {
  for (const [n, r] of shows) for (const page of pack(r.show)) { const G = 0.1, own = new Map(); page.forEach((it, i) => { const l = placed(it); for (let k = 0; k < l.length; k++) { const a = l[k], b = l[(k + 1) % l.length], m = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.05) || 1; for (let q = 0; q < m; q++) { const x = a[0] + ((b[0] - a[0]) * q) / m, y = a[1] + ((b[1] - a[1]) * q) / m; for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) if (u * u + v * v <= 4) { const key = `${Math.round(x / G) + u} ${Math.round(y / G) + v}`, w = own.get(key); if (u === 0 && v === 0) assert.ok(w === undefined || w === i, `${n}: ${it.piece.name} touches ${page[w]?.piece.name}`); if (w === undefined) own.set(key, i); } } } });
    for (const a of page) for (const b of page) if (a !== b) { const [x, y] = placed(b)[0], back = quarterTurn([x - a.x, y - a.y], (4 - a.quarter) % 4); assert.ok(!inCard({ loop: a.piece.loop, windows: [] }, ...back), `${n}: ${b.piece.name} lies on ${a.piece.name}`); } }
});
test("both parts of a joint carry the same letter on the printed page", () => {
  for (const [n, r] of shows) { const html = allPages(r.show, r.play).filter((p) => p.includes('class="pieces"')).join(""), count = {}; for (const m of html.matchAll(/>([A-Z]\d?)<\/text>/g)) count[m[1]] = (count[m[1]] ?? 0) + 1;
    for (const p of r.show.puppets) for (const q of p.parts) if (q.pin && !q.shared) assert.equal(count[q.letter], p.parts.some((o) => o.shared === q) ? 3 : 2, `${n}: ${q.letter}`); }
});
test("the pages say everything you need: size check, safety, sticks, theatre and all lines", () => {
  for (const [n, r] of shows) { const all = allPages(r.show, r.play).join(""); for (const w of [/This line is 5 cm long/, /never a candle/, /craft knife is only for grown-ups/, /baking paper/, /Paper fastener/, /fat knot/, /under 3/]) assert.match(all, w, n); for (const p of r.show.puppets) for (const s of p.sticks) assert.ok(all.includes(`${s.long} cm`), n); assert.equal((all.match(/<tr>/g) ?? []).length, r.play.beats.length); assert.doesNotMatch(all, /NaN|undefined|Infinity|\u2014/); }
});
test("in front or behind: every part is drawn once, on the right side of the part it hangs on", () => { for (const r of shows.values()) for (const p of r.show.puppets) { const l = layers(p); assert.equal(new Set(l).size, p.parts.length); for (const q of p.parts) if (q.pin) assert.equal(l.indexOf(q) > l.indexOf(p.parts[q.on]), q.front); } });
test("names from a recipe can't become part of the page", () => { const all = allPages(wild.show, wild.play).join(""); assert.doesNotMatch(all, /<script|<u>|<s>|<b>"/); assert.match(all, /&lt;script&gt;/); });
test("windows are real holes in the pieces", () => { for (const r of shows.values()) for (const p of r.show.puppets) for (const q of p.parts) for (const w of q.windows) assert.ok(loopsOf(q).includes(w.loop)); });
test("a part that talks can't bring markup into the script sheet", () => {
  let seen = 0;
  for (const [, r] of shows) for (const p of r.show.puppets) for (const s of p.sticks) if (s.part.moves === "talk") { const was = s.part.name; s.part.name = "<img src=x onerror='go()'>"; const all = allPages(r.show, r.play).join(""); s.part.name = was; assert.doesNotMatch(all, /<img/); if (/Move the &lt;img/.test(all)) seen++; }
  assert.ok(seen > 0);
});
