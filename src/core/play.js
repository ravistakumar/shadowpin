// The play: when each step happens, and where every puppet is held at any moment. The same recipe always gives the same play.
export const DEEDS = ["talk", "wait", "enter", "leave", "walk", "sneak", "run", "fly", "tumble", "jump", "shake", "nod", "wave", "dance", "bow", "fall", "pop", "duck", "turn", "loom", "shrink"];
export const SOUNDS = ["boing", "crash", "ding", "trumpet", "squeak", "pop", "thunder", "drumroll", "splat", "rattle", "honk"];
export const CROWD = ["laugh", "gasp", "aww", "clap"];
export const STAGE = [36, 24]; // the opening of the theatre, in cm
export const LAMP = 70; // from the sheet to the lamp, in cm
export const GIANT = 2.6; // how much bigger a shadow gets near the lamp
export const giant = (p) => Math.max(1.4, Math.min(GIANT, (STAGE[1] * 0.98) / p.height)); // a tall one stops before its head leaves the window
export const LONGEST = 21; // seconds, with the opening and the applause
const TIME = { talk: 0, wait: 0.8, enter: 1.3, leave: 1.2, fly: 1.2, tumble: 0.95, jump: 0.75, shake: 1.1, nod: 0.9, wave: 1.2, dance: 2, bow: 1.2, fall: 0.8, pop: 0.7, duck: 0.6, turn: 0.6, loom: 1.4, shrink: 1.7 }, GOES = ["enter", "walk", "sneak", "run", "fly", "tumble", "jump", "pop"];
const LIES = new Set(["talk", "wait", "nod", "wave", "shake"]); // these can be done lying down
// From where a hand has to hold the puppet to get a shadow this big: distance from the sheet in cm.
export const away = (big) => LAMP * (1 - 1 / big);
export const speaking = (s) => (s ? 0.55 + [...s].length * 0.05 : 0);

export function stagePlay(recipe, show) {
  const tracks = new Map(show.puppets.map((p) => [p.name, { puppet: p, moves: [], talks: [], start: null }])), beats = [], cues = [];
  const out = (p, side) => side * (STAGE[0] / 2 + 3 + Math.max(-p.box[0], p.box[2])), home = (p) => ({ x: p.x, y: p.up, tilt: 0, flip: 1, big: 1 });
  const first = new Map(); for (const s of recipe.play) if (!first.has(s.who)) first.set(s.who, s);
  for (const [n, tr] of tracks) {
    const p = tr.puppet, s = first.get(n), side = p.x < 0 ? -1 : 1, st = home(p);
    if (s) { if (s.do === "enter") st.x = out(p, side); else if (s.do === "fly") { st.x = out(p, side); st.y = Math.max(8, p.up); } else if (s.do === "tumble") { st.x = out(p, side); st.y = 14; } else if (s.do === "pop") st.y = -p.height - 3; else if (s.do === "loom" && !s.to) st.big = 6; } // with a place to go, it stands there small and grows
    tr.start = { ...st }; tr.now = st;
  }
  const plan = (pace) => {
    beats.length = cues.length = 0; for (const tr of tracks.values()) { tr.moves = []; tr.talks = []; tr.now = { ...tr.start }; }
    let t = 0.7, begin = t;
    recipe.play.forEach((s, i) => {
      const tr = tracks.get(s.who), p = tr.puppet, from = tr.now, to = { ...from }; let act = s.do; if (s.to && !GOES.includes(act) && act !== "leave" && act !== "loom" && act !== "shrink") act = "walk";
      const t0 = s.with && i ? begin : t; if (s.to && act !== "leave") { to.x = s.to[0]; if (s.to.length > 1) to.y = s.to[1]; } else if (["enter", "pop"].includes(act) || (["fly", "tumble"].includes(act) && Math.abs(from.x) > STAGE[0] / 2)) { to.x = p.x; to.y = p.up; }
      if (act === "enter" || act === "walk" || act === "sneak" || act === "run" || act === "pop") if (!(s.to?.length > 1)) to.y = p.up;
      let took = TIME[act] ?? 1; const far = Math.abs(to.x - from.x); if (act === "walk") took = Math.max(0.7, Math.min(2.2, far * 0.13)); if (act === "sneak") took = Math.max(1, Math.min(2.6, far * 0.2)); if (act === "run") took = Math.max(0.5, Math.min(1.2, far * 0.06));
      if (act === "leave") to.x = out(p, s.to ? Math.sign(s.to[0]) || 1 : from.x < 0 ? -1 : 1);
      if (act === "duck") to.y = -p.height - 3; if (act === "turn") to.flip = -from.flip; if (act === "loom") to.big = giant(p); if (act === "shrink") to.big = 1;
      if (act === "fall") { // tall ones fall on their nose, wide ones roll onto their back with their legs in the air
        const back = p.width > p.height * 1.15; to.tilt = (from.x > 0 ? 1 : -1) * (back ? 180 : -86); to.y = back ? p.height * 0.97 : Math.min(p.width * 0.3, 2.5); } else if (from.tilt && !LIES.has(act)) { to.tilt = 0; if (!s.to || s.to.length < 2) to.y = act === "duck" ? to.y : p.up; }
      took *= pace; const wait = s.says ? (["enter", "pop", "fly", "tumble", "walk", "run", "sneak"].includes(act) ? took * 0.6 : act === "fall" ? took : 0) : 0, talk = speaking(s.says) * pace, end = t0 + Math.max(took, wait + talk) + (s.says ? 0.22 : 0.08) * pace;
      if (act !== "talk" && act !== "wait") tr.moves.push({ act, t0, t1: t0 + took, from: { ...from }, to: { ...to } });
      if (s.says) { tr.talks.push({ t0: t0 + wait, t1: t0 + wait + talk * 0.86, text: s.says }); cues.push({ t: t0 + wait, kind: "say", who: s.who, text: s.says, long: talk * 0.86, voice: p.voice }); }
      if (act !== "talk" && act !== "wait") cues.push({ t: act === "fall" ? t0 + took * 0.55 : t0, kind: "deed", act, long: took, big: p.mass });
      if (s.sound) cues.push({ t: t0 + (act === "fall" ? took * 0.55 : act === "tumble" ? took : 0), kind: "sound", sound: s.sound }); if (s.crowd) cues.push({ t: t0 + wait + talk * 0.92 + (s.says ? 0 : took * 0.7), kind: "crowd", crowd: s.crowd });
      beats.push({ ...s, act, i, t0, t1: end, say: wait, talk }); tr.now = to; begin = t0; t = Math.max(t, end);
    });
    cues.push({ t: t + 0.1, kind: "crowd", crowd: "clap" }); cues.sort((a, b) => a.t - b.t); return t + 2.2;
  };
  let long = plan(1), full = long; if (long > LONGEST) long = plan(Math.max(0.82, (LONGEST - 2.9) / (long - 2.9)));
  const problems = long > LONGEST + 0.05 ? [`The play takes ${Math.round(full)} seconds, and the audience is small and wiggly. Bring it under ${LONGEST}: use fewer steps, or shorter lines.`] : [];
  return { tracks, beats, cues, long, problems, last: long - 2.2 };
}
const ease = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.max(0, Math.min(1, t)), wave = (t, hz) => Math.sin(t * hz * Math.PI * 2);
// Where the hand holds a puppet at time t, and what its sticks do. "up" lifts a hand from -1 to 1, "jaw" opens a mouth from 0 to 1.
export function poseAt(track, t) {
  const p = { ...track.start, up: 0, jaw: 0, act: null };
  for (const m of track.moves) {
    if (t < m.t0) break; const long = m.t1 - m.t0, u = clamp((t - m.t0) / long), e = ease(u), s = t - m.t0, mix = (k, v = e) => m.from[k] + (m.to[k] - m.from[k]) * v;
    for (const k of ["x", "y", "tilt", "big"]) p[k] = mix(k); p.flip = mix("flip"); p.act = u < 1 ? m.act : null; p.up = 0; if (u >= 1) continue;
    const bell = Math.sin(Math.PI * u), dir = Math.sign(m.to.x - m.from.x) || 0;
    if (["enter", "leave", "walk", "run"].includes(m.act)) { p.x = mix("x", u * 0.6 + e * 0.4); const steps = Math.max(2, Math.round(long / (m.act === "run" ? 0.22 : 0.34))); p.y += Math.abs(Math.sin(Math.PI * steps * u)) * (m.act === "run" ? 1.2 : 0.8); p.tilt += Math.sin(Math.PI * steps * u) * 4 + dir * (m.act === "run" ? 11 : 2) * bell; }
    else if (m.act === "sneak") { const n = Math.max(2, Math.round(long / 0.6)), q = u * n, i = Math.floor(q); p.x = mix("x", (i + ease(clamp((q - i) * 1.7))) / n); p.y -= 0.6 * bell; p.tilt += dir * 9 * bell + 3 * Math.sin(q * Math.PI * 2); }
    else if (m.act === "fly") { p.y += wave(s, 1.6) * 0.8 * bell; p.tilt += dir * 14 * bell; p.up = wave(s, 3); }
    else if (m.act === "tumble") { p.x = mix("x", u); p.y = mix("y", u * u) + bell * 3; p.tilt += -360 * (dir || 1) * u; }
    else if (m.act === "jump") { p.x = mix("x"); p.y = mix("y") + bell * 4.4; p.up = bell; }
    else if (m.act === "shake") { p.x += wave(s, 8) * 0.28 * bell; p.tilt += wave(s, 6.3) * 2.6 * bell; }
    else if (m.act === "nod") p.tilt += Math.sin(u * Math.PI * 4) * 8 * bell;
    else if (m.act === "wave") { p.up = 0.6 * Math.min(1, bell * 2) + 0.4 * wave(s, 2.4) * bell; p.tilt += 3 * bell; }
    else if (m.act === "dance") { p.y += Math.abs(wave(s, 1)) * 1.7 * Math.min(1, bell * 2); p.tilt += wave(s, 1) * 13 * Math.min(1, bell * 2); p.x += wave(s, 0.5) * 1.6 * bell; p.up = wave(s, 1); }
    else if (m.act === "bow") p.tilt += (m.from.x > 0 ? -1 : 1) * m.from.flip * 32 * Math.min(1, bell * 1.5);
    else if (m.act === "fall") { p.tilt = m.from.tilt + (m.to.tilt - m.from.tilt) * Math.min(1, (u / 0.55) ** 2); const b = u > 0.55 ? Math.sin(((u - 0.55) / 0.45) * Math.PI) : 0; p.y += b * 1.2; p.tilt -= Math.sign(m.to.tilt) * b * 9; }
    else if (m.act === "pop") { const o = 1 - (1 - u) ** 3; p.y = mix("y", o) + Math.sin(u * Math.PI) * 1.6; }
    else if (m.act === "loom" || m.act === "shrink") { p.tilt += wave(s, 0.9) * 3 * bell; p.up = m.act === "loom" ? 0.8 * bell : 0; }
  }
  for (const k of track.talks) if (t >= k.t0 && t < k.t1) { const s = t - k.t0; p.jaw = syllable(k, s); p.y += p.jaw * 0.28; p.tilt += wave(s, 1.3) * 2.4; if (!p.up) p.up = 0.34 * wave(s, 0.9) + 0.2; p.talking = true; }
  return p;
}
export const RATE = 6.6; // nonsense syllables a second
function syllable(k, s) { const n = Math.max(1, Math.round((k.t1 - k.t0) * RATE)), q = (s / (k.t1 - k.t0)) * n, i = Math.floor(q); return Math.sin(Math.PI * Math.min(1, (q - i) * 1.15)) * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.7 + k.text.length))); }
// What the person holding the stick does, for the script to read aloud.
export function direction(beat, show) {
  const p = show.puppets.find((q) => q.name === beat.who), n = p.name, to = beat.to?.[0] ?? p.x, side = to < -5 ? "to the left" : to > 5 ? "to the right" : "to the middle", cm = Math.round(away(giant(p))), near = beat.to && show.puppets.find((q) => q !== p && beat.to[0] + p.box[2] > q.x + q.box[0] && beat.to[0] + p.box[0] < q.x + q.box[2] && beat.to[1] < q.height), arm = p.sticks.find((s) => s.part.moves === "stick")?.part.name;
  return { talk: p.sticks.some((s) => s.part.moves === "talk") ? `Move the ${p.sticks.find((s) => s.part.moves === "talk").part.name} of the ${n} up and down while you talk.` : `Wiggle the ${n} a little while you talk.`, wait: `Everybody holds still. Count to one.`, enter: `The ${n} comes in from the ${p.x < 0 ? "left" : "right"}, hopping along.`, leave: `The ${n} goes off.`, walk: `The ${n} walks ${side}.`, sneak: `The ${n} sneaks ${side}, on tiptoe.`, run: `The ${n} runs ${side}.`, fly: near ? `The ${n} flies right up to the ${near.name}.` : `The ${n} flies ${side}${beat.to?.[1] > 8 ? ", high up" : ""}.`, tumble: `Spin the ${n} through the air. Turn its stick between your fingers.`, jump: `The ${n} jumps.`, shake: `The ${n} shakes. Tremble your hand.`, nod: `The ${n} rocks to and fro.`, wave: arm ? `Move the ${arm} of the ${n} up and down.` : `Rock the ${n} from side to side.`, dance: `The ${n} dances. Swing it from side to side.`, bow: `The ${n} takes a bow.`, fall: `Tip the ${n} over. Somebody claps their hands for the crash.`, pop: `Push the ${n} up from below.`, duck: `Pull the ${n} down, out of sight.`, turn: `Turn the stick of the ${n} half around, so that it looks the other way.`, loom: `Hold the ${n} about ${cm} cm behind the sheet, close to the lamp. Its shadow turns huge.`, shrink: `Bring the ${n} slowly back to the sheet. The shadow gets small and sharp.` }[beat.act];
}
