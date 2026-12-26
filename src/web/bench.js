// "Make your own show": who is in it, what they say and do, the mood and the title. Every change is checked, and the line you touch is played at once.
import { fresh, LATE, ACTS, MOODS, inShow, join, leave, edit, addLine, dropLine, titled } from "../core/make.js";
const HINT = { cast: "Tap who is in your show.", lines: "Write what they say.", mood: "Pick the mood.", title: "Give your show a name." }, TABS = { cast: ["🎭", "Cast"], lines: ["💬", "Lines"], mood: ["🎨", "Mood"], title: ["✏️", "Title"] };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, press = (b, label, on) => { b.setAttribute("aria-label", label); b.title = label; b.setAttribute("aria-pressed", String(on)); return b; };

// "show" checks a recipe, puts it on stage and gives false when it doesn't work. "act" plays one step.
export function bench({ box, stars, face, show, act, say, hint }) {
  let now = null, before = "", tab = "cast", at = 0, named = false, later;
  function change(next, full) { if (!next) { say(full); return false; } if (!named && next.puppets.length && JSON.stringify(next.puppets.map((p) => p.name)) !== JSON.stringify(now.puppets.map((p) => p.name))) { next.name = titled(next); next.line = ""; } const wrong = show(next); if (wrong) { say(wrong); return false; } now = next; at = Math.min(at, now.play.length - 1); return true; }
  const settle = () => { clearTimeout(later); later = null; const f = box.querySelector("#line-now"); if (f && f.value.trim() !== (now.play[at]?.says ?? "")) { if (change(edit(now, at, { says: f.value }), "")) return true; f.value = now.play[at].says ?? ""; } return false; };
  const rows = {
    cast: () => [el("div", { className: "row pics" }, ...[...now.puppets.filter((p) => !stars.some((s) => s.name === p.name)), ...stars].map((p) => {
      const on = inShow(now, p.name), b = press(el("button", { className: "pick" }, el("span", { textContent: face(p.name) }), el("small", { textContent: p.name })), p.name, on);
      b.onclick = () => { if (change(on ? leave(now, p.name) : join(now, p), on ? "Somebody has to be in the show." : now.puppets.length > 3 ? "Four is a full stage. Tap somebody to send them home." : "This show is full. Take out a line first.")) { if (!on) { at = now.play.length - 1; act(at); } draw(); } }; return b;
    }))],
    lines: () => {
      const s = now.play[at], names = now.puppets.map((p) => p.name), steps = el("div", { className: "row steps" }, ...now.play.map((q, i) => { const b = press(el("button", { textContent: face(q.who) }), `Line ${i + 1}: ${q.who}`, i === at); b.onclick = () => { settle(); at = i; draw(); act(i); }; return b; }));
      const more = press(el("button", { textContent: "＋", className: "more" }), "Add a line", false); more.removeAttribute("aria-pressed"); more.onclick = () => { settle(); const spare = now.play.findIndex((s) => s.says === LATE); if (spare >= 0 && spare !== at) { at = spare; draw(); const f = box.querySelector("#line-now"); f.focus(); f.select(); return; } if (change(addLine(now, at), "Fourteen lines is the most.")) { at++; draw(); const f = box.querySelector("#line-now"); f.focus(); f.select(); } }; steps.append(more);
      const who = el("button", { className: "who", textContent: face(s.who) }); who.title = "Somebody else says this"; who.setAttribute("aria-label", `${s.who} says this. Tap for somebody else.`); who.onclick = () => { settle(); const next = names[(names.indexOf(now.play[at].who) + 1) % names.length]; if (names.length < 2) say("There is nobody else. Add somebody under Cast."); else if (change(edit(now, at, { who: next }), "")) { draw(); act(at); } };
      const f = el("input", { type: "text", id: "line-now", maxLength: 60, value: s.says ?? "", placeholder: `What does the ${s.who} say?`, autocomplete: "off", enterKeyHint: "done" }); f.setAttribute("aria-label", `What the ${s.who} says`); f.onkeydown = (e) => { if (e.key === "Enter") f.blur(); };
      f.oninput = () => { clearTimeout(later); later = setTimeout(() => { if (settle()) act(at); }, 700); }; f.onchange = () => { if (settle()) act(at); };
      const bin = el("button", { className: "bin", textContent: "🗑" }); bin.setAttribute("aria-label", "Take this line out"); bin.title = "Take this line out"; bin.onclick = () => { clearTimeout(later); if (change(dropLine(now, at), "Somebody has to say something.")) draw(); };
      const acts = el("div", { className: "row pics" }, ...Object.entries(ACTS).map(([k, a]) => { const b = press(el("button", { className: "pick" }, el("span", { textContent: a.icon }), el("small", { textContent: a.name })), a.name, s.do === k); b.onclick = () => { settle(); if (change(edit(now, at, { act: k }), "")) { draw(); act(at); } }; return b; }));
      return [steps, el("div", { className: "row say" }, who, f, bin), acts];
    },
    mood: () => [el("div", { className: "row pics" }, ...MOODS.map((m) => { const b = press(el("button", { className: "pick" }, el("span", { textContent: m.icon }), el("small", { textContent: m.name })), m.name, now.music === m.music); b.style.setProperty("--light", m.light); b.classList.add("mood"); b.onclick = () => { if (change({ ...now, music: m.music, light: m.light }, "")) { draw(); act(0); } }; return b; }))],
    title: () => { const f = (key, what, most) => { const i = el("input", { type: "text", maxLength: most, value: now[key] ?? "", placeholder: what, autocomplete: "off", enterKeyHint: "done" }); i.setAttribute("aria-label", what); i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); }; i.oninput = () => { named = true; clearTimeout(later); later = setTimeout(() => change({ ...now, [key]: i.value.trim() }, ""), 250); }; return i; }; return [el("div", { className: "row names" }, f("name", "The name of the show", 44), f("line", "A small line under it", 80))]; },
  };
  function draw() {
    hint(HINT[tab]); const tabs = el("div", { className: "tabs" }); tabs.setAttribute("role", "tablist");
    for (const [k, [icon, name]] of Object.entries(TABS)) { const b = el("button", {}, el("span", { textContent: icon }), name); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === tab)); b.onclick = () => { finish(); tab = k; draw(); }; tabs.append(b); }
    const seen = [...box.querySelectorAll(".tray .row")].map((r) => r.scrollLeft), was = box.querySelector(".tray")?.classList.contains(tab), tray = el("div", { className: `tray ${tab}` }, ...rows[tab]()); box.replaceChildren(tabs, tray);
    if (was) tray.querySelectorAll(".row").forEach((r, i) => { r.scrollLeft = seen[i] ?? 0; }); if (tab === "lines") for (const b of tray.querySelectorAll("[aria-pressed=true]")) { const r = b.parentElement, x = b.offsetLeft - r.offsetLeft; if (x < r.scrollLeft + 8 || x + b.offsetWidth > r.scrollLeft + r.clientWidth - 56) r.scrollLeft = x - r.clientWidth / 2 + b.offsetWidth / 2; }
  }
  // Anything still being typed counts.
  function finish() { if (tab === "lines") settle(); else if (tab === "title" && later) { const [a, b] = box.querySelectorAll(".names input"); clearTimeout(later); change({ ...now, name: a.value.trim(), line: b.value.trim() }, ""); } later = null; }
  return {
    start(recipe, mine) { now = mine ? structuredClone(recipe) : fresh(recipe); if (!mine && show(now)) now = structuredClone(recipe); before = JSON.stringify(now); at = 0; tab = "cast"; named = mine; box.hidden = false; draw(); },
    done() { finish(); box.hidden = true; return JSON.stringify(now) === before ? null : now; },
  };
}
