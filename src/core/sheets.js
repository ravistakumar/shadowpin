// Everything that gets printed: how to make it, the pieces in real size, the theatre, and the play to read aloud.
import { AREA, pack, quarterTurn } from "./pack.js";
import { bounds } from "./shapes.js";
import { HOLE } from "./puppet.js";
import { STAGE, LAMP, GIANT, away, direction } from "./play.js";
import { frame, atHome } from "./picture.js";
const INK = "#1b1a2e", RED = "#d3122e", STICK = "#0a6b72", TINT = ["#dfeceb", "#fbe3c0", "#e9def3", "#dcecd2", "#ececec"];
const f = (v) => String(Math.round(v * 1000) / 1000), d = (l) => `M${l.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z`;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const FONT = `font-family="'Avenir Next','Nunito Sans','Segoe UI',system-ui,sans-serif"`;
const words = (s, x, y, size, { color = INK, turn = 0, anchor = "middle", weight = 700 } = {}) => `<text transform="translate(${f(x)} ${f(y)}) scale(1 -1) rotate(${f(turn)})" font-size="${f(size)}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${esc(s)}</text>`;
const line = (l, color, w, dash = "") => `<path d="M${l.map((p) => p.map(f).join(" ")).join("L")}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash && ` stroke-dasharray="${dash}"`}/>`;
const cross = ([x, y], color) => line([[x - 0.12, y - 0.12], [x + 0.12, y + 0.12]], color, 0.05) + line([[x - 0.12, y + 0.12], [x + 0.12, y - 0.12]], color, 0.05);

// Where a name fits inside a piece, as big as possible.
function room(p, avoid) {
  const text = p.name, ok = (x, y) => !avoid.some((a) => Math.hypot(a[0] - x, a[1] - y) < a[2]);
  const q = p.part ?? p.thing, deep = (x, y) => q.dark(x, y) && q.deepAt(x, y) > 0.12, b = bounds(p.loop);
  for (const size of [0.5, 0.42, 0.34, 0.28]) for (const turn of [0, 90, 60, -60, 30, -30]) {
    const w = text.length * size * 0.56 + 0.1, a = (-turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); let best = null;
    for (let y = b[1]; y < b[3]; y += 0.2) for (let x = b[0]; x < b[2]; x += 0.2) {
      if (!deep(x, y) || !ok(x, y)) continue; let fits = true; const n = Math.max(2, Math.ceil(w / 0.25)); for (let i = 0; i <= n && fits; i++) for (const v of [-0.5, 0, 0.5]) { const u = (i / n - 0.5) * w, h = v * size * 0.85, X = x + u * c - h * s, Y = y + u * s + h * c; if (!deep(X, Y) || !ok(X, Y)) { fits = false; break; } }
      if (fits) { const m = q.deepAt(x, y); if (!best || m > best.m) best = { m, x, y }; }
    }
    if (best) return { x: best.x + Math.sin(a) * size * 0.35, y: best.y - Math.cos(a) * size * 0.35, size, turn };
  }
  return null;
}
const HATCH = `<defs><pattern id="cut" width=".32" height=".32" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".32" height=".32" fill="#fff"/><path d="M0 0V.32" stroke="${RED}" stroke-width=".13"/></pattern></defs>`;
function windowMark(w) {
  const x = (w.box[0] + w.box[2]) / 2, y = (w.box[1] + w.box[3]) / 2;
  if (w.how === "punch") return `<path d="${d(w.loop)}" fill="#fff" stroke="${RED}" stroke-width=".05"/><circle cx="${f(x)}" cy="${f(y)}" r=".08" fill="${RED}"/>`;
  return `<path d="${d(w.loop)}" fill="${w.color ?? "url(#cut)"}"${w.color ? ' fill-opacity=".45"' : ""}/>${w.color ? `<path d="${d(w.loop)}" fill="url(#cut)" fill-opacity=".55"/>` : ""}<path d="${d(w.loop)}" fill="none" stroke="${RED}" stroke-width=".05"/>`;
}
function pinMark(q, o) { // a hole and its letter, where there is most card
  const [x, y] = o.pin; let best = null; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, u = x + 0.44 * Math.cos(a), v = y + 0.44 * Math.sin(a), m = Math.min(q.deepAt(u, v), 0.6) + (Math.sin(a) > -0.2 ? 0.02 : 0); if (!best || m > best.m) best = { m, u, v }; }
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${HOLE}" fill="#fff" stroke="${INK}" stroke-width=".045"/><circle cx="${f(x)}" cy="${f(y)}" r=".03" fill="${INK}"/>${words(o.letter, best.u, best.v - 0.14, 0.4, { weight: 800 })}`;
}
const pinsOf = (p, q) => p.parts.filter((o) => o.pin && (o === q || o.on === q.i)).filter((o, i, l) => l.findIndex((z) => z.letter === o.letter) === i);
function pieceSvg(p) {
  const q = p.part, own = p.owner, pins = q ? pinsOf(own, q) : [], sticks = own ? own.sticks.filter((s) => s.part === q) : [], stops = own ? own.parts.filter((o) => o.stop && (o === q || o.on === q.i)) : [];
  const marks = sticks.map((s) => (s.main ? line(s.tape, STICK, 0.3, "0.01 .42") : `<circle cx="${f(s.at[0])}" cy="${f(s.at[1])}" r=".2" fill="none" stroke="${STICK}" stroke-width=".07" stroke-dasharray=".1 .1"/>`)).join("");
  const ends = stops.map((o) => cross(o === q ? o.stop.to : o.stop.from, "#8a5a00")).join("");
  const avoid = [...pins.map((o) => [...o.pin, 0.8]), ...sticks.flatMap((s) => (s.main ? Array.from({ length: 9 }, (_, i) => [s.tape[0][0], s.tape[0][1] + ((s.tape[1][1] - s.tape[0][1]) * i) / 8, 0.3]) : [[...s.at, 0.4]])), ...stops.map((o) => [...(o === q ? o.stop.to : o.stop.from), 0.25])], at = room(p, avoid) ?? room(p, pins.map((o) => [...o.pin, 0.6]));
  const name = at ? words(p.name, at.x, at.y, at.size, { turn: at.turn, weight: 600 }) : "";
  return `<path d="${d(p.loop)}" fill="${TINT[p.tint]}"/>${p.windows.map(windowMark).join("")}${marks}${ends}${name}${pins.map((o) => pinMark(q, o)).join("")}<path d="${d(p.loop)}" fill="none" stroke="${INK}" stroke-width=".045" stroke-linejoin="round"/>`;
}
const svg = (w, h, body, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}cm" height="${f(h)}cm" ${FONT} ${extra}>${body}</svg>`;
const KEY = `<div class="key"><span>${svg(1.1, 0.5, line([[0.1, 0.25], [1, 0.25]], INK, 0.05))} cut with scissors</span><span>${svg(0.7, 0.5, `${HATCH}<rect x=".05" y=".03" width=".6" height=".44" fill="url(#cut)" stroke="${RED}" stroke-width=".05"/>`)} window: a grown-up cuts it with a craft knife, or leave it closed</span><span>${svg(0.5, 0.5, `<circle cx=".25" cy=".25" r=".2" fill="#fff" stroke="${RED}" stroke-width=".05"/><circle cx=".25" cy=".25" r=".08" fill="${RED}"/>`)} window for a hole punch</span><span>${svg(0.5, 0.5, `<circle cx=".25" cy=".25" r=".15" fill="#fff" stroke="${INK}" stroke-width=".045"/><circle cx=".25" cy=".25" r=".03" fill="${INK}"/>`)} hole for a pin</span><span>${svg(1.2, 0.5, line([[0.2, 0.25], [1.1, 0.25]], STICK, 0.3, "0.01 .42"))} tape the main stick behind this</span><span>${svg(0.5, 0.5, `<circle cx=".25" cy=".25" r=".2" fill="none" stroke="${STICK}" stroke-width=".07" stroke-dasharray=".1 .1"/>`)} tape a thin stick behind this</span><span>${svg(0.4, 0.5, cross([0.2, 0.25], "#8a5a00"))} stop thread</span></div>`;
// Pieces start at the top of the page.
const top = (items) => Math.max(...items.map((it) => it.y + Math.max(...it.piece.loop.map((p) => quarterTurn(p, it.quarter)[1])))) + 0.1;
export function piecePages(show, pages = pack(show)) {
  return pages.map((items, i) => `<div class="pieces">${svg(AREA[0], AREA[1], `${HATCH}<g transform="translate(0 ${f(top(items))}) scale(1 -1)">${items.map((it) => `<g transform="translate(${f(it.x)} ${f(it.y)}) rotate(${it.quarter * 90})">${pieceSvg(it.piece)}</g>`).join("")}</g>`)}${KEY}<p class="foot"><span>Pieces, page ${i + 1} of ${pages.length}. Print at 100%.</span><span>shadowpin</span></p></div>`);
}

// From back to front: what is pinned behind a part, the part itself, then what is pinned in front.
export function layers(p) { const go = (q) => { const kids = p.parts.filter((o) => o.on === q.i); return [...kids.filter((o) => !o.front).flatMap(go), q, ...kids.filter((o) => o.front).flatMap(go)]; }; return go(p.root); }
function planOf(p, n, W = 8.6, H = 8.8) { // one puppet put together, with its letters and sticks
  const [a, b, c, e] = p.box, k = Math.min((W - 0.8) / (c - a), (H - 2) / (e - b)), X = (W - (c - a) * k) / 2 - a * k, at = ([x, y]) => [X + x * k, (y - b) * k + 1.5], part = (q) => `<path d="${[q.loop, ...q.windows.map((w) => w.loop)].map((l) => d(l.map(at))).join("")}" fill-rule="evenodd" fill="${TINT[n]}" stroke="${INK}" stroke-width=".045" stroke-linejoin="round"/>`;
  // Labels of sticks that stand close together move apart.
  const names = p.sticks.map((s) => ({ s, x: at(s.at)[0] })).sort((i, j) => i.x - j.x); for (let r = 0; r < 20; r++) for (let i = 1; i < names.length; i++) { const d = 1.25 - (names[i].x - names[i - 1].x); if (d > 0) { names[i].x += d / 2; names[i - 1].x -= d / 2; } }
  const over = Math.max(0, names[names.length - 1].x - (W - 0.65)), under = Math.max(0, 0.65 - names[0].x); for (const o of names) o.x += under - over;
  const sticks = p.sticks.map((s) => { const u = at(s.at); return line([u, [u[0], 0.45]], STICK, s.main ? 0.16 : 0.08, s.main ? "" : ".22 .16") + `<circle cx="${f(u[0])}" cy="${f(u[1])}" r=".11" fill="${STICK}"/>` + words(`${s.long} cm`, names.find((o) => o.s === s).x, 0.05, 0.33, { color: STICK, weight: 800 }); });
  const pins = p.parts.filter((q) => q.pin && !q.shared).map((q) => { const u = at(q.pin); return `<circle cx="${f(u[0])}" cy="${f(u[1])}" r=".27" fill="#fff" stroke="${INK}" stroke-width=".05"/>${words(q.letter, u[0], u[1] - 0.13, 0.36, { weight: 800 })}`; });
  return svg(W, H, `<g transform="translate(0 ${H}) scale(1 -1)">${layers(p).map(part).join("")}${sticks.join("")}${pins.join("")}</g>`);
}
const HOW = { loose: "Swings by itself, so keep the pin loose.", tight: "Pinch the pin tight, so that it stays up.", stick: "Gets its own thin stick.", talk: "Gets a thin stick. Move it up and down to talk." };
export function castPages(show) {
  const one = (p, n) => { const pins = p.parts.filter((q) => q.pin); return `<article><h3>${esc(p.name)}</h3>${planOf(p, n)}<ul>${pins.map((q) => { const o = p.parts[q.on].name; return `<li><b>${q.letter}</b> ${esc(q.name)}, ${q.front ? "in front of" : "behind"} the ${esc(o)}. ${HOW[q.moves]}${q.stop ? ` <i>Stop thread: ${q.stop.long.toFixed(1)} cm.</i>` : ""}</li>`; }).join("")}${pins.length ? "" : "<li>One piece, no pins.</li>"}</ul></article>`; }, out = [];
  for (let i = 0; i < show.puppets.length; i += 2) out.push(`<div class="cast"><h2>${i ? "More puppets" : "Put the puppets together"}</h2><p>Put each letter on the same letter, one hole on top of the other. Thick green line: the main stick, at least this long. Dashed: a thin stick for a hand or a mouth. All sticks go on the back.</p><div class="two">${show.puppets.slice(i, i + 2).map((p, j) => one(p, i + j)).join("")}</div>${show.puppets.slice(i, i + 2).some((p) => p.parts.some((q) => q.stop)) ? `<p class="small"><b>Stop threads are extra.</b> They keep a limb from swinging too far. Find the small brown cross on each of the two parts. Tape a thread from one cross to the other, between the two parts, with the length from the list left free.</p>` : ""}</div>`);
  return out;
}
const scene = (show, w) => { const [sw, sh] = STAGE, k = w / sw; return svg(w, sh * k, `<g transform="translate(${f(w / 2)} ${f(sh * k)}) scale(${f(k)} ${f(-k)})">${frame(show, atHome(show)).map((s) => `<path d="${s.polys.map(d).join("")}" fill-rule="evenodd" fill="${s.color}"/>`).join("")}</g>`, 'style="overflow:hidden"'); };
const card = "#c9b8dd", card2 = "#f3c98b";
function jointSvg(kind) { // a pin seen from the side: two layers of card with something through both
  const layersSide = `<rect x=".3" y="1.28" width="3.1" height=".2" fill="${card}"/><rect x="1.6" y="1.52" width="3.1" height=".2" fill="${card2}"/>`;
  if (kind === "pin") return svg(5, 2.7, `${layersSide}<path d="M1.95 1.24A.6 .5 0 0 1 3.05 1.24Z" fill="#b98900"/><path d="M2.44 1.2V1.9Q2.4 2.02 1.5 2M2.56 1.2V1.9Q2.6 2.02 3.5 2" fill="none" stroke="#b98900" stroke-width=".11" stroke-linecap="round"/>`);
  return svg(5, 2.7, `${layersSide}<circle cx="2.5" cy="1.06" r=".24" fill="${RED}"/><circle cx="2.5" cy="1.96" r=".24" fill="${RED}"/><path d="M2.5 1V2M2.6 .95Q3 .5 3.4 .75M2.4 2.05Q2 2.5 1.6 2.25" fill="none" stroke="${RED}" stroke-width=".1" stroke-linecap="round"/>`);
}
export function startPage(show, pages) {
  const pins = new Set(show.puppets.flatMap((p) => p.parts.map((q) => q.letter).filter(Boolean))).size, sticks = show.puppets.flatMap((p) => p.sticks), thick = sticks.filter((s) => s.main), tissue = [...show.puppets.flatMap((p) => p.parts), ...show.scenery].some((q) => q.windows.some((w) => w.color));
  return `<div class="start"><div class="top"><div><h1>${esc(show.name)}</h1><p class="line">A shadow puppet play to cut out, pin together and perform.</p></div>${scene(show, 11.4)}</div>
<div class="two"><div><h3>You need</h3><ul><li>these pages, and stiff card to glue the pieces on (a cereal box is perfect)</li><li>scissors, a glue stick, tape, a sharp pencil and a lump of clay</li><li>a craft knife for a grown-up, if you want open windows</li><li>${pins} paper fasteners, or thick thread</li><li>${thick.length} wooden sticks, ${Math.max(...thick.map((s) => s.long))} cm or longer${sticks.length > thick.length ? `, and ${sticks.length - thick.length} thin ${sticks.length - thick.length === 1 ? "one" : "ones"}, ${Math.max(...sticks.filter((s) => !s.main).map((s) => s.long))} cm or longer, such as a skewer without the tip` : ""}</li>${tissue ? "<li>scraps of tissue paper or candy wrappers for the colored windows, if you like</li>" : ""}<li>a cardboard box, baking paper and an LED lamp</li></ul>
<h3>Check the size</h3><p>${svg(5.2, 0.6, line([[0.1, 0.3], [5.1, 0.3]], INK, 0.05) + line([[0.1, 0.1], [0.1, 0.5]], INK, 0.05) + line([[5.1, 0.1], [5.1, 0.5]], INK, 0.05))}<br>This line is 5 cm long. If yours is not, print again at 100%.</p></div>
<div><h3>Make a puppet</h3><ol><li>Glue the ${pages === 1 ? "page" : `${pages} pages`} with pieces on card. Let them dry flat.</li><li>Cut along the black lines. White card is fine: a shadow is always black.</li><li>Cut the windows, or leave them closed.</li><li>Push a sharp pencil through each pin hole, into a lump of clay.</li><li>Join the same letters. Two ways are shown below.</li><li>Tape the sticks on the back.</li></ol></div></div>
<div class="joints"><figure>${jointSvg("pin")}<figcaption><b>Paper fastener.</b> Push it through both holes and fold one leg up and one down, clear of the stick. Leave it a little loose.</figcaption></figure><figure>${jointSvg("knot")}<figcaption><b>Thread.</b> Make a fat knot, pull the thread through both holes, and make another fat knot close to the card.</figcaption></figure></div>
<p class="safe"><b>Careful.</b> Scissors are sharp. A craft knife is only for grown-ups, with something hard underneath. Snip the tips off skewers. Use a cool LED lamp, and never a candle near paper. Fasteners and small bits are not for children under 3.</p></div>`;
}
export function theatrePage(show) {
  const [w, h] = STAGE, box = `<path d="M.6 1.2L2.2 .3H12.6L11 1.2Z" fill="#b98a55"/><path d="M11 1.2L12.6 .3V6.6L11 7.8Z" fill="#94693a"/><path d="M.6 1.2H11V7.8H.6Z" fill="#cf9f66"/><rect x="1.9" y="2" width="7.8" height="5.2" fill="#ffe2a0" stroke="${INK}" stroke-width=".05"/><path d="M1.5 8.3h2.4v.45H1.5zM1.3 8.75h2.8v.45H1.3zM1.6 7.85h2.2v.45H1.6zM8 8.3h2.4v.45H8zM7.8 8.75h2.8v.45H7.8zM8.1 7.85h2.2v.45H8.1z" fill="#6f7fae" stroke="#fff" stroke-width=".05"/><g font-size=".42" font-weight="700" fill="${INK}"><text x="5.8" y="4.4" text-anchor="middle">baking paper</text><text x="5.8" y="5" text-anchor="middle">${w} x ${h} cm</text><text x="5.95" y="8.9" text-anchor="middle">books</text></g>`;
  const side = `<path d="M1.1 1.2V6.4" stroke="#e8a93a" stroke-width=".12"/><path d="M1.6 2.6V5" stroke="${INK}" stroke-width=".14"/><path d="M1.6 4.4V8" stroke="${STICK}" stroke-width=".09"/><path d="M1.2 8.4Q1.6 7.5 2.3 8L3.4 8.8" stroke="#d99a77" stroke-width=".42" fill="none" stroke-linecap="round"/><path d="M6.4 3.2L1.2 1.4V6.2Z" fill="#ffd36b" fill-opacity=".45"/><circle cx="6.5" cy="3.2" r=".3" fill="#ffb01f"/><path d="M6.5 3.5V8.6M5.8 8.7H7.2" stroke="${INK}" stroke-width=".12"/><circle cx=".2" cy="4.2" r=".001"/><path d="M1.1 9.35H6.5M1.1 9.2V9.5M6.5 9.2V9.5" stroke="${INK}" stroke-width=".04"/><g font-size=".4" font-weight="700" fill="${INK}"><text x="3.8" y="9.9" text-anchor="middle">about ${LAMP} cm</text><text x="6.4" y="2.7" text-anchor="middle">LED lamp</text><text x=".9" y=".9">sheet</text><text x="1.8" y="2.3">puppet</text></g>`;
  return `<div class="theatre"><h2>Build the theatre</h2><div class="two"><figure>${svg(13, 9.4, box, 'style="width:9cm;height:6.5cm"')}</figure><figure>${svg(7.6, 10.1, side, 'style="width:6.6cm;height:8.7cm"')}</figure></div>
<ol><li>Take a cardboard box about 45 cm wide. Cut a window of ${w} by ${h} cm in one big side. Cut away the side across from it, and the bottom.</li><li>Tape baking paper over the window from the inside, as tight as a drum.</li><li>Stand the box on two piles of books, about 20 cm high. The sticks come up from below, and your hands stay out of the picture.</li><li>Put an LED lamp about ${LAMP} cm behind the sheet, and make the room dark.</li><li>Hold a puppet flat against the sheet: its shadow is small and sharp. Move it ${Math.round(away(GIANT))} cm towards the lamp: its shadow gets ${GIANT} times as big, and soft.</li></ol>
${show.scenery.length ? `<h3>Put up the scenery</h3><div class="map">${scene(show, 9)}<ul>${show.scenery.map((s) => { const b = Math.max(0, s.up), x = s.x; return `<li><b>${esc(s.name)}</b>: ${Math.abs(x) < 0.6 ? "in the middle" : `${Math.abs(x).toFixed(0)} cm to the ${x < 0 ? "left" : "right"} of the middle`}, ${b < 0.5 ? "on the ground" : `${b.toFixed(0)} cm up`}.</li>`; }).join("")}</ul></div><p class="small">Fix each piece to the back of the baking paper with two small loops of tape. Left and right are as the audience sees them.</p>` : ""}</div>`;
}
export function scriptPage(show, play) {
  const cast = show.puppets.map((p) => `<b>${esc(p.name)}</b> (${{ low: "a deep voice", high: "a bright voice", squeaky: "a tiny squeaky voice", growly: "a growly voice", ghostly: "a wobbly ghost voice", old: "a creaky old voice" }[p.voice]})`).join(", ");
  const noise = { boing: "Boing!", crash: "Drop a pan lid: crash!", ding: "Tap a glass: ding!", trumpet: "Toot through your fist.", squeak: "Squeak!", pop: "Pop with your finger in your cheek.", thunder: "Shake a baking tray: thunder!", drumroll: "Drum on the table.", splat: "Clap once: splat!", rattle: "Shake a box of pasta.", honk: "Honk!" };
  return `<div class="script"><h2>${esc(show.name)}</h2><p>${show.line ? `<i>${esc(show.line)}</i> ` : ""}With ${cast}. Dark room, lamp on, everybody quiet.</p><table><tbody>${play.beats.map((b, i) => `<tr><td>${i + 1}</td><td><b>${esc(b.who)}</b>${b.says ? `<br><q>${esc(b.says)}</q>` : ""}</td><td>${b.with ? "At the same time: " : ""}${esc(direction(b, show))}${b.act !== "talk" && b.says && show.puppets.find((p) => p.name === b.who).sticks.some((s) => s.part.moves === "talk") ? ` Move the ${esc(show.puppets.find((p) => p.name === b.who).sticks.find((s) => s.part.moves === "talk").part.name)} up and down too.` : ""}${b.sound ? ` <i>${noise[b.sound]}</i>` : ""}</td></tr>`).join("")}</tbody></table><p>The end. Everybody comes back, takes a bow, and one puppet gets grabbed by the ear.</p></div>`;
}
export function allPages(show, play) { const packed = pack(show); return [startPage(show, packed.length), ...castPages(show), ...piecePages(show, packed), theatrePage(show), scriptPage(show, play)]; }
