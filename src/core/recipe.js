// Reads what a chatbot wrote and turns it into a clean play, or a list of things to fix.
import { SHAPES } from "./shapes.js";
import { DEEDS, SOUNDS, CROWD } from "./play.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
export const VOICES = ["low", "high", "squeaky", "growly", "ghostly", "old"];
export const MUSIC = ["jolly", "sneaky", "spooky", "grand", "dreamy", "silly"];
export const MOVES = ["loose", "stick", "talk", "tight"];
export const MOST = { puppets: 4, parts: 9, shapes: 24, holes: 12, scenery: 5, beats: 14, points: 40, dots: 1200 };

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be a play."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/,(\s*[}\]])/g, "$1"), (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([text.includes("{") ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no play in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const strip = (s) => s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ");
const text = (v, max) => (typeof v === "string" || typeof v === "number" ? strip(String(v)).replace(/\s+/g, " ").trim().slice(0, max).trim() : "");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], wrong = (s) => { problems.push(s); };
  const num = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual; const n = Number(v); if (!Number.isFinite(n) || typeof v === "object" || v === "") { wrong(`${what} should be a number.`); return usual; } return Math.round(Math.min(max, Math.max(min, n)) * 1000) / 1000; };
  const pair = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual; if (typeof v === "number" && min > 0) v = [v, v]; if (!Array.isArray(v) || v.length !== 2) { wrong(`${what} should be two numbers, like [2, 3].`); return usual; } return [num(v[0], what, min, max, usual[0]), num(v[1], what, min, max, usual[1])]; };
  const color = (v, what, usual) => { if (v === undefined || v === null) return usual; const s = text(v, 20).toLowerCase(), m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/); if (!m) { wrong(`${what} should be a color like "#ff5533".`); return usual; } return m[1].length === 3 ? `#${[...m[1]].map((c) => c + c).join("")}` : s; };
  const pick = (v, what, list, usual) => { const s = text(v, 30).toLowerCase(); if (!s) return usual; if (!list.includes(s)) { wrong(`${what} should be one of: ${list.join(", ")}.`); return usual; } return s; };
  const shapes = (v, w, max, hole) => {
    const list = Array.isArray(v) ? v : []; if (v !== undefined && v !== null && !Array.isArray(v)) wrong(`${w} should be a list.`); if (list.length > max) wrong(`${w} can hold at most ${max}.`);
    return list.slice(0, max).map((q, j) => {
      const p = obj(q) ?? {}, at = `${w}, number ${j + 1}`, shape = text(p.shape, 20).toLowerCase(); if (!SHAPES.includes(shape)) wrong(`${at}: "shape" should be one of: ${SHAPES.join(", ")}.`);
      const part = { shape, size: pair(p.size, `${at}: "size"`, 0.02, 200, [2, 2]), at: pair(p.at, `${at}: "at"`, -200, 200, [0, 0]), turn: num(p.turn, `${at}: "turn"`, -360, 360, 0) };
      if (["polygon", "blob", "line"].includes(shape)) { const least = shape === "line" ? 2 : 3; if (!Array.isArray(p.points) || p.points.length < least || p.points.length > MOST.points) { wrong(`${at}: "points" should be a list of ${least} to ${MOST.points} points, like [[0, 0], [2, 3], [4, 0]].`); part.points = [[0, 0], [1, 1], [2, 0]]; } else part.points = p.points.map((z) => pair(z, `${at}: every point`, -200, 200, [0, 0])); }
      if (shape === "line") part.thick = num(p.thick, `${at}: "thick"`, 0.02, 60, 0.5);
      if (hole) { if (p.color !== undefined && p.color !== null) part.color = color(p.color, `${at}: "color"`, null); if (shape === "oval" && p.look !== undefined && p.look !== null) part.look = pair(p.look, `${at}: "look"`, -1, 1, [0, 0]); }
      return part;
    });
  };
  const recipe = { name: text(raw.name, 44) || "A shadow play", line: text(raw.line, 110), light: color(raw.light, '"light"', "#ffb84a"), music: pick(raw.music, '"music"', MUSIC, "jolly"), puppets: [], scenery: [], play: [] };
  const list = (v, name, most, least, example) => { const l = Array.isArray(v) ? v : []; if (l.length < least) wrong(`The recipe needs "${name}", for example ${example}`); if (l.length > most) wrong(`"${name}" can hold at most ${most}.`); return l.slice(0, most); };
  const names = new Set();
  for (const [i, v] of list(raw.puppets, "puppets", MOST.puppets, 1, '"puppets": [{ "name": "cat", "height": 13, "x": -6, "parts": [...] }].').entries()) {
    const o = obj(v); if (!o) { wrong(`Puppet ${i + 1} should look like { "name": "cat", "height": 13, "x": -6, "parts": [...] }.`); continue; }
    const name = text(o.name, 20) || `puppet ${i + 1}`, w = `"${name}"`; if (names.has(name.toLowerCase())) wrong(`Two puppets are called ${w}. Give each its own name.`); names.add(name.toLowerCase());
    if (!Array.isArray(o.parts) || !o.parts.length) wrong(`${w} needs "parts".`); else if (o.parts.length > MOST.parts) wrong(`${w} can have at most ${MOST.parts} parts.`);
    const seen = new Set(), parts = (Array.isArray(o.parts) ? o.parts : []).slice(0, MOST.parts).map((q, j) => {
      const p = obj(q) ?? {}, called = text(p.name, 20) || (j ? `part ${j + 1}` : "body"), at = `${w}, "${called}"`; if (seen.has(called.toLowerCase())) wrong(`${w} has two parts called "${called}". Give each its own name.`); seen.add(called.toLowerCase());
      const part = { name: called, shapes: shapes(p.shapes, `${at}: "shapes"`, MOST.shapes), holes: shapes(p.holes, `${at}: "holes"`, MOST.holes, true) }, pin = obj(p.pin); if (!part.shapes.length) wrong(`${at} needs "shapes".`);
      if (pin) {
        let s = pin.swing; if (typeof s === "number") s = [-Math.abs(s), Math.abs(s)]; if (Array.isArray(s) && s.length === 2 && Number(s[0]) > Number(s[1])) s = [s[1], s[0]];
        s = pair(s, `${at}: "swing"`, -170, 170, [-40, 40]); part.pin = { to: text(pin.to, 20), at: pair(pin.at, `${at}: "at" of the pin`, -200, 200, [0, 0]), swing: [Math.min(0, s[0]), Math.max(0, s[1])] };
        if (pin.at === undefined) wrong(`${at}: the pin needs "at": [x, y], the spot where the hole goes.`);
        part.moves = pick(p.moves, `${at}: "moves"`, MOVES, "loose");
      }
      return part;
    });
    const body = parts.filter((p) => !p.pin), find = (n) => parts.find((p) => p.name.toLowerCase() === n.toLowerCase());
    if (parts.length && body.length !== 1) wrong(body.length ? `${w}: only one part can be without a pin, the main part. These have none: ${body.map((p) => p.name).join(", ")}. Pin the others on, or draw them in the same part.` : `${w}: every part has a pin. Leave the "pin" out of the main part, such as the body.`);
    for (const p of parts) if (p.pin) { const to = find(p.pin.to); if (!to || to === p) wrong(`${w}, "${p.name}": the pin's "to" should be the name of another part: ${parts.filter((q) => q !== p).map((q) => q.name).join(", ")}.`); else p.pin.to = to.name; }
    for (const p of parts) { let q = p, n = 0; while (q?.pin && n++ < 20) q = find(q.pin.to); if (n >= 20) { wrong(`${w}: "${p.name}" is pinned in a circle. Every part must lead back to the main part.`); break; } }
    recipe.puppets.push({ name, height: num(o.height, `${w}: "height"`, 5, 22, 13), x: num(o.x, `${w}: "x"`, -15, 15, 0), up: num(o.up, `${w}: "up"`, 0, 16, 0), voice: pick(o.voice, `${w}: "voice"`, VOICES, "high"), parts });
  }
  for (const [i, v] of list(raw.scenery, "scenery", MOST.scenery, 0).entries()) {
    const o = obj(v), name = text(o?.name, 20) || `thing ${i + 1}`, w = `The scenery "${name}"`; if (!o || !Array.isArray(o.shapes) || !o.shapes.length) { wrong(`${w} needs "shapes".`); continue; }
    recipe.scenery.push({ name, height: num(o.height, `${w}: "height"`, 1, 22, 8), x: num(o.x, `${w}: "x"`, -17, 17, 0), up: num(o.up, `${w}: "up"`, 0, 21, 0), shapes: shapes(o.shapes, `${w}: "shapes"`, MOST.shapes), holes: shapes(o.holes, `${w}: "holes"`, MOST.holes, true) });
  }
  for (const [i, v] of list(raw.play, "play", MOST.beats, 1, '"play": [{ "who": "cat", "says": "Hello?", "do": "enter" }].').entries()) {
    const o = obj(v) ?? {}, w = `Step ${i + 1} of the play`, who = text(o.who, 20), p = recipe.puppets.find((q) => q.name.toLowerCase() === who.toLowerCase()), says = text(o.says, 70), to = typeof o.to === "number" ? [o.to, null] : o.to;
    if (typeof o.says === "string" && o.says.trim().length > 70) wrong(`${w} is too long to say in one go. Keep "says" under 60 characters, or make two steps.`);
    if (!p) wrong(`${w}: "who" should be the name of a puppet: ${recipe.puppets.map((q) => q.name).join(", ")}.`);
    const step = { who: p?.name ?? who, says, do: pick(o.do, `${w}: "do"`, DEEDS, says ? "talk" : "wait") };
    if (to !== undefined && to !== null) { if (Array.isArray(to) && to.length === 2) step.to = [num(to[0], `${w}: "to"`, -15, 15, 0), to[1] === null ? null : num(to[1], `${w}: "to"`, 0, 16, 0)]; else wrong(`${w}: "to" should be a place like -6, or [-6, 4] for a spot in the air.`); if (step.to && step.to[1] === null) step.to = [step.to[0]]; }
    if (o.with === true) step.with = true;
    const s = pick(o.sound, `${w}: "sound"`, SOUNDS, ""), c = pick(o.crowd, `${w}: "crowd"`, CROWD, ""); if (s) step.sound = s; if (c) step.crowd = c;
    recipe.play.push(step);
  }
  const dots = [...recipe.puppets.flatMap((p) => p.parts), ...recipe.scenery].flatMap((o) => [...o.shapes, ...o.holes]).reduce((a, p) => a + (p.points?.length ?? 0), 0); if (dots > MOST.dots) wrong(`All "points" together are ${dots}. Use at most ${MOST.dots} in the whole play, with simpler shapes.`);
  if (problems.length) throw new RecipeError([...new Set(problems)].slice(0, 12));
  return recipe;
}
// The shape an AI writes, without the values that are always the same.
export function plain(r) {
  const tidy = (p) => { const { turn, size, at, ...rest } = p, pts = p.points; return { ...rest, ...(!pts && { size }), ...((!pts || at[0] || at[1]) && { at }), ...(turn && { turn }) }; }, art = (o) => ({ shapes: o.shapes.map(tidy), ...(o.holes.length && { holes: o.holes.map(tidy) }) });
  return { ...r, puppets: r.puppets.map(({ up, parts, ...p }) => ({ ...p, ...(up && { up }), parts: parts.map((q) => ({ name: q.name, ...(q.pin && { pin: q.pin, moves: q.moves }), ...art(q) })) })), scenery: r.scenery.map((s) => { const { up, shapes: a, holes: b, ...rest } = s; return { ...rest, ...(up && { up }), ...art(s) }; }), play: r.play.map(({ says, ...s }) => ({ ...s, ...(says && { says }) })) };
}
