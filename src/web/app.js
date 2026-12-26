import { parseRecipe, RecipeError, plain } from "../core/recipe.js";
import { judge } from "../core/report.js";
import { allPages } from "../core/sheets.js";
import { Company } from "../core/body.js";
import { GIANT, STAGE, poseAt } from "../core/play.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { Theatre, SLAB } from "./scene.js";
import { awake, band, crowd, deed, effect, isMuted, mute, say, tape, wake, whee } from "./sound.js";
import { copyNow, send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";
import { bench } from "./bench.js";
import { starsOf } from "../core/make.js";

const $ = (id) => document.getElementById(id), canvas = $("stage"), brush = canvas.getContext("2d"), online = location.protocol.startsWith("http"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STARS = { cat: "🐈", owl: "🦉", boot: "🥾", knight: "🤺", monster: "👹", skeleton: "💀", snail: "🐌", "T. rex": "🦖", bird: "🐦", octopus: "🐙", granny: "👵", sweater: "🧶", flamingo: "🦩", hippo: "🦛" };
const theatre = new Theatre(calm), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let current = null, report = null, company = null, problems = [], failed = null, link = "", film = null, on = null, open = 0, held = null, last = null, free = new Map(), told = 0, making = false, was = null, gift = false, guest = false;

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3400); }
const copy = async (value, done) => toast((await copyNow(value)) ? done : "Your browser didn't allow copying."), kept = shelfOf("shadowpin");
function trouble(title, list, { fixable = true } = {}) { const again = /^That isn/.test(title); if (again) list = ["This looks like ordinary chat. If your AI asked you something, answer it there first. Then copy its whole answer and paste it here. If it only chatted, send my request again."]; $("fix").textContent = again ? "Copy my request again" : "Copy a fix request for my AI"; $("fix").dataset.again = again ? "1" : "";
  problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title;
  $("trouble").querySelector("ul").replaceChildren(...list.map((p) => Object.assign(document.createElement("li"), { textContent: p })));
}

// A performance: the company follows the play, and every cue makes its sound when its moment comes.
function performance_(who, stage, music = band(current.music, current.name), only = null) {
  const { play } = report, cues = only ? play.cues.filter((c) => c.t >= only.t0 - 0.02 && c.t < only.t1) : play.cues.slice(), end = only ? only.t1 + 0.5 : play.long; who.rewind(); if (only) who.jump(only.t0); let line = null;
  return { over: false, get line() { return line && { ...line, grow: Math.min(1, (who.t - line.t) * 8, Math.max(0, (line.until - who.t) * 5)) }; }, get t() { return who.t; },
    step(dt) {
      who.step(dt); music.tick(); const t = who.t;
      while (cues.length && cues[0].t <= t) { const c = cues.shift(); if (c.kind === "say") { const d = who.dolls.find((q) => q.puppet.name === c.who), next = cues.find((q) => q.kind === "say"); say(c.text, c.long, c.voice, Math.max(1, d.big > 4 ? 1.6 : Math.min(1.6, d.big))); line = { who: c.who, text: c.text, t: c.t, until: Math.min(c.t + c.long + 0.9, next ? next.t : 1e9), doll: d }; if (stage === theatre) $("said").textContent = `${c.who}: ${c.text}`; } else if (c.kind === "deed") deed(c.act, c.long); else if (c.kind === "sound") effect(c.sound); else { crowd(c.crowd); stage.react(c.crowd); } }
      music.quiet(line && t < line.t + 2); if (line && t > line.until) line = null; if (t >= end) this.over = true;
    } };
}
const talkOf = (p) => { const l = p?.line; return l && { text: l.text, grow: l.grow, at: clamp(l.doll.base.x, -16, 16) }; };
function start() { release(); free.clear(); $("big").setAttribute("aria-pressed", "false"); on = performance_(company, theatre); open = 0; if (awake()) effect("curtain"); label(); }
// Plays a single step, for somebody who is writing it.
function act(i) { const b = report.play.beats.find((q) => q.i === i); if (!b) return; wake(); release(); free.clear(); on = performance_(company, theatre, awake() ? band(current.music, current.name) : { tick() {}, quiet() {} }, b); open = 1; label(); }
function stop() { if (!on) return; on = null; $("said").textContent = ""; free.clear(); for (const d of company.dolls) roam(d); label(); }
function label() { $("go").textContent = gift ? "Start the show" : on ? (awake() || isMuted() ? "Stop" : "Play with sound") : "Play the show"; document.body.classList.toggle("onstage", !!on && $("go").textContent === "Stop"); document.body.classList.toggle("quiet", $("go").textContent === "Play with sound"); }
$("go").onclick = () => { if (film || !company) return; if (gift) { unwrap(); return; } const silent = !awake() && !isMuted(); wake(); if (on && !silent) { stop(); return; } start(); setTimeout(label, 120); };

// Free play. Every puppet stands where you left it, on its stick, until somebody grabs it.
function roam(d, drop = false) {
  const p = d.puppet, most = Math.max(Math.abs(p.x), Math.min(14, 18 - p.width * 0.4)), x = clamp(d.base.x, -most, most), flip = d.flip < 0 ? -1 : 1; let f = free.get(d); if (!f) free.set(d, (f = {}));
  Object.assign(f, { x, y: d.base.y, vy: 0, tilt: d.base.tilt, big: Math.min(d.big, GIANT), flip, home: p.up, wantBig: f.wantBig ?? (d.big > 1.6 && d.big < 5 ? GIANT : 1), drop }); return f;
}
function roaming(d, dt) {
  const f = free.get(d) ?? roam(d), t = theatre.time, i = company.dolls.indexOf(d); f.big += (f.wantBig - f.big) * (1 - Math.exp(-dt * 3.2)); f.tilt += (Math.round(f.tilt / 360) * 360 - f.tilt) * (1 - Math.exp(-dt * 7));
  if (f.y > f.home + 0.01 && f.drop) { f.vy -= 95 * dt; f.y += f.vy * dt; if (f.y <= f.home) { f.y = f.home; if (f.vy < -14) { effect("thud"); f.vy *= -0.34; } else { f.vy = 0; f.drop = false; } } } else f.y += (f.home - f.y) * (1 - Math.exp(-dt * 5));
  const s = calm ? 0 : 1; return { x: f.x + Math.sin(t * 0.8 + i * 2) * 0.22 * s, y: f.y + Math.abs(Math.sin(t * 1.5 + i)) * 0.22 * s, tilt: f.tilt + Math.sin(t * 1.1 + i * 1.3) * 1.5 * s, flip: f.flip, big: f.big, up: 0.35 * Math.sin(t * 1.3 + i * 2.1) * s, jaw: 0 };
}
function find(px, py, reach) { // the puppet under a finger, and which of its parts
  const [X, Y] = theatre.spot(px, py); let best = null; if (Math.abs(X) > STAGE[0] / 2 + 1 || Y < -2 || Y > STAGE[1] + 1) return null;
  for (const d of company.dolls) { if (d.big > 5) continue; const u = d.base.x + (X - d.base.x) / (d.big * d.flip || 1), v = Y / d.big; for (const b of d.bodies) { const c = Math.cos(-b.a), s = Math.sin(-b.a), dx = u - b.x, dy = v - b.y, at = [dx * c - dy * s, dx * s + dy * c], far = b.part.near(at[0] + b.part.com[0], at[1] + b.part.com[1]) * d.big; if (far < reach && (!best || far < best.far - 0.02)) best = { d, b, at, far }; } }
  return best;
}
const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function aim() { if (!held) return; const { d } = held, [X, Y] = theatre.spot(...held.now); d.held.x = held.bx + (X - held.bx) / (d.big * d.flip); d.held.y = Math.max(-1, Y / d.big); }
function release() {
  if (!held) return; const { d } = held; held = null; d.held = null; const root = d.root, tilt = (-root.a * 180) / Math.PI, c = Math.cos(root.a), s = Math.sin(root.a), o = root.part.com; d.base = { x: root.x - (o[0] * c - o[1] * s), y: root.y - (o[0] * s + o[1] * c), tilt }; // where the ground point of the drawing is now
  const turned = Math.round(tilt / 360) * 360, lean = tilt - turned; d.base.x += Math.sin((lean * Math.PI) / 180) * d.puppet.com[1] * 0.9; d.base.y = Math.max(0, d.base.y); const keep = free.get(d); roam(d, true); free.get(d).wantBig = keep?.wantBig ?? 1; canvas.classList.remove("grabbing");
}
canvas.addEventListener("pointerdown", (e) => {
  if (gift) { e.preventDefault(); unwrap(); return; } if (film || !company || held) return; const p = spot(e), hit = find(...p, e.pointerType === "touch" ? 1.3 : 0.5); if (!hit) return; e.preventDefault(); const first = !awake(); wake(); if (on) stop(); label();
  const { d, b, at } = hit; if (!free.has(d)) roam(d); d.flip = free.get(d).flip; held = { d, id: e.pointerId, now: p, was: p, bx: d.base.x, speed: 0, quiet: first ? 0.3 : 0 }; d.held = { part: b.part, at, x: 0, y: 0 }; last = d; aim(); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
  canvas.classList.add("grabbing"); whee(d.puppet.voice, 0.3, d.big); $("big").setAttribute("aria-pressed", String(free.get(d).wantBig > 1.6)); told = 2;
});
canvas.addEventListener("pointermove", (e) => { const p = spot(e); if (held?.id === e.pointerId) { held.now = p; return; } if (e.pointerType !== "touch" && company && !film) canvas.style.cursor = find(...p, 0.4) ? "grab" : ""; });
for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(t, (e) => { if (held?.id === e.pointerId) release(); });
canvas.addEventListener("touchstart", (e) => { if (held && e.cancelable) e.preventDefault(); }, { passive: false }); canvas.addEventListener("touchmove", (e) => { if (held && e.cancelable) e.preventDefault(); }, { passive: false }); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("wheel", (e) => { if (on || film || innerWidth <= 820) return; const hit = held ?? find(...spot(e), 0.5); if (!hit) return; e.preventDefault(); const f = free.get(hit.d) ?? roam(hit.d); f.wantBig = clamp(f.wantBig * Math.exp(-e.deltaY * 0.0016), 1, 3.2); last = hit.d; }, { passive: false });
$("big").onclick = () => { if (film || !company) return; wake(); if (on) stop(); label(); const d = last && company.dolls.includes(last) ? last : company.dolls.at(-1); last = d; const f = free.get(d) ?? roam(d), huge = f.wantBig < 1.6; f.wantBig = huge ? GIANT : 1; $("big").setAttribute("aria-pressed", String(huge)); effect(huge ? "rumble" : "slide"); toast(huge ? `The ${d.puppet.name} moves close to the lamp. Now drag it around.` : `The ${d.puppet.name} is back at the sheet.`); };
// With the keyboard: arrows push the last puppet around, and the space bar makes it jump.
canvas.addEventListener("keydown", (e) => { if (film || !company || !["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(e.key)) return; e.preventDefault(); wake(); if (on) stop(); const d = last && company.dolls.includes(last) ? last : company.dolls[0]; last = d; const f = free.get(d) ?? roam(d); if (e.key === "ArrowLeft") f.x = Math.max(-15, f.x - 1.6); else if (e.key === "ArrowRight") f.x = Math.min(15, f.x + 1.6); else if (f.y < f.home + 0.5) { f.y = f.home + 0.05; f.vy = 34; f.drop = true; effect("boing"); } });

let before = 0;
function tick(now) { requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - before) / 1000 || 0); before = now; if (!film && (canvas.clientWidth < 170 || canvas.clientHeight < 230)) return; // no room to draw, such as while it prints
  if (film) film.tick(dt);
  else if (company) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight; if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    theatre.step(dt); open += ((gift ? 0 : 1) - open) * (1 - Math.exp(-dt * 3.4));
    if (on) { on.step(dt); if (on.over) { stop(); } }
    else {
      aim(); for (const d of company.dolls) { if (held?.d === d) { const f = free.get(d); f.big += (f.wantBig - f.big) * (1 - Math.exp(-dt * 3.2)); d.step(dt, { x: d.base.x, y: d.base.y, tilt: d.base.tilt, flip: d.flip, big: f.big, up: 0, jaw: 0 }, false); held.speed += (d.jolt - held.speed) * Math.min(1, dt * 7); held.quiet -= dt; if (held.speed > 7 && held.quiet <= 0) { whee(d.puppet.voice, held.speed / 26, d.big); held.quiet = 0.24; if (held.speed > 19) theatre.react("laugh"); } } else d.step(dt, roaming(d, dt)); }
    }
    const wide = innerWidth > 820, flat = wide && innerHeight <= 540, left = wide && !guest ? 372 : 0, w = $("words"), top = w.offsetTop + w.offsetHeight + (wide ? H * 0.045 : 24), low = flat && !making ? H - 52 : $("controls").offsetTop - (wide ? 10 : making ? 2 : 22);
    theatre.fit(W, H, dpr, [left + (wide ? 24 : 4), top, W - (flat ? 170 : wide ? 24 : 4), low], { heads: wide ? 0.2 : 0.3, foot: flat ? H - 4 : $("controls").offsetTop + (wide ? 74 : 14) });
    theatre.draw(brush, { dolls: company.dolls, talk: on ? talkOf(on) : told > 1 || gift || making ? null : { text: "Grab a puppet and shake it!", at: 0, hint: true }, open, held: held?.now });
  }
}

function openRecipe(input, { key = null, shared = false } = {}) {
  let recipe, r;
  try { recipe = parseRecipe(input); r = judge(recipe); } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble(typeof input === "string" && !/\{\s*["\u201c\u201d]/.test(input) ? "That isn't a show yet" : "Your AI slipped up. Send it this:", e instanceof RecipeError ? e.problems : ["shadowpin couldn't read this. Ask your AI for simpler puppets."], { fixable: !shared }); return false;
  }
  release(); on = null; failed = null; current = recipe; report = r; company = new Company(r.show, r.play); last = null; free.clear(); theatre.load(r.show);
  for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); trouble(r.works ? "" : "Almost. Send your AI this:", r.problems);
  dress();
  gift = shared && r.works; visit(gift); if (key?.startsWith("mine")) $("yours").textContent = "Edit"; $("gifted").lastChild.textContent = recipe.name; $("send").hidden = true; document.body.classList.toggle("gift", gift); makeLink(); if (gift) { open = 0; for (const d of company.dolls) roam(d); label(); } else start(); return true;
}
function dress() {
  const recipe = current, r = report;
  $("title").textContent = recipe.name; $("line").textContent = recipe.line; document.title = `${recipe.name}, a shadowpin play`; canvas.setAttribute("aria-label", `A shadow theatre with ${recipe.puppets.map((p) => p.name).join(", ")}. Drag a puppet, or use the arrow keys and the space bar.`);
  $("facts").textContent = r.works ? `${r.pieces} pieces and ${r.pins} ${r.pins === 1 ? "pin" : "pins"}. Every joint lines up and holds.` : "Fix the puppets first, then print them."; $("print").disabled = $("film").disabled = !r.works;
}
// A friend who opens a link sees a closed curtain and nothing else. The rest of the page comes back when they make one.
function visit(on) { guest = on; document.body.classList.toggle("guest", on); $("yours").textContent = on ? "Make one like this" : "Make your own"; }
function unwrap() { gift = false; document.body.classList.remove("gift"); wake(); start(); setTimeout(label, 120); }
// Making a show by hand.
const tidyFace = (n) => STARS[n] ?? "🎭", maker = bench({ box: $("bench"), stars: starsOf(Object.values(EXAMPLES)), face: tidyFace, say: toast, act, hint: (t) => { $("what").textContent = t; }, show(next) {
  let recipe, r; try { recipe = parseRecipe(next); r = judge(recipe); } catch (e) { return e instanceof RecipeError ? e.problems[0] : "That doesn't work on this stage."; } if (!r.works) return /seconds/.test(r.problems[0]) ? "That makes the show too long. Take out a line, or write a shorter one." : "That doesn't work on this stage.";
  release(); on = null; const same = JSON.stringify(recipe.puppets) === JSON.stringify(current.puppets) && recipe.light === current.light; current = recipe; report = r; if (same) company.play = r.play; else { company = new Company(r.show, r.play); theatre.load(r.show); } last = null; free.clear(); for (const d of company.dolls) if (!same) roam(d); trouble("", []); dress(); makeLink(); label(); return "";
} }), WHAT = $("what").textContent;
function make(on) { making = on; document.body.classList.toggle("making", on); if (on) { $("send").hidden = true; visit(false); } else { $("what").textContent = WHAT; $("yours").textContent = "Edit"; } }
$("yours").onclick = () => { if (film || !company) return; wake(); if (problems.length) { toast("This show needs a fix first. See step 2."); return; } if (on) stop(); release(); told = 2; const key = $("shelf").querySelector("[aria-current=true]")?.dataset.key ?? null; was = { recipe: plain(current), key }; make(true); maker.start(plain(current), !!key?.startsWith("mine")); if (innerWidth <= 820) scrollTo({ top: 0 }); };
$("done").onclick = () => { const r = maker.done(); make(false); if (!r) { openRecipe(was.recipe, { key: was.key }); $("yours").textContent = was.key?.startsWith("mine") ? "Edit" : "Make your own"; return; } { kept.keep({ name: current.name, text: JSON.stringify(plain(current)) }); history.replaceState(null, "", location.pathname + location.search); showMine("mine0"); $("send").hidden = false; } start(); };
$("yours2").onclick = () => $("yours").onclick();

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Our dog Biscuit steals a sausage from a very serious wizard", change: "Make the knight a chicken, with a funnier ending" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
const travel = chatTrip({ shelf: kept, say: toast, request: () => mode() === "change" && current ? changePrompt($("wish").value, plain(current)) : chatPrompt($("wish").value), answer: async (t) => { $("answer").value = t; await readAnswer(); if (!$("trouble").hidden) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave($("fix").dataset.again ? chatPrompt($("wish").value) : fixPrompt(problems, failed ?? plain(current)));
let typing;
function readAnswer() {
  if (film) return; if (!$("answer").value.trim()) { failed = null; trouble("", []); return; }
  if (travel.own($("answer").value)) return;
  if (openRecipe($("answer").value)) { travel.home(!problems.length); if (!problems.length) { kept.keep({ name: String(current?.name ?? current?.recipe?.name ?? document.title), text: $("answer").value }); showMine("mine0"); } history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 820) scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); toast(problems.length ? "Almost. Copy the fix request for your AI." : "Curtain up!"); }
}
$("answer").addEventListener("paste", () => { wake(); setTimeout(readAnswer); });
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON;
$("sound").onclick = () => { const m = !isMuted(); wake(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); setTimeout(label, 120); };
$("print").onclick = () => { if (film || !report?.works) return; $("paper").innerHTML = allPages(report.show, report.play).join(""); print(); };

// Films the play in a square, with sound, right here in the browser.
const kind = typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
if (!kind || !canvas.captureStream) $("film").hidden = true;
const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "play";
function save(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
function caption(x, text, y, size, color, font = SLAB) { x.textAlign = "center"; x.textBaseline = "alphabetic"; let s = size; do x.font = `700 ${s}px ${font}`; while (x.measureText(text).width > 1010 && --s > 20); x.fillStyle = color; x.fillText(text, 540, y); }
$("film").onclick = () => {
  if (film) { film.cancel(); return; } if (!report?.works) return; stop(); release(); wake();
  const c = document.createElement("canvas"); c.width = c.height = 1080; const x = c.getContext("2d"), sound = tape(), chunks = [], recipe = current, house = new Theatre(false), cast = new Company(report.show, report.play); house.load(report.show);
  const rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 8e6 }); let dropped = false, act = null, rolled = 0; const long = report.play.long + 0.6;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => { film = null; sound.stop(); $("film").textContent = "Save a video"; document.body.classList.remove("filming"); company = new Company(report.show, report.play); last = null; free.clear(); for (const d of company.dolls) { d.place({ ...poseAt(report.play.tracks.get(d.puppet.name), 1e6), big: 1 }); roam(d); } label(); if (dropped) return; save(URL.createObjectURL(new Blob(chunks, { type: kind.split(";")[0] })), `${slug(recipe.name)}.${kind.includes("mp4") ? "mp4" : "webm"}`); toast("Your video is saved."); };
  film = {
    cancel() { dropped = true; if (rec.state !== "inactive") rec.stop(); toast("Filming stopped."); },
    tick(dt) {
      if (!act) { act = performance_(cast, house); effect("curtain"); rec.start(500); }
      rolled += dt; act.step(dt); house.step(dt); const lift = clamp((rolled - report.play.last - 0.25) * 3, 0, 1);
      house.fit(1080, 1080, 1, [14, 160, 1066, 940], { heads: 0.2, foot: 1040 }); house.draw(x, { dolls: cast.dolls, talk: lift ? null : talkOf(act), open: 0.55 + 0.45 * Math.min(1, rolled * 1.4) });
      if (lift < 1) caption(x, recipe.name, 92, 66, "#fff1d2"); if (lift) { const y = -140 * (1 - lift); x.fillStyle = "#ffb84a"; x.fillRect(0, y, 1080, 140); caption(x, "Ask any AI for yours,", y + 60, 46, "#241004"); caption(x, "then print the paper puppets: shadowpin", y + 116, 46, "#241004"); }
      $("film").textContent = `Stop filming (${Math.ceil(Math.max(0, long - rolled))} s)`; if (rolled >= long && rec.state === "recording") rec.stop();
      const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } brush.setTransform(1, 0, 0, 1, 0, 0); brush.fillStyle = "#061417"; brush.fillRect(0, 0, W, H); const left = innerWidth > 820 ? 372 * dpr : 0, s = Math.min(W - left - 20, H - 40); brush.drawImage(c, left + (W - left - s) / 2, (H - s) / 2, s, s);
    },
  };
  document.body.classList.add("filming"); if (innerWidth <= 820) scrollTo({ top: 0 }); toast("Filming. Keep this page open.");
};

// A link holds the whole recipe after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 150000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as a play opens, because Safari only allows copying right at the click.
function makeLink() { const r = current; link = ""; if (online) pack(plain(r)).then((z) => { if (r === current) link = `${location.origin}${location.pathname}#play=${z}`; }, () => {}); }
if (!online) $("share").textContent = "Copy to share";
const share = (say) => { if (link) send({ title: document.title, url: link, copied: "Link copied. Send it to someone who loves a show.", say }); else if (current) send({ title: document.title, text: JSON.stringify(plain(current)), copied: "Copied. Your friend can paste it into step 2.", say }); };
$("share").onclick = () => share(toast);
// "Send it" answers on the button itself, so no message covers the card or the show.
$("send").onclick = () => share((m) => { const b = $("send"); if (!m.startsWith("Link copied")) { toast(m); return; } b.textContent = "Link copied"; clearTimeout(share.timer); share.timer = setTimeout(() => { b.textContent = "Send it"; }, 3000); });
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new show."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#play=")) return false; const m = location.hash.match(/^#play=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 40000) throw new Error("too long"); return openRecipe(JSON.parse(await unpack(m[1])), { shared: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

const FACES = { monster: "👹", pizza: "💀", rex: "🦖", cat: "🐈", sweater: "🐙", yoga: "🦩" };
// Your own come first. They are kept in this browser only.
function showMine(now = "") {
  $("shelf").querySelectorAll("[data-mine]").forEach((b) => b.remove()); $("forget").hidden = !kept.list().length && !kept.wish;
  const at = $("shelf").querySelector("button:not(#begin)"); if (now) for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", "false");
  kept.list().filter((o) => typeof o.text === "string" && typeof o.name === "string").forEach((o, i) => {
    const b = document.createElement("button"); b.dataset.key = b.dataset.mine = `mine${i}`; b.title = o.name; b.setAttribute("aria-label", o.name); b.append(Object.assign(document.createElement("span"), { textContent: "⭐" })); b.append(false ? o.name : Object.assign(document.createElement("small"), { textContent: o.name }));
    b.setAttribute("aria-current", String(b.dataset.key === now)); b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; openRecipe(o.text, { key: b.dataset.key }); scrollTo({ top: 0 }); }; $("shelf").insertBefore(b, at);
  });
}
$("forget").onclick = () => { const mid = making; if (mid) { maker.done(); make(false); $("yours").textContent = "Make your own"; } kept.clear(); $("wish").value = ""; travel.home(); showMine(); travel.clean(mid); toast("Forgotten. Nothing of yours is kept here now."); };
for (const [key, r] of Object.entries(EXAMPLES)) {
  const b = document.createElement("button"); b.dataset.key = key; b.setAttribute("aria-label", r.name); b.title = r.name; b.textContent = FACES[key];
  b.onclick = () => { if (film) return; wake(); history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; openRecipe(r, { key }); setTimeout(label, 120); if (innerWidth <= 820) scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); }; $("shelf").append(b);
}
// On a phone the row ends with the way to brand new puppets.
{ const b = document.createElement("button"); b.id = "begin"; b.setAttribute("aria-label", "Ask an AI"); b.append(Object.assign(document.createElement("span"), { textContent: "+" }), Object.assign(document.createElement("small"), { textContent: "Ask an AI" })); b.onclick = () => { $("wish").scrollIntoView({ block: "center" }); $("wish").focus({ preventScroll: true }); }; $("shelf").prepend(b); }
showMine();
const given = $("play-recipe"); // set when an AI agent saved this page with a play inside
if (!(await fromLink())) { const broken = location.hash.startsWith("#play="), [key, r] = Object.entries(EXAMPLES)[0]; if (!(given && openRecipe(given.textContent))) openRecipe(r, { key }); if (broken) brokenLink(); }
requestAnimationFrame(tick);
window.shadowpin = { theatre, get company() { return company; }, get on() { return on; }, get held() { return held; }, get report() { return report; } };
