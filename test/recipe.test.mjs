import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { recipes, shows, islands } from "./measure.mjs";
import { parseRecipe, plain, RecipeError, MOST } from "../src/core/recipe.js";
import { chatPrompt, changePrompt, fixPrompt } from "../src/core/prompt.js";
import { judge } from "../src/core/report.js";
import { pack } from "../src/core/pack.js";
import { allPages } from "../src/core/sheets.js";
import { DEEDS, LONGEST } from "../src/core/play.js";
const tiny = (more = {}) => ({ name: "x", puppets: [{ name: "a", height: 10, x: 0, parts: [{ name: "body", shapes: [{ shape: "oval", size: [6, 8], at: [0, 0] }] }] }], play: [{ who: "a", says: "Hi" }], ...more });
const fails = (input, pattern) => assert.throws(() => parseRecipe(input), (e) => e instanceof RecipeError && pattern.test(e.problems.join(" ")));

test("reads what chatbots really send", () => {
  const json = JSON.stringify(tiny({ light: "#FFF" })); assert.equal(parseRecipe(json).light, "#ffffff");
  for (const t of [`Sure! Here it is:\n\`\`\`json\n${json}\n\`\`\`\nEnjoy the show!`, `Here: ${json} Have fun`, json.replace("]}]}]", "]}],}]"), json.replaceAll('"', "\u201c")]) assert.equal(parseRecipe(t).puppets.length, 1);
});
test("says in plain words what is wrong", () => {
  fails("hello", /no play in this text/); fails('{"name": "x", "pup', /cut off/); fails({}, /needs "puppets"/); fails(tiny({ play: [{ who: "b" }] }), /name of a puppet: a/); fails(tiny({ play: [{ who: "a", do: "explode" }] }), /should be one of: talk/); fails(tiny({ light: "red" }), /color like/);
  const p = tiny().puppets[0]; fails(tiny({ puppets: [{ ...p, parts: [...p.parts, ...p.parts] }] }), /two parts called/); fails(tiny({ puppets: [{ ...p, parts: [{ ...p.parts[0], pin: { to: "body", at: [0, 0] } }] }] }), /every part has a pin/);
  fails(tiny({ puppets: [{ ...p, parts: [...p.parts, { name: "u", shapes: p.parts[0].shapes, pin: { to: "v", at: [0, 0] } }, { name: "v", shapes: p.parts[0].shapes, pin: { to: "u", at: [0, 0] } }] }] }), /pinned in a circle/); fails("x".repeat(300000), /too long/);
});
test("the show in the README works", () => { const text = fs.readFileSync(new URL("../README.md", import.meta.url), "utf8"), r = judge(parseRecipe(text.slice(text.indexOf('{\n  "name": "Boo"'), text.indexOf("```\n\nThe full format")))); assert.deepEqual([r.name, r.problems, r.tips], ["Boo", [], []]); });
test("saving a recipe and reading it again changes nothing", () => { for (const [n, r] of recipes) assert.deepEqual(parseRecipe(JSON.stringify(plain(r))), r, n); });
test("the prompts hold the wish, the guide and the show", () => {
  assert.match(chatPrompt("a shy ghost"), /a shy ghost[^]*THE RECIPE[^]*EXAMPLE/); assert.match(changePrompt("taller", plain(recipes.get("rex"))), /taller[^]*So Close/); assert.match(fixPrompt(["The nose is loose."], "{}"), /nose is loose/); for (const d of DEEDS) assert.ok(chatPrompt("").includes(d));
  assert.doesNotMatch(chatPrompt("") + JSON.stringify([...recipes.values()]), /\u2014/);
});
// The biggest and the oddest recipes that are allowed. None may take long, need a huge page or break the program.
const wave = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n)), big = 200;
const crowd = (size, x = 1) => ({ name: "W".repeat(44), line: "W".repeat(110), puppets: wave(MOST.puppets, (i) => ({ name: `${i}`.repeat(20), height: 22, x: 15, up: 16, parts: wave(MOST.parts, (j) => ({ name: `${j}`.repeat(20), ...(j && { pin: { to: "0".repeat(20), at: [size * Math.cos(j), size * Math.sin(j)], swing: [-170, 170] }, moves: ["loose", "stick", "talk", "tight"][j % 4] }), shapes: wave(MOST.shapes, (k, u) => ({ shape: ["blob", "line", "polygon", "star"][k % 4], points: wave(MOST.points, (m, v) => [size * x * Math.cos(v * 6.28 + u * 6), size * Math.sin(v * 6.28 * ((k % 3) + 1))]), size: [size, size], at: [0, 0], thick: 60 })), holes: wave(MOST.holes, (k) => ({ shape: "oval", size: [size / 9, size / 9], at: [size * Math.cos(k), size * Math.sin(k)], look: [1, 1], color: "#ff0000" })) })) })), scenery: wave(MOST.scenery, (i) => ({ name: `s${i}`, height: 22, x: 17, up: 21, shapes: wave(MOST.shapes, () => ({ shape: "star", size: [big, big], at: [0, 0] })), holes: wave(MOST.holes, (k) => ({ shape: "heart", size: [20, 20], at: [k * 10 - 60, 0] })) })), play: wave(MOST.beats, (i) => ({ who: `${i % 4}`.repeat(20), says: "W".repeat(70), do: DEEDS[(i * 3) % DEEDS.length], to: [15, 16], sound: "drumroll", crowd: "clap" })) });
const one = (shape, height = 22) => tiny({ puppets: [{ name: "a", height, x: 15, up: 16, parts: [{ name: "body", shapes: Array.isArray(shape) ? shape : [shape] }] }] });
// Keeps the points until the play has as many as it may have, and turns the shapes after that into stars.
const thin = (r) => { let left = MOST.dots; const walk = (v) => { if (!v || typeof v !== "object") return; if (v.points) { if (v.points.length > left) { delete v.points; v.shape = "star"; } else left -= v.points.length; } Object.values(v).forEach(walk); }; walk(r); return r; };
const extremes = { "all full, large": thin(crowd(200)), "all full, small": thin(crowd(0.5)), "all full, wide": thin(crowd(100, 2)), "very wide": one({ shape: "box", size: [200, 0.02], at: [0, 0] }), "very tall": one({ shape: "box", size: [0.02, 200], at: [0, 0] }), "a dot": one({ shape: "oval", size: [0.02, 0.02], at: [200, -200] }), "far apart": one([{ shape: "oval", size: [1, 1], at: [-200, -200] }, { shape: "oval", size: [1, 1], at: [200, 200] }]), "a flat blob": one({ shape: "blob", points: [[0, 0], [1, 0], [2, 0], [3, 0]] }), "one point, many times": one({ shape: "polygon", points: [[5, 5], [5, 5], [5, 5]] }), "fat line": one({ shape: "line", points: [[-200, 0], [200, 0]], thick: 60 }, 5) };
test("extreme but allowed recipes are quick, fit the page, and end in a show or a list of problems", () => {
  for (const [n, r] of Object.entries(extremes)) {
    const t = performance.now(), j = judge(parseRecipe(r)); if (j.works) allPages(j.show, j.play); else assert.ok(j.problems.every((p) => p.length < 500)); const ms = performance.now() - t; assert.ok(ms < 20000, `${n} took ${Math.round(ms)} ms`);
    assert.ok(j.play.long <= LONGEST + 0.1 || j.problems.length, n);
    for (const p of j.show.puppets) for (const q of p.parts) { const w = q.box[2] - q.box[0], h = q.box[3] - q.box[1]; assert.ok([w, h].every(Number.isFinite) && Math.min(w, h) <= 18.6 && Math.max(w, h) <= 24.6, `${n}: ${w} x ${h}`); if (j.works) assert.equal(islands(q).length, 1, n); }
    if (j.works) assert.ok(pack(j.show).length <= 24, n);
  }
});
test("too many points in all are refused at once", () => { const t = performance.now(); assert.throws(() => parseRecipe(crowd(200)), /Use at most 1200 in the whole play/); assert.ok(performance.now() - t < 2000); });
test("examples are checked and ready within a second or so", () => { for (const [n, r] of recipes) { const t = performance.now(); judge(r); assert.ok(performance.now() - t < 4000, n); } assert.equal(shows.size, 7); });
test("a show can be shared and opened again, also when a puppet walks to a place on the floor", () => {
  const r = { name: "Walk", puppets: [{ name: "cat", parts: [{ name: "body", shapes: [{ shape: "oval", size: [4, 4] }] }] }], play: [{ who: "cat", do: "walk", says: "Hi.", to: -6 }] }, once = parseRecipe(r); assert.deepEqual(parseRecipe(plain(once)), once);
});
