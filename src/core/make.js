// Making a show by hand: who is in it, what they say and what they do. Every function gives a new recipe and leaves the old one alone.
import { build } from "./puppet.js";
import { STAGE, giant } from "./play.js";
import { MOST, parseRecipe } from "./recipe.js";

export const ACTS = {
  talk: { icon: "💬", name: "Just talk" }, jump: { icon: "🦘", name: "Jump", sound: "boing" }, dance: { icon: "🕺", name: "Dance", crowd: "clap" }, shake: { icon: "🥶", name: "Shiver", sound: "rattle" }, fall: { icon: "🤕", name: "Fall over", sound: "crash", crowd: "laugh" }, loom: { icon: "🌋", name: "Go huge", sound: "thunder", crowd: "gasp" },
  shrink: { icon: "🐜", name: "Go small", sound: "squeak" }, wave: { icon: "👋", name: "Wave" }, bow: { icon: "🙇", name: "Bow", crowd: "clap" }, nod: { icon: "🙂", name: "Nod" }, turn: { icon: "🔄", name: "Turn round" }, enter: { icon: "🚪", name: "Come in" },
};
export const MOODS = [
  { icon: "🎪", name: "Jolly", music: "jolly", light: "#ffd46a" }, { icon: "👻", name: "Spooky", music: "spooky", light: "#9fd08a" }, { icon: "🕵️", name: "Sneaky", music: "sneaky", light: "#ffc04d" },
  { icon: "👑", name: "Grand", music: "grand", light: "#ff9a5c" }, { icon: "🌙", name: "Dreamy", music: "dreamy", light: "#a9c4ff" }, { icon: "🤪", name: "Silly", music: "silly", light: "#ff9ec4" },
];
const same = (a, b) => a.toLowerCase() === b.toLowerCase(), copy = (r) => structuredClone(r);
// Every puppet of every show, once.
export const starsOf = (shows) => shows.flatMap((r) => r.puppets).filter((p, i, all) => all.findIndex((q) => same(q.name, p.name)) === i);
export const inShow = (r, name) => r.puppets.some((p) => same(p.name, name));

// A new show starts with two puppets and two lines that ask for a third.
export function fresh(recipe) {
  const r = copy(recipe); r.puppets = r.puppets.slice(0, 2); const [a, b = a] = r.puppets.map((p) => p.name); r.name = titled(r); r.line = ""; r.play = [{ who: a, do: "enter", says: "Knock knock!" }, { who: b, do: "talk", says: "Who's there?" }]; return r;
}
// A new puppet stands where it covers the others least, and gets something to say.
export const LATE = "Hello! Am I late?"; // what a new puppet says until you write something
export function join(recipe, puppet, says = LATE) {
  if (inShow(recipe, puppet.name) || recipe.puppets.length >= MOST.puppets || recipe.play.length >= MOST.beats) return null;
  const r = copy(recipe), p = copy(puppet); r.puppets.push(p); r.play.push({ who: p.name, do: "enter", says }); const show = build(parseRecipe(r)).puppets, me = show.at(-1), rest = show.slice(0, -1), half = STAGE[0] / 2; let best = null;
  for (let x = -15; x <= 15; x++) {
    const a = x + me.box[0], b = x + me.box[2]; let bad = Math.max(0, -half - a) + Math.max(0, b - half); for (const q of rest) bad += Math.max(0, Math.min(b, q.x + q.box[2]) - Math.max(a, q.x + q.box[0]));
    bad += Math.abs(x - p.x) * 0.02; if (!best || bad < best.bad) best = { x, bad };
  }
  p.x = best.x; return r;
}
export function leave(recipe, name) {
  if (recipe.puppets.length < 2) return null; const r = copy(recipe); r.puppets = r.puppets.filter((p) => !same(p.name, name)); r.play = r.play.filter((s) => !same(s.who, name));
  if (r.play.length) delete r.play[0].with; if (!r.play.some((s) => s.says)) r.play.push({ who: r.puppets[0].name, do: "talk", says: "Where did everybody go?" }); return r;
}
// What one step looks like after a change. A new move or a new puppet forgets where the old one was going.
export function edit(recipe, i, { who, says, act }) {
  const r = copy(recipe), s = r.play[i]; if (!s) return null;
  if (says !== undefined) { const t = says.replace(/\s+/g, " ").trim(); if (t) s.says = t; else delete s.says; }
  if (who !== undefined && who !== s.who) { s.who = who; delete s.to; }
  if (act !== undefined) { const { sound, crowd } = ACTS[act]; s.do = act; for (const k of ["to", "sound", "crowd", "with"]) delete s[k]; if (sound) s.sound = sound; if (crowd) s.crowd = crowd;
    if (act === "loom") { const rest = r.puppets.filter((p) => p.name !== s.who); if (rest.length) { const me = build(parseRecipe(r)).puppets.find((p) => p.name === s.who), room = Math.max(4, Math.min(12, STAGE[0] / 2 + 2 - (me.width * giant(me)) / 2)); s.to = [Math.round(rest.reduce((t, p) => t + p.x, 0) > 0 ? -room : room)]; } } } // a giant keeps away from the others
  return r;
}
// The next line goes to somebody else, because two puppets who talk in turn are already a play.
export function addLine(recipe, after) {
  if (recipe.play.length >= MOST.beats) return null; const r = copy(recipe), names = r.puppets.map((p) => p.name), at = names.findIndex((n) => same(n, r.play[after]?.who ?? "")); r.play.splice(after + 1, 0, { who: names[(at + 1) % names.length], do: "talk", says: "..." }); if (r.play[after + 2]) delete r.play[after + 2].with; return r;
}
export function dropLine(recipe, i) { if (recipe.play.filter((s, j) => s.says && j !== i).length < 1) return null; const r = copy(recipe); r.play.splice(i, 1); if (r.play[i]) delete r.play[i].with; return r; }
export const titled = (r) => { const n = r.puppets.map((p) => p.name.replace(/^the /i, "")), big = (s) => s[0].toUpperCase() + s.slice(1); return (n.length === 1 ? `The ${big(n[0])} Show` : `The ${n.slice(0, -1).map(big).join(", the ")} and the ${big(n.at(-1))}`).slice(0, 44); };
