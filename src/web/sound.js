// All sound is made here from plain waves and noise. There are no audio files.
import { RATE } from "../core/play.js";
let ctx = null, out = null, end = null, tune = null, hall = null, noise = null, muted = false;
export const isMuted = () => muted;
export const awake = () => ctx?.state === "running";
export const clock = () => ctx?.currentTime ?? 0;
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.02); }
export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; end = ctx.createGain(); end.gain.value = 0.9;
    const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -12; stop.knee.value = 6; stop.ratio.value = 14; stop.attack.value = 0.002; stop.release.value = 0.12; out.connect(stop).connect(end).connect(ctx.destination);
    tune = ctx.createGain(); tune.gain.value = 0.55; tune.connect(out);
    hall = ctx.createGain(); hall.gain.value = 0.16; for (const [t, back] of [[0.061, 0.4], [0.097, 0.34], [0.149, 0.28]]) { const d = ctx.createDelay(1), g = ctx.createGain(), dull = ctx.createBiquadFilter(); d.delayTime.value = t; g.gain.value = back; dull.type = "lowpass"; dull.frequency.value = 2200; hall.connect(d).connect(dull).connect(g).connect(d); dull.connect(out); }
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const n = noise.getChannelData(0); let s = 7; for (let i = 0; i < n.length; i++) { s = (s * 48271) % 2147483647; n[i] = (s / 2147483647) * 2 - 1; }
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function tape() { // for the video. The hum is far too quiet to hear, but some recorders cut off a silent ending
  wake(); const d = ctx.createMediaStreamDestination(), hum = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; hum.connect(g).connect(d); hum.start(); end.connect(d);
  return { stream: d.stream, stop: () => { hum.stop(); end.disconnect(d); } };
}
// Everything that sounds goes through one of these two: a tone that slides, or a breath of noise.
function tone(t, { f = 440, to = f, long = 0.2, loud = 0.2, type = "sine", rise = 0.006, into = out, room = true, curve = "exp" }) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + rise); if (curve === "exp") g.gain.exponentialRampToValueAtTime(0.0008, t + long); else { g.gain.setValueAtTime(loud, t + long * 0.7); g.gain.linearRampToValueAtTime(0, t + long); }
  o.connect(g); g.connect(into); if (room) g.connect(hall); o.start(t); o.stop(t + long + 0.03); return o;
}
function hiss(t, { f = 1500, to = f, q = 1, long = 0.2, loud = 0.2, type = "bandpass", rise = 0.004, at = 0 }) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + rise); g.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(b).connect(g).connect(out); g.connect(hall); s.start(t, at % 1); s.stop(t + long + 0.03);
}
// Nonsense talk. It has the vowels and the melody of the real line, but no words.
const VOICE = { low: [118, 0.9, "sawtooth"], high: [270, 1.18, "sawtooth"], squeaky: [520, 1.5, "square"], growly: [82, 0.8, "sawtooth"], ghostly: [210, 1, "triangle"], old: [160, 1.05, "sawtooth"] };
const MOUTH = { a: [800, 1250], e: [520, 1900], i: [320, 2350], o: [480, 860], u: [340, 700] };
function syllable(t, long, hz, bend, v, vowel, loud, voice) {
  const o = ctx.createOscillator(), g = ctx.createGain(), sum = ctx.createGain(); o.type = v[2]; o.frequency.setValueAtTime(hz * 0.92, t); o.frequency.linearRampToValueAtTime(hz * bend, t + long * 0.4); o.frequency.linearRampToValueAtTime(hz * bend * 0.93, t + long);
  if (voice === "growly" || voice === "ghostly" || voice === "old") { const w = ctx.createOscillator(), d = ctx.createGain(); w.frequency.value = voice === "growly" ? 27 : 6.5; d.gain.value = hz * (voice === "growly" ? 0.14 : voice === "old" ? 0.035 : 0.06); w.connect(d).connect(o.frequency); w.start(t); w.stop(t + long + 0.02); }
  for (const [i, f] of MOUTH[vowel].entries()) { const b = ctx.createBiquadFilter(), a = ctx.createGain(); b.type = "bandpass"; b.Q.value = 5; b.frequency.setValueAtTime(f * v[1] * 0.75, t); b.frequency.linearRampToValueAtTime(f * v[1], t + long * 0.35); a.gain.value = i ? 0.75 : 1.25; o.connect(b).connect(a).connect(sum); } const under = ctx.createGain(); under.gain.value = 0.1; o.connect(under).connect(sum);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.022); g.gain.setValueAtTime(loud, t + long * 0.55); g.gain.linearRampToValueAtTime(0, t + long); sum.connect(g); g.connect(out); g.connect(hall); o.start(t); o.stop(t + long + 0.02);
}
export function say(text, long, voice = "high", big = 1) {
  if (!awake()) return; const v = VOICE[voice] ?? VOICE.high, n = Math.max(1, Math.round(long * RATE)), step = long / n, t0 = ctx.currentTime + 0.02, vowels = [...text.toLowerCase().normalize("NFD")].filter((c) => MOUTH[c]), ask = text.trim().endsWith("?"), shout = text.length > 3 && text === text.toUpperCase();
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0, c = text.charCodeAt((i * 3) % text.length), up = 1 + ((c % 7) - 3) * 0.035 + (ask && u > 0.7 ? (u - 0.7) * 1.3 : -u * 0.12) + (shout ? 0.15 : 0); syllable(t0 + i * step, step * 0.88, (v[0] * up) / Math.sqrt(big), 1 + ((c % 5) - 2) * 0.03, v, vowels[Math.floor(u * (vowels.length - 1))] ?? "a", (shout ? 0.5 : 0.36) * (voice === "squeaky" ? 0.55 : 1), voice); }
}
const jingle = (t, list, gap, o) => list.forEach((f, i) => tone(t + i * gap, { f, ...o }));
const EFFECT = {
  boing: (t) => { tone(t, { f: 150, to: 520, long: 0.32, loud: 0.26, type: "triangle" }); tone(t + 0.05, { f: 300, to: 900, long: 0.24, loud: 0.07, type: "square" }); },
  crash: (t) => { hiss(t, { f: 3000, to: 300, long: 0.7, loud: 0.8, q: 0.4 }); tone(t, { f: 110, to: 38, long: 0.35, loud: 0.6 }); [0.12, 0.21, 0.29, 0.4, 0.56].forEach((d, i) => tone(t + d, { f: 900 + ((i * 577) % 900), long: 0.22, loud: 0.1, type: "square" })); },
  ding: (t) => jingle(t, [1568, 2093], 0.12, { long: 0.9, loud: 0.16 }),
  trumpet: (t) => [[392, 0, 0.13], [523, 0.15, 0.13], [659, 0.3, 0.5]].forEach(([f, d, long]) => tone(t + d, { f, long, loud: 0.13, type: "sawtooth", curve: "flat", rise: 0.02 })),
  squeak: (t) => { tone(t, { f: 1500, to: 2600, long: 0.12, loud: 0.16 }); tone(t + 0.15, { f: 1800, to: 2900, long: 0.14, loud: 0.16 }); },
  pop: (t) => tone(t, { f: 240, to: 1100, long: 0.09, loud: 0.42 }),
  thunder: (t) => { hiss(t, { f: 260, to: 60, long: 1.9, loud: 1.5, q: 0.5, type: "lowpass", rise: 0.03 }); hiss(t + 0.18, { f: 900, to: 90, long: 1.1, loud: 0.5, q: 0.5 }); tone(t, { f: 62, to: 30, long: 1.6, loud: 0.5 }); },
  drumroll: (t) => { for (let i = 0; i < 30; i++) hiss(t + i * 0.045, { f: 1900, long: 0.05, loud: 0.07 + i * 0.006, q: 0.7, at: i * 0.13 }); hiss(t + 1.4, { f: 4200, to: 2500, long: 0.5, loud: 0.3, q: 0.4 }); },
  splat: (t) => { hiss(t, { f: 900, to: 200, long: 0.2, loud: 0.9, q: 0.6 }); tone(t, { f: 190, to: 55, long: 0.16, loud: 0.5 }); },
  rattle: (t) => { for (let i = 0; i < 11; i++) tone(t + i * 0.055 + (i % 3) * 0.012, { f: 900 + ((i * 331) % 800), long: 0.05, loud: 0.15, type: "triangle" }); },
  honk: (t) => { tone(t, { f: 330, to: 290, long: 0.16, loud: 0.16, type: "sawtooth", curve: "flat" }); tone(t + 0.19, { f: 330, to: 250, long: 0.26, loud: 0.18, type: "sawtooth", curve: "flat" }); },
  thud: (t) => { tone(t, { f: 130, to: 45, long: 0.2, loud: 0.5 }); hiss(t, { f: 500, to: 150, long: 0.1, loud: 0.3 }); }, step: (t) => { tone(t, { f: 210, to: 120, long: 0.06, loud: 0.18, type: "triangle" }); }, swish: (t) => hiss(t, { f: 500, to: 2300, long: 0.45, loud: 0.16, q: 1.6, rise: 0.2 }),
  rumble: (t) => tone(t, { f: 48, to: 95, long: 1.3, loud: 0.4, type: "triangle", rise: 0.5 }), slide: (t) => tone(t, { f: 900, to: 260, long: 1.4, loud: 0.09, rise: 0.05, curve: "flat" }), curtain: (t) => hiss(t, { f: 1100, to: 420, long: 0.9, loud: 0.12, q: 0.7, rise: 0.25 }),
};
export function effect(name, wait = 0) { if (awake()) EFFECT[name]?.(ctx.currentTime + wait + 0.01); }
export function deed(act, long) { // small noises that belong to a movement
  if (["enter", "walk", "leave", "run"].includes(act)) { const n = Math.max(2, Math.round(long / (act === "run" ? 0.22 : 0.34))); for (let i = 1; i <= n; i++) effect("step", (i * long) / n - 0.03); }
  else { const s = { jump: "boing", fly: "swish", tumble: "swish", pop: "pop", loom: "rumble", shrink: "slide", duck: "swish", fall: "thud" }[act]; if (s) effect(s); }
}
export function crowd(kind) {
  if (!awake()) return; const t = ctx.currentTime + 0.01;
  if (kind === "laugh") for (let p = 0; p < 6; p++) { const hz = [310, 420, 250, 520, 360, 210][p], n = 4 + (p % 3); for (let i = 0; i < n; i++) syllable(t + p * 0.045 + i * (0.13 + p * 0.007), 0.1, hz * (1.25 - i * 0.05), 0.85, [0, 1.25, "sawtooth"], p % 2 ? "e" : "a", 0.085 * (1 - i / (n + 2)), ""); }
  if (kind === "gasp") { hiss(t, { f: 700, to: 2600, long: 0.42, loud: 0.34, q: 1.1, rise: 0.25 }); for (const f of [330, 440, 560]) syllable(t + 0.02, 0.34, f, 1.35, [0, 1.2, "triangle"], "o", 0.1, ""); }
  if (kind === "aww") for (const [i, f] of [262, 330, 392, 523].entries()) syllable(t + i * 0.03, 0.95, f * 1.1, 0.88, [0, 1.1, "sawtooth"], "o", 0.07, "ghostly");
  if (kind === "clap") for (let i = 0; i < 90; i++) { const u = i / 90, d = u * 2 + ((i * 37) % 11) * 0.006; hiss(t + d, { f: 1100 + ((i * 251) % 1300), long: 0.045, loud: 0.17 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)), q: 1.3, at: (i * 0.077) % 1 }); }
}
// A little band under the play. Each mood has a bass, a scale and a pulse; the melody follows from the name of the play.
const MOOD = { jolly: { bpm: 126, root: 48, scale: [0, 2, 4, 7, 9], bass: [0, 7, 5, 7], type: "triangle" }, sneaky: { bpm: 104, root: 45, scale: [0, 3, 5, 6, 7, 10], bass: [0, 7, 3, 6], type: "triangle" }, spooky: { bpm: 92, root: 43, scale: [0, 2, 3, 6, 7, 8, 11], bass: [0, 6, 0, 8], type: "sine" }, grand: { bpm: 100, root: 43, scale: [0, 2, 4, 7, 9, 11], bass: [0, 0, 5, 7], type: "sawtooth" }, dreamy: { bpm: 84, root: 48, scale: [0, 2, 4, 7, 11], bass: [0, 9, 5, 7], type: "sine" }, silly: { bpm: 138, root: 50, scale: [0, 2, 4, 5, 7, 9], bass: [0, 5, 7, 5], type: "square" } };
export function band(mood, name, from = 0) {
  const m = MOOD[mood] ?? MOOD.jolly, beat = 30 / m.bpm; let k = 0, next = clock() + 0.05, seed = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), at = 3; const midi = (n) => 440 * 2 ** ((n - 69) / 12), rnd = () => { seed = (seed * 48271) % 2147483647 || 1; return seed / 2147483647; };
  const notes = Array.from({ length: 32 }, (_, i) => { at = Math.max(0, Math.min(m.scale.length * 2 - 1, at + Math.round((rnd() - 0.5) * 5))); return rnd() < (i % 2 ? 0.45 : 0.85) ? m.root + 24 + m.scale[at % m.scale.length] + 12 * Math.floor(at / m.scale.length) : null; }); k = from;
  return { tick() { // called often; keeps the next moments ready
    if (!awake()) { next = clock() + 0.05; return; } if (next < clock()) next = clock() + 0.02;
    while (next < clock() + 0.16) {
      const bar = Math.floor(k / 8) % 4, b = m.root - 12 + m.bass[bar], e = k % 8, n = notes[k % 32]; if (e === 0 || e === 4) tone(next, { f: midi(b + 12 + (e === 4 ? 7 : 0)), long: beat * 1.7, loud: 0.3, type: "triangle", into: tune }); if (e % 4 === 2) for (const d of [0, m.scale.includes(3) ? 3 : 4, 7]) tone(next, { f: midi(b + 24 + d), long: beat * 0.8, loud: 0.055, type: "triangle", into: tune });
      if (n) tone(next, { f: midi(n), long: beat * (mood === "dreamy" ? 3 : 1.4), loud: m.type === "square" || m.type === "sawtooth" ? 0.045 : 0.11, type: m.type, into: tune }); k++; next += beat * (mood === "sneaky" || mood === "jolly" ? (k % 2 ? 1.2 : 0.8) : 1);
    } }, quiet(v) { if (tune) tune.gain.setTargetAtTime(v ? 0.3 : 0.6, clock(), 0.08); } };
}
// Somebody grabs a puppet and swings it around.
export function whee(voice, speed, big = 1) { if (!awake()) return; const v = VOICE[voice] ?? VOICE.high, u = Math.min(1, speed); syllable(ctx.currentTime + 0.01, 0.15 + 0.1 * u, (v[0] * (1.1 + u * 0.9)) / Math.sqrt(big), 1.15 + 0.25 * u, v, u > 0.6 ? "i" : "u", (0.13 + 0.2 * u) * (voice === "squeaky" ? 0.55 : 1), voice); }
