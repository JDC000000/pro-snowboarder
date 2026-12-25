// The four pieces made for this game, and the band's song cut into a loop. The notes are played by small synths written here,
// in a worker so the ride never stutters; the room, the echoes and the pumping are added with an OfflineAudioContext.
export const SR = 44100;
const TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const rand = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// State variable filter: set(f, q), then run(x) and read lp, bp, hp.
export class Svf { constructor(sr = SR) { this.sr = sr; this.a = 0; this.b = 0; this.lp = this.bp = this.hp = 0; this.set(1000, 0.7); }
  set(f, q = 0.7) { const g = Math.tan(Math.PI * Math.min(f, this.sr * 0.45) / this.sr), k = 1 / q; this.g = g; this.k = k; this.d = 1 / (1 + g * (g + k)); return this; }
  run(x) { const h = (x - (this.g + this.k) * this.a - this.b) * this.d, v = this.g * h, b = v + this.a; this.a = v + b; const w = this.g * b, l = w + this.b; this.b = w + l; this.hp = h; this.bp = b * this.k; this.lp = l; return l; } }

// ---- the scores ----
// A chord is [bass note, tones above the bass's octave as pitch classes, voicing for the pads].
const C1 = { Dm: [38, [2, 5, 9], [50, 57, 62, 65]], Bb: [34, [10, 2, 5], [46, 53, 62, 65]], C: [36, [0, 4, 7], [48, 55, 60, 64]], Gm: [43, [7, 10, 2], [43, 55, 58, 62]], A: [33, [9, 1, 4], [45, 57, 61, 64]], F: [41, [5, 9, 0], [41, 53, 60, 65]] };
const C2 = { G: [43, [7, 11, 2, 6], [55, 59, 62, 66]], A: [45, [9, 1, 4], [57, 61, 64, 69]], Fsm: [42, [6, 9, 1, 4], [54, 57, 61, 64]], Bm: [35, [11, 2, 6, 9], [54, 57, 59, 62]], DF: [42, [2, 6, 9], [54, 57, 62, 66]], Em: [40, [4, 7, 11, 2], [55, 59, 62, 64]], D: [38, [2, 6, 9], [54, 57, 62, 69]] };
const C3 = { Em: [40, [4, 7, 11, 2], [52, 55, 59, 62]], C: [36, [0, 4, 7, 11], [48, 55, 59, 64]], Am: [33, [9, 0, 4, 7], [52, 55, 57, 60]], B7: [35, [11, 3, 6, 9], [51, 54, 57, 59]] };
const C4 = { Am: [33, [9, 0, 4], [45, 52, 57, 60]], G: [31, [7, 11, 2], [43, 50, 55, 59]], F: [29, [5, 9, 0], [41, 48, 53, 57]], E: [28, [4, 8, 11], [40, 47, 52, 56]], Dm: [38, [2, 5, 9], [50, 57, 62, 65]] };
// A tune is a list of [bar, [note, beats, ...]]; note 0 is a rest.
export const SCORES = {
  cornice: { bpm: 96, scale: [2, 4, 5, 7, 9, 10, 0, 1], chords: C1, bars: 'Dm Dm Bb C Dm Dm Gm A Dm Bb F C Gm Dm Bb A Bb C Dm F Gm Bb C A'.split(' '),
    parts: { hint: [[4, [62, 1.5, 64, .5, 65, 2]], [6, [67, 1.5, 69, .5, 70, 2]], [7, [69, 4]]],
      tune: [[8, [62, 1.5, 64, .5, 65, 1, 69, 1]], [9, [70, 3, 69, .5, 67, .5]], [10, [69, 1.5, 67, .5, 65, 1, 72, 1]], [11, [67, 2, 64, 1, 67, 1]], [12, [70, 1.5, 69, .5, 67, 1, 74, 1]], [13, [69, 1, 74, 1, 77, 2]], [14, [77, 1.5, 74, .5, 70, 1, 74, 1]], [15, [76, 2, 73, 2]]],
      piano: [[16, [74, 1, 72, 1, 70, 2]], [17, [67, 2, 72, 2]], [18, [69, 1.5, 67, .5, 65, 2]], [19, [72, 1.5, 70, .5, 69, 2]]], climb: [[20, [67, 4]], [21, [70, 4]], [22, [72, 4]], [23, [73, 2, 76, 2]]] } },
  lift: { bpm: 104, scale: [2, 4, 6, 7, 9, 11, 1], chords: C2, bars: 'G A Fsm Bm G A Fsm Bm G DF Em A G A Bm D Em Fsm G A Em Fsm G A G DF Em A G A Bm D'.split(' '),
    parts: { soft: [[4, [71, 2, 69, 2]], [5, [69, 3, 73, 1]], [6, [73, 2, 69, 2]], [7, [71, 4]], [16, [67, 2, 71, 2]], [17, [69, 2, 73, 2]], [18, [71, 2, 74, 2]], [19, [73, 4]]],
      tune: [8, 24].flatMap((o) => [[0, [71, 1, 74, .5, 78, 1.5, 76, 1]], [1, [74, 2.5, 69, .5, 74, 1]], [2, [76, 1, 74, .5, 71, 1.5, 74, 1]], [3, [73, 3, 71, .5, 73, .5]], [4, [71, 1, 74, .5, 78, 1.5, 79, 1]], [5, [76, 2.5, 73, .5, 76, 1]], [6, [78, 1, 76, .5, 74, 1.5, 71, 1]], [7, [69, 1, 74, 3]]].map(([b, n]) => [b + o, n])) } },
  serac: { bpm: 84, scale: [4, 6, 7, 9, 11, 0, 2, 3], chords: C3, bars: 'Em Em C B7 Em Em C B7 Em C Am B7 Em C Am B7 C C Am B7 Em Em C B7'.split(' '),
    parts: { bell: [[4, [64, .75, 67, .75, 71, 2.5]], [6, [72, .75, 71, .75, 67, 2.5]], [20, [76, .75, 79, .75, 83, 2.5]], [22, [84, .75, 83, .75, 79, 2.5]]],
      tune: [[8, [71, 1.5, 74, .5, 71, 2]], [9, [72, 1, 71, 1, 67, 2]], [10, [69, 1.5, 71, .5, 72, 2]], [11, [71, 1, 69, 1, 66, 2]], [12, [71, 1.5, 74, .5, 76, 2]], [13, [79, 1, 76, 1, 72, 2]], [14, [76, 1.5, 74, .5, 72, 1, 69, 1]], [15, [71, 1, 75, 1, 78, 2]]], deep: [[16, [67, 3, 64, 1]], [17, [64, 4]], [18, [69, 3, 67, 1]], [19, [66, 2, 63, 2]]] } },
  hotlap: { bpm: 172, scale: [9, 11, 0, 2, 4, 5, 7, 8], chords: C4, bars: 'Am Am G G F F E E Am Am G G F F E E Dm Dm Am Am F F E E Am Am G G F F E E'.split(' '),
    parts: { tune: [8, 24].flatMap((o) => [[0, [69, 1, 71, .5, 72, 1, 71, .5, 69, 1]], [1, [76, 3, 74, .5, 72, .5]], [2, [74, 1, 72, .5, 71, 1, 69, .5, 67, 1]], [3, [71, 4]], [4, [72, 1, 71, .5, 69, 1, 67, .5, 65, 1]], [5, [69, 3, 71, .5, 72, .5]], [6, [71, 1, 72, .5, 71, 1, 69, .5, 68, 1]], [7, [68, 1, 71, 1, 76, 2]]].map(([b, n]) => [b + o, n])),
      bridge: [[16, [77, 2, 74, 2]], [17, [77, 1, 76, 1, 74, 2]], [18, [76, 2, 72, 2]], [19, [76, 1, 74, 1, 72, 2]], [20, [72, 2, 69, 2]], [21, [72, 1, 74, 1, 72, 2]], [22, [71, 2, 68, 2]], [23, [64, 1, 68, 1, 71, 1, 76, 1]]] } },
};
const notes = (part) => part.flatMap(([bar, l]) => { const o = []; let b = 0; for (let i = 0; i < l.length; i += 2) { if (l[i]) o.push([bar * 4 + b, l[i], l[i + 1]]); b += l[i + 1]; } return o; });
export const melody = (id, part) => notes(SCORES[id].parts[part]);

// ---- the players ----
const stem = (n) => [new Float32Array(n), new Float32Array(n)];
// Detuned saws and squares through a low-pass that moves with the note. o: osc [[cents, pan, square?, level]], a d s r, lo hi fd (filter), q, vib, sub.
function synth([L, R], t0, dur, m, vel, o, rnd) {
  const f = hz(m), i0 = Math.round(t0 * SR), n = Math.min(L.length - i0, Math.round((dur + o.r * 5) * SR)), k = o.osc.length, ph = [], dt = [], gl = [], gr = [], sq = [], fl = new Svf(), fr = new Svf(), vp = rnd() * TAU, A = o.a * SR, held = dur * SR, dk = Math.exp(-1 / (o.d * SR)), rk = Math.exp(-1 / (o.r * SR));
  for (let j = 0; j < k; j++) { const [c, p, s, g = 1] = o.osc[j]; ph.push(rnd()); dt.push(f * 2 ** ((c + (rnd() - 0.5) * 2) / 1200) / SR); gl.push(g * Math.cos((p + 1) * Math.PI / 4)); gr.push(g * Math.sin((p + 1) * Math.PI / 4)); sq.push(s || 0); }
  let e = 0, d = 1, rel = 1, bend = 1, sp = 0; const amp = vel * o.g / Math.sqrt(k), hi = o.hi * (0.55 + 0.45 * vel);
  for (let i = 0; i < n; i++) {
    if (!(i & 15)) { const t = i / SR, c = o.lo + (hi - o.lo) * (t < o.a ? t / o.a : Math.exp(-(t - o.a) / o.fd)); fl.set(clamp(c, 40, 16000), o.q || 0.7); fr.set(clamp(c, 40, 16000), o.q || 0.7); if (o.vib) bend = 1 + o.vib * Math.min(1, t * 1.6) * Math.sin(vp + t * TAU * 5.1); }
    if (i < A) e = i / A; else { d = o.s + (d - o.s) * dk; e = d; } if (i > held) rel *= rk;
    let l = 0, r = 0;
    for (let j = 0; j < k; j++) { const w = dt[j] * bend; let p = ph[j] + w; if (p >= 1) p -= 1; ph[j] = p; let x = 2 * p - 1; if (p < w) { const q = p / w; x -= q + q - q * q - 1; } else if (p > 1 - w) { const q = (p - 1) / w; x -= q * q + q + q + 1; }
      if (sq[j]) { let p2 = p + 0.5; if (p2 >= 1) p2 -= 1; let y = 2 * p2 - 1; if (p2 < w) { const q = p2 / w; y -= q + q - q * q - 1; } else if (p2 > 1 - w) { const q = (p2 - 1) / w; y -= q * q + q + q + 1; } x -= y; } l += x * gl[j]; r += x * gr[j]; }
    if (o.sub) { sp += f * bend / SR; const s = Math.sin(TAU * sp) * o.sub; l += s; r += s; }
    const g = amp * e * rel; L[i0 + i] += fl.run(l) * g; R[i0 + i] += fr.run(r) * g;
  }
}
// Struck string or bar: partials [ratio, level, decay seconds]; held: seconds until it is damped.
export function struck(out, sr, i0, f, amp, parts, held = 1e9) { const damp = Math.exp(-1 / (0.09 * sr)), off = held * sr; for (const [q, g, d] of parts) { if (f * q > sr * 0.45) continue; const w = TAU * f * q / sr, c = 2 * Math.cos(w), k = Math.exp(-1 / (d * sr)), n = Math.min(out.length - i0, Math.round(d * sr * 7)); let y1 = 0, y2 = -Math.sin(w), e = amp * g; for (let i = 0; i < n; i++) { out[i0 + i] += y1 * e * Math.min(1, i / 60); const y = c * y1 - y2; y2 = y1; y1 = y; e *= k; if (i > off) e *= damp; } } }
const PIANO = [1, 2, 3, 4, 5, 6, 7].map((n) => [n * Math.sqrt(1 + 0.0004 * n * n), [1, .55, .3, .16, .1, .05, .03][n - 1], 1.5 / n ** 0.8]);
const make = (sec, f) => { const b = new Float32Array(Math.round(sec * SR)); f(b); const n = b.length, z = Math.min(n, 200); for (let i = 0; i < z; i++) b[n - 1 - i] *= i / z; return b; };
const put = ([L, R], s, t, g, pan = 0) => { const i0 = Math.max(0, Math.round(t * SR)), n = Math.min(s.length, L.length - i0), l = g * Math.cos((pan + 1) * Math.PI / 4) * 1.41, r = g * Math.sin((pan + 1) * Math.PI / 4) * 1.41; for (let i = 0; i < n; i++) { L[i0 + i] += s[i] * l; R[i0 + i] += s[i] * r; } };
function drumSkin(rnd, f, dec, slap) { // a big drum: a falling fundamental, the ring of the skin, the stick
  return make(dec * 5, (b) => { const F = new Svf().set(900, 0.8); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += f * (1 + 0.9 * Math.exp(-t / 0.022)) / SR; b[i] = Math.sin(TAU * p) * Math.exp(-t / dec) * Math.min(1, t / 0.0015); F.run(rnd() * 2 - 1); b[i] += F.lp * slap * Math.exp(-t / 0.02) + F.hp * slap * 0.25 * Math.exp(-t / 0.006); } struck(b, SR, 0, f, 0.3, [[1.5, 1.2, dec * .4], [1.99, 1, dec * .3], [2.42, .4, dec * .2], [3, .7, dec * .15], [4.5, .5, dec * .1]]); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * 1.4); });
}
const hiss = (rnd, sec, dec, lo, hi, a = 0.0008) => make(sec, (b) => { const H = new Svf().set(lo, 0.7), P = new Svf().set(hi, 0.7); for (let i = 0; i < b.length; i++) { const t = i / SR; H.run(rnd() * 2 - 1); b[i] = P.run(H.hp) * Math.min(1, t / a) * Math.exp(-t / dec); } });
const swell = (rnd, sec) => make(sec, (b) => { const H = new Svf(); for (let i = 0; i < b.length; i++) { const u = i / b.length; if (!(i & 63)) H.set(400 + 5200 * u * u, 0.6); H.run(rnd() * 2 - 1); b[i] = H.bp * u ** 3.2; } });
const crash = (rnd, dec) => make(dec * 4, (b) => { const H = new Svf().set(3000, 0.6), f = Array.from({ length: 14 }, () => 2100 + rnd() * 7000); for (let i = 0; i < b.length; i++) { const t = i / SR; H.run(rnd() * 2 - 1); b[i] = H.hp * 0.7 * Math.exp(-t / dec) + H.hp * Math.exp(-t / 0.03) * 0.5; } for (const q of f) struck(b, SR, 0, q, 0.05, [[1, 1, dec * (0.3 + rnd() * 0.7)]]); });

function* cornice(S, n, total) { // drums, low strings, long strings, horns and piano
  const beat = 60 / S.bpm, rnd = rand(96), drums = stem(total), low = stem(total), pads = stem(total), lead = stem(total), kicks = [], hum = (v) => v * (0.88 + rnd() * 0.2), late = () => rnd() * 0.009;
  const skins = {}, bigOn = (m) => (skins[m] ??= [0, 1].map(() => drumSkin(rnd, hz(m > 38 ? m - 12 : m), 0.3, 0.9))), mid = [0, 1, 2].map((i) => drumSkin(rnd, 73.4 + i * .5, 0.24, 0.9)), high = [0, 1, 2].map((i) => drumSkin(rnd, 146.8 + i, 0.13, 1)), stick = [0, 1, 2].map((i) => make(0.12, (b) => { struck(b, SR, 0, 900 + i * 60, 0.5, [[1, 1, .012], [2.7, .6, .007]]); })), shake = [0, 1, 2].map(() => hiss(rnd, 0.12, 0.022, 5200, 11000, 0.006)), snare = [0, 1, 2].map(() => { const h = hiss(rnd, 0.5, 0.085, 900, 7000); struck(h, SR, 0, 178, 0.5, [[1, 1, .06], [1.6, .5, .04]]); return h; }), ride = crash(rnd, 0.85), up = swell(rnd, beat * 4); yield;
  const cello = { osc: [[-7, -.35], [6, .3], [0, 0, 0, .8]], a: .01, d: .12, s: .2, r: .035, lo: 900, hi: 7000, fd: .1, g: .5 }, bass = { osc: [[-4, 0], [4, 0]], a: .02, d: .2, s: .35, r: .06, lo: 260, hi: 1800, fd: .16, g: .42, sub: .5 }, sect = { osc: [[-11, -.8], [9, .8], [-4, .35], [5, -.35]], a: .5, d: 2, s: .85, r: .32, lo: 2600, hi: 4200, fd: 2.5, g: .2, vib: .0022 }, horn = { osc: [[-5, -.25], [5, .25], [0, 0]], a: .07, d: .5, s: .75, r: .16, lo: 1500, hi: 5200, fd: .5, g: .36, vib: .0025 };
  const accent = { 0: 0, 3: 1, 6: 2, 9: 3, 12: 2, 14: 1 };
  for (let b = 0; b < S.bars.length; b++) {
    const [root, pc, voice] = S.chords[S.bars[b]], t = b * 4 * beat, B = b >= 8 && b < 16, brk = b >= 16 && b < 20, build = b >= 20, rise = build ? (b - 20) / 4 : 0, last = b % 4 === 3;
    const big = bigOn(root), tones = [0, 1, 2, 3].map((i) => { const r = root < 38 ? root + 12 : root; return i === 3 ? r + 12 : r + ((pc[i] - r) % 12 + 12) % 12; });
    if (!brk) for (let s = 0; s < 16; s++) { const ac = s in accent; if (build && b < 22 && s % 2) continue; const v = hum(ac ? 0.95 : 0.5) * (B ? 1 : build ? 0.55 + rise * 0.5 : 0.85); synth(low, t + s * beat / 4 + late(), beat * (ac ? 0.22 : 0.15), ac ? tones[accent[s]] : tones[0], v, cello, rnd); if (ac) synth(low, t + s * beat / 4 + late(), beat * 0.3, root, v * 0.8, bass, rnd); }
    else synth(low, t, beat * 3.8, root, 0.55, { ...bass, a: .2, s: .8, hi: 420 }, rnd);
    for (const m of voice) synth(pads, t + rnd() * 0.02, beat * 4 - 0.05, m, hum(B ? 0.85 : brk ? 0.75 : build ? 0.55 + rise * 0.4 : 0.6), B ? { ...sect, hi: 6500, lo: 3800 } : sect, rnd);
    if (B || build) for (const m of voice.slice(1)) synth(pads, t + rnd() * 0.02, beat * 4 - 0.05, m + 12, 0.3 + rise * 0.3, sect, rnd);
    // drums
    const D = (list, set, g, pan) => { for (const [s, v] of list) put(drums, set[Math.floor(rnd() * set.length)], t + s * beat / 4 + (s ? late() : 0), hum(v) * g, pan + (rnd() - 0.5) * 0.2); };
    if (!brk && !build) { D(b % 2 ? [[0, 1], [6, .7], [10, .8]] : [[0, 1], [3, .55], [8, .85], [11, .6]], big, 0.8, 0); kicks.push(t); D(b % 2 ? [[3, .6], [8, .85], [12, .7], [14, .8], [15, .6]] : [[6, .7], [10, .5], [12, .8], [14, .6]], mid, 0.5, -0.3); D(last ? [[9, .5], [11, .6], [12, .7], [13, .75], [14, .85], [15, .95]] : [[5, .4], [7, .45], [13, .5]], high, 0.36, 0.4); D(Array.from({ length: 16 }, (_, s) => [s, s % 4 === 0 ? .8 : s % 2 ? .35 : .55]), shake, B ? 0.24 : 0.15, 0.25); }
    if (B) { D([[4, .9], [12, 1]], snare, 0.5, 0.05); D([[4, 1], [12, 1]], mid, 0.42, 0.1); if (b === 8 || b === 12) put(drums, ride, t, 0.42, 0.15); }
    if (brk) { D([[0, .8], [2, .45]], big, 0.42, 0); D([[7, .4], [10, .3], [15, .35]], stick, 0.12, 0.5); }
    if (build) { D([[0, 1], [8, .8]], big, 0.55 + rise * 0.3, 0); kicks.push(t); const step = b < 22 ? 2 : 1; for (let s = 0; s < 16; s += step) { const u = (rise * 16 + s / 4) / 16; D([[s, 0.3 + 0.7 * u]], snare, 0.12 + 0.36 * u, 0.1); if (s % 4 === 2 || b === 23) D([[s, .5 + .5 * u]], high, 0.3 + 0.12 * u, -0.35); } }
    if (b === 7 || b === 23) put(drums, up, t, 0.55); if (b === 0) put(drums, ride, t, 0.36, -0.15); if (b === 15) put(drums, ride, t + beat * 2, 0.18, 0.3); yield;
  }
  for (const [q, m, d] of notes(S.parts.hint)) synth(lead, q * beat + late(), d * beat * 0.95, m - 12, hum(0.62), { ...horn, hi: 3000, lo: 1100 }, rnd);
  for (const [q, m, d] of notes(S.parts.tune)) { synth(lead, q * beat + late(), d * beat * 0.93, m, hum(0.95), horn, rnd); synth(lead, q * beat + late(), d * beat * 0.93, m - 12, hum(0.7), horn, rnd); synth(pads, q * beat + late(), d * beat * 0.98, m + 12, hum(0.42), { ...sect, a: .09, hi: 8000, lo: 5000 }, rnd); } yield;
  const key = make(total / SR - 40 * beat, (b) => { for (const [q, m, d] of notes(S.parts.piano)) { const at = (q - 40) * beat + late(); struck(b, SR, Math.round(at * SR), hz(m), hum(0.34), PIANO, d * beat); if (d >= 2) struck(b, SR, Math.round((at + beat) * SR), hz(m - 12), hum(0.12), PIANO, beat); } }); put(lead, key, 40 * beat, 0.8, 0.1); yield;
  for (const [q, m, d] of notes(S.parts.climb)) { const v = 0.5 + (q - 80) / 16 * 0.45; synth(lead, q * beat, d * beat * 0.98, m, v, { ...horn, a: .35 }, rnd); synth(pads, q * beat, d * beat * 0.98, m + 12, v * 0.6, { ...sect, a: .3 }, rnd); }
  return { drums, low, pads, lead, kicks, hall: echo(SR, 2.8, 9, 4800) };
}

function* lift(S, n, total) { // gated drums, round bass, soft pads, a plucked figure and the tune
  const beat = 60 / S.bpm, rnd = rand(104), drums = stem(total), low = stem(total), pads = stem(total), lead = stem(total), arp = stem(total), kicks = [], hum = (v) => v * (0.9 + rnd() * 0.16), late = () => rnd() * 0.006;
  const kick = make(0.45, (b) => { let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (47 + 95 * Math.exp(-t / 0.028)) / SR; b[i] = Math.tanh(1.5 * Math.sin(TAU * p) * Math.exp(-t / 0.13)) + (rnd() * 2 - 1) * 0.16 * Math.exp(-t / 0.003); } });
  const gated = [0, 1, 2].map((j) => make(0.42, (b) => { const F = new Svf(); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (178 + j + 90 * Math.exp(-t / 0.012)) / SR; if (!(i & 31)) F.set(6500 - 3800 * Math.min(1, t / 0.22), 0.6); F.run(rnd() * 2 - 1); const gate = t < 0.2 ? 0.5 + 0.5 * Math.exp(-t / 0.05) : Math.exp(-(t - 0.2) / 0.018) * 0.5; b[i] = Math.sin(TAU * p) * 0.55 * Math.exp(-t / 0.07) + F.lp * 0.62 * gate; } })), hat = [0, 1, 2].map(() => hiss(rnd, 0.11, 0.018, 7000, 14000)), open = hiss(rnd, 0.4, 0.09, 6500, 13000), toms = [146.8, 110, 82.4].map((f) => drumSkin(rnd, f, 0.16, 0.5)), wash = crash(rnd, 0.9), up = swell(rnd, beat * 8); yield;
  const bass = { osc: [[-4, 0], [4, 0], [0, 0, 1, .6]], a: .004, d: .16, s: .5, r: .03, lo: 420, hi: 3200, fd: .12, q: 1.3, g: .42, sub: .6 }, soft = { osc: [[-9, -.8], [8, .8], [-3, .3], [4, -.3]], a: .28, d: 1.5, s: .85, r: .4, lo: 2200, hi: 3600, fd: 1.6, g: .22, vib: .001 }, pluck = { osc: [[-4, -.2, 1], [5, .2]], a: .002, d: .1, s: .06, r: .05, lo: 1100, hi: 9000, fd: .08, q: 1.2, g: .34 }, tune = { osc: [[-6, -.2], [6, .2], [0, 0, 1, .5]], a: .018, d: .5, s: .72, r: .09, lo: 3000, hi: 7500, fd: .4, q: .9, g: .34, vib: .0042 }, bell = { osc: [[-3, -.3, 1], [3, .3, 1]], a: .03, d: .7, s: .45, r: .25, lo: 1600, hi: 4200, fd: .6, g: .24, vib: .002 };
  for (let b = 0; b < S.bars.length; b++) {
    const [root, pc, voice] = S.chords[S.bars[b]], t = b * 4 * beat, B = (b >= 8 && b < 16) || b >= 24, brk = b >= 16 && b < 20, build = b >= 20 && b < 24, u = build ? (b - 20) / 4 : 0, D = (list, set, g, pan = 0) => { for (const [s, v] of list) put(drums, set[Math.floor(rnd() * set.length)], t + s * beat / 4 + (s % 8 ? late() : 0), hum(v) * g, pan); };
    if (!brk) { const oct = root + 12, line = b % 2 ? [root, root, oct, root, root, root, oct, root] : [root, root, oct, root, root, oct, root, oct]; line.forEach((m, i) => synth(low, t + i * beat / 2 + late(), beat * (i % 2 ? 0.3 : 0.4), m, hum(i % 2 ? 0.72 : 0.95) * (build ? 0.6 + 0.4 * u : 1), bass, rnd)); } else synth(low, t, beat * 3.7, root, 0.6, { ...bass, a: .12, s: .9, hi: 420 }, rnd);
    for (const m of voice) synth(pads, t + rnd() * 0.02, beat * 4 - 0.06, m, hum(B ? 0.85 : 0.72), B ? { ...soft, hi: 5200, lo: 3000 } : soft, rnd);
    const tones = voice.map((m) => m + 12), order = [0, 2, 1, 3, 2, 1, 3, 2]; for (let s = 0; s < 16; s++) { if (!(B || build || b >= 4) && s % 2) continue; synth(arp, t + s * beat / 4 + late(), beat * 0.2, tones[order[(s + (b % 2) * 3) % 8]], hum(s % 4 === 0 ? 0.8 : s % 2 ? 0.45 : 0.62) * (B ? 0.7 : build ? 0.5 + u * 0.6 : 0.85), pluck, rnd); }
    if (!brk) { const K = build ? [0, 4, 8, 12] : b % 2 ? [0, 7, 10] : [0, 8, 10]; for (const s of K) { put(drums, kick, t + s * beat / 4, 0.72 * (s === 7 || s === 10 ? 0.85 : 1)); kicks.push(t + s * beat / 4); } }
    if (!brk && !build) { D([[4, .95], [12, 1]], gated, 0.62, 0.04); D(Array.from({ length: B ? 16 : 8 }, (_, i) => { const s = B ? i : i * 2; return [s, s % 4 === 2 ? 1 : s % 2 ? .35 : .6]; }), hat, 0.27, 0.22); if (B) D([[14, .7]], [open], 0.22, 0.22); }
    if (b === 7 || b === 15 || b === 31) [[8, 0], [9, 0], [10, 0], [12, 1], [13, 1], [14, 2], [15, 2]].forEach(([s, k], i) => put(drums, toms[k], t + s * beat / 4 + late(), hum(0.42 + i * 0.03), k * 0.35 - 0.35));
    if (build) { const step = b < 22 ? 4 : b < 23 ? 2 : 1; for (let s = b < 22 ? 4 : 0; s < 16; s += step * (b < 22 ? 2 : 1)) D([[s, 0.5 + (u + s / 64) * 0.5]], gated, 0.2 + 0.32 * (u + s / 64)); } if (brk) D([[0, .5], [6, .3], [8, .4], [14, .3]], hat, 0.16, 0.3);
    if (b === 0 || b === 8 || b === 24) put(drums, wash, t, 0.3, 0.1); if (b === 22 || b === 6) put(drums, up, t, b === 22 ? 0.45 : 0.2); yield;
  }
  for (const [q, m, d] of notes(S.parts.soft)) synth(lead, q * beat + late(), d * beat * 0.95, m, hum(0.8), bell, rnd);
  for (const [q, m, d] of notes(S.parts.tune)) { synth(lead, q * beat + late(), d * beat * 0.92, m, hum(0.92), tune, rnd); if (q >= 96) synth(lead, q * beat + late(), d * beat * 0.92, m - 12, hum(0.5), bell, rnd); }
  return { drums, low, pads, lead, arp, kicks, hall: echo(SR, 2, 9, 4800) };
}

function* serac(S, n, total) { // slow and heavy: a dusty kit, a bass that leans on the beat, electric piano, dark strings, a lone horn line
  const beat = 60 / S.bpm, rnd = rand(84), drums = stem(total), low = stem(total), pads = stem(total), keys = stem(total), lead = stem(total), kicks = [], hum = (v) => v * (0.86 + rnd() * 0.24), late = () => rnd() * 0.012, swing = (s) => (s + (s % 2 ? 0.24 : 0)) * beat / 4;
  const crush = (b) => { let h = 0; for (let i = 0; i < b.length; i++) { if (!(i % 3)) h = Math.round(b[i] * 90) / 90; b[i] = h * 0.7 + b[i] * 0.3; } return b; }; // an old sampler
  const kick = crush(make(0.6, (b) => { let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (44 + 88 * Math.exp(-t / 0.024)) / SR; b[i] = Math.tanh(1.9 * Math.sin(TAU * p) * Math.exp(-t / 0.17)) * 0.95 + (rnd() * 2 - 1) * 0.12 * Math.exp(-t / 0.004); } })), snare = [0, 1, 2].map((j) => crush(make(0.6, (b) => { const F = new Svf().set(3400, 0.6), G = new Svf().set(1500, 0.9); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, q = rnd() * 2 - 1; p += (168 + j * 2 + 60 * Math.exp(-t / 0.014)) / SR; F.run(q); G.run(q); b[i] = Math.sin(TAU * p) * 0.6 * Math.exp(-t / 0.075) + F.lp * 0.55 * Math.exp(-t / 0.10) + G.bp * 0.5 * Math.exp(-t / 0.05); } }))), hat = [0, 1, 2, 3].map(() => crush(hiss(rnd, 0.16, 0.024, 5200, 9500))), open = crush(hiss(rnd, 0.5, 0.13, 4800, 9000)), rim = make(0.12, (b) => struck(b, SR, 0, 1050, 0.5, [[1, 1, .014], [1.7, .6, .01], [3.1, .3, .005]])), wash = crash(rnd, 1.3), up = swell(rnd, beat * 4), gong = make(5, (b) => { for (const [q, g] of [[1, 1], [1.41, .6], [1.93, .5], [2.57, .4], [3.3, .3]]) struck(b, SR, 0, 58 * q, g * 0.4, [[1, 1, 1.4 / q], [1.004, .8, 1.2 / q]]); }); yield;
  for (let t = 0; t < total / SR - TAIL; t += 0.02 + rnd() * 0.26) { const i = Math.round(t * SR), g = 0.012 + 0.05 * rnd() ** 5, k = rnd(); for (let j = 0; j < 26; j++) { const x = (rnd() * 2 - 1) * g * Math.exp(-j / 6); drums[0][i + j] += x * (1 - k * 0.6); drums[1][i + j] += x * (0.4 + k * 0.6); } } // dust in the groove
  const bass = { osc: [[-3, 0], [3, 0], [0, 0, 1, .4]], a: .012, d: .4, s: .7, r: .07, lo: 260, hi: 1500, fd: .18, q: 1.1, g: .44, sub: .75 }, strings = { osc: [[-13, -.8], [11, .8], [-5, .3], [6, -.3]], a: .7, d: 2, s: .85, r: .6, lo: 1100, hi: 2100, fd: 2.4, g: .2, vib: .003 }, horn = { osc: [[-5, -.12], [5, .12], [0, 0, 1, .35]], a: .06, d: .6, s: .72, r: .22, lo: 1100, hi: 3300, fd: .5, q: .8, g: .36, vib: .006 }, EP = [[1, 1, 1.1], [1.002, .5, 1.4], [2, .24, .5], [3.01, .10, .3], [14.1, .05, .035]];
  const line = { 0: 0, 3: 0, 6: 12, 7: 10, 10: 0, 13: 7 }, walk = { 0: 0, 5: 0, 8: 7, 11: 12, 14: 7 };
  for (let b = 0; b < S.bars.length; b++) {
    const [root, pc, voice] = S.chords[S.bars[b]], t = b * 4 * beat, B = b >= 8 && b < 16, brk = b >= 16 && b < 20, last = b % 8 === 7, in5 = (m) => pc.includes((root + m) % 12) ? m : 0, D = (list, set, g, pan = 0) => { for (const [s, v] of list) put(drums, set[Math.floor(rnd() * set.length)], t + swing(s) + late() * (s ? 1 : 0), hum(v) * g, pan); };
    const riff = b % 2 ? walk : line; if (brk) synth(low, t, beat * 3.7, root, 0.7, { ...bass, a: .1, hi: 420 }, rnd); else for (const [s, m] of Object.entries(riff)) synth(low, t + swing(+s) + 0.012, beat * (s === '0' ? 0.62 : 0.34), root + in5(m), hum(+s ? 0.72 : 0.95), bass, rnd);
    if (b >= 2) for (const m of voice) synth(pads, t + rnd() * 0.03, beat * 4 - 0.05, m + (B && m < 56 ? 12 : 0), hum(B ? 0.8 : brk ? 0.9 : 0.5), strings, rnd);
    const stab = brk ? [[0, .8]] : b % 2 ? [[0, .8], [6, .4], [10, .6]] : [[0, .9], [7, .5]]; for (const [s, v] of stab) voice.forEach((m, i) => { const at = Math.round((t + swing(s) + i * 0.009 + late()) * SR), k = 0.5 + (i - 1.5) * 0.18; struck(keys[0], SR, at, hz(m + 12), hum(v) * 0.15 * (1 - k * 0.6), EP, beat * 1.7); struck(keys[1], SR, at, hz(m + 12), hum(v) * 0.15 * (0.4 + k * 0.6), EP, beat * 1.7); });
    if (!brk) { const K = b % 2 ? [[0, 1], [3, .5], [7, .75], [10, .9]] : [[0, 1], [7, .8], [10, .95]]; for (const [s, v] of K) { put(drums, kick, t + swing(s), 0.92 * v); kicks.push(t + swing(s)); } D([[4, 1], [12, 1]], snare, 0.80, 0.03); D([[9, .22], [15, last ? .5 : .16]], snare, 0.55, -0.05); if (last) D([[13, .5], [14, .7]], snare, 0.6, 0.1); }
    if (b >= 1 && !brk) { D([0, 2, 3, 4, 6, 8, 10, 11, 12, 14].map((s) => [s, s % 4 === 2 ? .9 : s % 2 ? .35 : .6]), hat, 0.28, 0.25); if (b % 4 === 3) D([[14, .7]], [open], 0.26, 0.25); } if (brk) D([[4, .7], [12, .8], [15, .3]], [rim], 0.34, -0.3);
    if (b === 0 || b === 8 || b === 16) put(drums, gong, t, b === 16 ? 0.5 : 0.34, -0.1); if (b === 8 || b === 20) put(drums, wash, t, 0.26, 0.2); if (b === 7 || b === 19) put(drums, up, t, 0.34); yield;
  }
  for (const [q, m, d] of notes(S.parts.bell)) for (const k of [0, 1]) struck(lead[k], SR, Math.round((q * beat + late()) * SR), hz(m + (m > 80 ? 0 : 12)), hum(0.20) * (k ? 1 : 0.7), [[1, 1, 1.6], [2.76, .30, .5], [5.4, .12, .2]], d * beat * 1.5); // glass, far off
  for (const [q, m, d] of notes(S.parts.tune)) synth(lead, q * beat + late() + 0.02, d * beat * 0.94, m, hum(0.85), horn, rnd); for (const [q, m, d] of notes(S.parts.deep)) { synth(lead, q * beat, d * beat * 0.97, m - 12, hum(0.7), { ...horn, a: .2, hi: 1900 }, rnd); synth(pads, q * beat, d * beat, m, 0.55, strings, rnd); }
  return { drums, low, pads, keys, lead, kicks, hall: echo(SR, 3.2, 9, 3000) };
}

// A plucked string: a burst of noise going round a delay that dulls it a little every lap. pick: where along the string, hard: how bright.
function pluck(out, t0, m, dur, vel, { hard = 0.5, pick = 0.13, ring = 0.996, bend = 0 }, rnd) {
  const f = hz(m), N = SR / f, len = Math.ceil(N) + 4, d = new Float32Array(len), i0 = Math.round(t0 * SR), n = Math.min(out.length - i0, Math.round((dur + 0.12) * SR)), off = dur * SR, F = new Svf().set(900 + 7000 * hard * vel, 0.7), off2 = Math.round(N * pick), src = Array.from({ length: Math.round(N) }, () => { F.run(rnd() * 2 - 1); return F.lp; }); let w = 0, last = 0, e = 1, dc = 0;
  for (let i = 0; i < n; i++) { const back = (N - 0.5) * (1 - bend * Math.exp(-i / 900)), r = w - back + len * 4, k = Math.floor(r), u = r - k, y = d[k % len] * (1 - u) + d[(k + 1) % len] * u, x = (i < src.length ? src[i] : 0) - (i >= off2 && i - off2 < src.length ? src[i - off2] * 0.8 : 0), v = x + (y * 0.5 + last * 0.5) * ring; last = y; d[w] = v; w = (w + 1) % len; dc += (v - dc) * 0.002; if (i > off) e *= 0.9985; out[i0 + i] += (v - dc) * vel * e; }
}
function* hotlap(S, n, total) { // surf guitar at punk speed: wet lead, chopped chords, a bass played with a pick, a kit that never sits down
  const beat = 60 / S.bpm, rnd = rand(172), drums = stem(total), low = stem(total), chop = stem(total), lead = stem(total), kicks = [], hum = (v) => v * (0.88 + rnd() * 0.2), late = () => rnd() * 0.005;
  const kick = make(0.3, (b) => { let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (56 + 120 * Math.exp(-t / 0.014)) / SR; b[i] = Math.tanh(1.8 * Math.sin(TAU * p) * Math.exp(-t / 0.075)) + (rnd() * 2 - 1) * 0.3 * Math.exp(-t / 0.002); } }), snare = [0, 1, 2, 3].map((j) => make(0.36, (b) => { const H = new Svf().set(1500, 0.7), P = new Svf().set(9000, 0.6); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (205 + j * 3 + 90 * Math.exp(-t / 0.009)) / SR; H.run(rnd() * 2 - 1); P.run(H.hp); b[i] = Math.sin(TAU * p) * 0.6 * Math.exp(-t / 0.05) + P.lp * 0.62 * Math.exp(-t / 0.075); } })), hat = [0, 1, 2].map(() => hiss(rnd, 0.1, 0.02, 6500, 13000)), ride = [0, 1].map(() => make(0.8, (b) => { for (const q of [3100, 4470, 5230, 6890, 8120]) struck(b, SR, 0, q * (1 + rnd() * 0.01), 0.10, [[1, 1, .22]]); const h = hiss(rnd, 0.3, 0.05, 6000, 12000); for (let i = 0; i < h.length; i++) b[i] += h[i] * 0.5; })), toms = [164, 123, 92].map((f) => drumSkin(rnd, f, 0.15, 0.6)), wash = crash(rnd, 0.8), clap = [0, 1].map(() => make(0.2, (b) => { const F = new Svf().set(1500, 1.1); for (let i = 0; i < b.length; i++) { const t = i / SR; F.run(rnd() * 2 - 1); let e = 0; for (const q of [0, 0.011, 0.019]) if (t >= q) e += Math.exp(-(t - q) / (q > 0.015 ? 0.045 : 0.004)); b[i] = F.bp * e * 0.5; } })); yield;
  const guitarL = new Float32Array(total), guitarR = new Float32Array(total), bassy = new Float32Array(total), wet = new Float32Array(total);
  for (let b = 0; b < S.bars.length; b++) {
    const [root, pc, voice] = S.chords[S.bars[b]], t = b * 4 * beat, intro = b < 8, brk = b >= 16 && b < 24, fill = b % 8 === 7, D = (list, set, g, pan = 0) => { for (const [s, v] of list) put(drums, set[Math.floor(rnd() * set.length)], t + s * beat / 4 + late(), hum(v) * g, pan); };
    const five = pc[1] !== undefined ? 7 : 0, run = b % 2 ? [0, 0, 12, 0, five, five, 12, five] : [0, 0, 0, 0, 12, 12, five, five]; run.forEach((m, i) => pluck(bassy, t + i * beat / 2 + late(), root + 12 + m, beat * 0.46, hum(i % 2 ? 0.75 : 1), { hard: 0.42, pick: 0.09, ring: 0.994 }, rnd));
    const strum = brk ? [[0, 1, .9], [6, 1, .7], [12, 0, .6], [14, 0, .7]] : [[2, 1, .8], [4, 0, .4], [6, 1, .9], [10, 1, .8], [12, 0, .4], [14, 1, .95]]; if (!(b < 2)) for (const [s, down, v] of strum) (down ? voice : [...voice].reverse()).forEach((m, i) => { const at = t + s * beat / 4 + i * 0.006 + late(), l = brk && down ? beat * 1.2 : beat * 0.24; pluck(guitarL, at, m + 12, l, hum(v) * 0.6, { hard: 0.8, pick: 0.08, ring: 0.995 }, rnd); pluck(guitarR, at + 0.011, m + 12, l, hum(v) * 0.6, { hard: 0.7, pick: 0.16, ring: 0.995 }, rnd); });
    if (intro) { const low4 = [root + 24, root + 24, root + 36, root + 24, root + 31, root + 24, root + 36, root + 31]; for (let s = 0; s < 16; s++) pluck(wet, t + s * beat / 4 + late(), low4[s >> 1], beat * 0.22, hum(s % 4 ? 0.62 : 0.9), { hard: 0.7, pick: 0.12, ring: 0.993 }, rnd); } // the run down the low strings
    const K = brk ? [[0, 1], [6, .7], [8, .9], [14, .7]] : b % 2 ? [[0, 1], [6, .8], [8, 1], [10, .7]] : [[0, 1], [8, 1], [10, .8]]; for (const [s, v] of K) { put(drums, kick, t + s * beat / 4, 0.8 * v); kicks.push(t + s * beat / 4); }
    if (!fill) D(brk ? [[4, 1], [12, 1]] : [[4, 1], [6, .72], [12, 1]], snare, 0.66, 0.04); else { D([[4, 1], [6, .7], [8, .5], [9, .6]], snare, 0.6, 0.04); [[10, 0], [11, 0], [12, 1], [13, 1], [14, 2], [15, 2]].forEach(([s, k], i) => put(drums, toms[k], t + s * beat / 4, hum(0.5 + i * 0.03), k * 0.35 - 0.35)); }
    D([0, 2, 4, 6, 8, 10, 12, 14].map((s) => [s, s % 4 ? .6 : 1]), intro ? hat : ride, intro ? 0.34 : 0.42, 0.28); if (brk || b >= 28) D([[4, 1], [12, 1]], clap, 0.4, -0.2); if (b % 8 === 0) put(drums, wash, t, 0.42, -0.15); if (b === 16 || b === 28) put(drums, wash, t, 0.3, 0.3); yield;
  }
  for (const part of [S.parts.tune, S.parts.bridge]) for (const [q, m, d] of notes(part)) { const quick = d >= 2 && part === S.parts.tune, reps = quick ? Math.round(d * 4) : 1; for (let i = 0; i < reps; i++) pluck(wet, q * beat + i * beat / 4 + late(), m, quick ? beat * 0.24 : d * beat * 0.92, hum(quick ? 0.7 + 0.35 * i / reps : 1), { hard: 0.85, pick: 0.11, ring: 0.9975, bend: i ? 0 : 0.012 }, rnd); if (q >= 96) for (let i = 0; i < reps; i++) pluck(wet, q * beat + i * beat / 4 + 0.008, m + 12, quick ? beat * 0.24 : d * beat * 0.9, hum(0.42), { hard: 0.8, pick: 0.11, ring: 0.997 }, rnd); } yield;
  const amp = (x, drive, F) => { F.run(Math.tanh(x * drive) * 0.7); return F.lp; }, A = new Svf().set(5200, 0.8), B2 = new Svf().set(5000, 0.8), C = new Svf().set(5600, 1.1), E = new Svf().set(1900, 0.8), T = [0.0331, 0.0413, 0.0527].map((q) => Math.round(q * SR)); // small hot amplifiers
  for (let i = 0; i < total; i++) { chop[0][i] += amp(guitarL[i], 2.4, A) * 0.62; chop[1][i] += amp(guitarR[i], 2.4, B2) * 0.62; const l = amp(wet[i], 2.6, C) * (0.82 + 0.18 * Math.sin(TAU * i / SR * 6.2)); lead[0][i] += l * 0.62; lead[1][i] += l * 0.58; const y = amp(bassy[i], 1.8, E); low[0][i] += y * 0.8; low[1][i] += y * 0.8; if (!(i % 400000)) yield; }
  for (let i = total - 1; i > T[2]; i--) { lead[0][i] += lead[1][i - T[0]] * 0.20 + lead[1][i - T[2]] * 0.14; lead[1][i] += lead[0][i - T[1]] * 0.20; } // the spring in the back of the amplifier
  return { drums, low, chop, lead, kicks, hall: echo(SR, 1.5, 9, 7000) };
}
const TAIL = 5, PLAYERS = { cornice, lift, serac, hotlap };
export const loopSeconds = (id) => SCORES[id].bars.length * 240 / SCORES[id].bpm;
function begin(id) { const n = Math.round(loopSeconds(id) * SR); return PLAYERS[id](SCORES[id], n, n + TAIL * SR); }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = (e) => { const g = begin(e.data); let r; do r = g.next(); while (!r.done); self.postMessage(r.value, Object.values(r.value).flat().filter((x) => x.buffer).map((x) => x.buffer)); };
const nap = () => new Promise((r) => setTimeout(r, 0));
async function slowly(id) { const g = begin(id); for (;;) { const r = g.next(); if (r.done) return r.value; await nap(); } } // no worker: a bar at a time
const compose = (id) => new Promise((ok) => {
  let w; const plain = () => { w?.terminate(); w = null; ok(slowly(id)); };
  try { w = new Worker(new URL('./music.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { w.terminate(); ok(e.data); }; w.onerror = (e) => { e.preventDefault?.(); plain(); }; w.postMessage(id); } catch { plain(); }
});

// A room made from noise that gets darker as it fades.
export function echo(sr, sec, seed, dark) {
  const n = Math.round(sec * sr); return [0, 1].map((c) => { const d = new Float32Array(n), r = rand(seed + c * 77), F = new Svf(sr), H = new Svf(sr).set(130, 0.7); for (let i = 0; i < n; i++) { const t = i / sr; if (!(i & 63)) F.set(500 + dark * Math.exp(-t * 3 / sec), 0.6); H.run(r() * 2 - 1); d[i] = F.run(H.hp) * Math.exp(-t * 6.2 / sec) * Math.min(1, t / 0.012); } return d; });
}
export const fill = (c, chans, sr) => { const b = c.createBuffer(chans.length, chans[0].length, sr); chans.forEach((d, i) => (b.copyToChannel ? b.copyToChannel(d, i) : b.getChannelData(i).set(d))); return b; };
const Off = () => globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
const offline = (c) => new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); p?.then?.(ok, no); });
export const curve = (f, n = 2049) => Float32Array.from({ length: n }, (_, i) => f(i / (n - 1) * 2 - 1));

const MIX = { // level, room send, how deep the kick pushes it down, low cut, lift above 1.8 kHz
  cornice: { drums: [.46, .2, 1, 34, 5], low: [1.5, .16, .86, 36, 6], pads: [1.0, .32, .8, 150, 3], lead: [.95, .34, .92, 120, 3] },
  lift: { drums: [.82, .08, 1, 30, 3], low: [.78, .02, .62, 36, 3], pads: [1.0, .26, .5, 180, 3], lead: [1.0, .22, .9, 180, 2], arp: [.85, .26, .72, 260, 3] },
  serac: { drums: [.84, .10, 1, 40, 6], low: [.72, .0, .72, 42, 5], pads: [1.35, .40, .7, 160, 5], keys: [1.25, .30, .85, 180, 5], lead: [1.05, .42, .9, 200, 5] },
  hotlap: { drums: [.74, .09, 1, 32, 2], low: [.80, .02, .85, 40, 2], chop: [.50, .16, .95, 190, 2], lead: [.86, .30, 1, 200, 2] } };
export async function render(id) {
  const S = SCORES[id], beat = 60 / S.bpm, n = Math.round(loopSeconds(id) * SR), total = n + TAIL * SR, parts = await compose(id), c = new (Off())(2, total, SR), bus = c.createGain(), shape = c.createWaveShaper(), hall = c.createConvolver(), wet = c.createGain();
  shape.curve = curve((x) => Math.tanh(x * 1.15) / 1.15); bus.gain.value = { lift: 0.6, serac: 0.58, hotlap: 0.62 }[id] ?? 0.52; bus.connect(shape).connect(c.destination); hall.buffer = fill(c, parts.hall, SR); wet.gain.value = 1; hall.connect(wet).connect(bus);
  for (const [name, [g, send, duck, cut, shine]] of Object.entries(MIX[id])) {
    const b = fill(c, parts[name], SR); parts[name] = null; await nap();
    const s = c.createBufferSource(), v = c.createGain(), hp = c.createBiquadFilter(), w = c.createGain(); s.buffer = b; hp.type = 'highpass'; hp.frequency.value = cut; v.gain.value = g; w.gain.value = send; const sh = c.createBiquadFilter(); sh.type = 'highshelf'; sh.frequency.value = 1800; sh.gain.value = shine; let end = s.connect(hp).connect(sh);
    if (id === 'lift' && (name === 'pads' || name === 'low')) { const lp = c.createBiquadFilter(), at = (bar) => bar * 4 * beat, open = name === 'pads' ? 9000 : 5000; lp.type = 'lowpass'; lp.frequency.value = open; lp.frequency.setValueAtTime(open, at(16)); lp.frequency.linearRampToValueAtTime(name === 'pads' ? 1800 : 600, at(16) + 0.4); lp.frequency.setValueAtTime(name === 'pads' ? 1800 : 600, at(20)); lp.frequency.exponentialRampToValueAtTime(open * 1.4, at(24)); end = end.connect(lp); }
    if (duck < 1) { const k = c.createGain(); for (const t of parts.kicks) { k.gain.setTargetAtTime(duck, t, 0.006); k.gain.setTargetAtTime(1, t + 0.05, id === 'lift' ? 0.11 : 0.2); } end = end.connect(k); }
    if (name === 'pads' || name === 'arp') { // chorus: two short delays that drift against each other
      const dry = end, sum = c.createGain(), m = c.createChannelMerger(2), sp = c.createChannelSplitter(2); dry.connect(sum); dry.connect(sp); [0.013, 0.019].forEach((d, i) => { const dl = c.createDelay(0.05), lfo = c.createOscillator(), depth = c.createGain(); dl.delayTime.value = d; lfo.frequency.value = 0.43 + i * 0.2; depth.gain.value = 0.0024; lfo.connect(depth).connect(dl.delayTime); lfo.start(); sp.connect(dl, i); dl.connect(m, 0, 1 - i); }); const cg = c.createGain(); cg.gain.value = 0.6; m.connect(cg).connect(sum); end = sum; }
    end.connect(v); v.connect(bus); v.connect(w).connect(hall);
    if (id === 'lift' && (name === 'lead' || name === 'arp')) { const dl = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(), eg = c.createGain(); dl.delayTime.value = beat * 0.75; fb.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 2400; eg.gain.value = name === 'lead' ? 0.24 : 0.3; v.connect(dl); dl.connect(lp); lp.connect(fb).connect(dl); lp.connect(eg).connect(bus); }
    s.start();
  }
  const y = await offline(c); await nap(); return fold(y, n);
}
// What rings on past the last bar is laid over the first, so the loop has no edge.
async function fold(y, n) { const C = Off(), out = new C(2, 1, SR).createBuffer(2, n, SR); for (let k = 0; k < 2; k++) { const a = y.getChannelData(k), d = out.getChannelData(k); d.set(a.subarray(0, n)); for (let i = n; i < a.length; i++) d[i - n] += a[i]; await nap(); } return out; }

// The band's song: whole bars, joined just ahead of the beat. Twice as recorded, then once with the filter closing and opening like a DJ's hand.
export async function loopSong(buf, first, bpm) {
  const bar = 240 / bpm, fit = Math.floor((buf.duration - first + 0.03) / bar), bars = fit >= 4 ? fit - fit % 4 : Math.max(1, fit), len = bars * bar, passes = 3, X = Math.min(0.018, first), n = Math.round(len * passes * SR), c = new (Off())(2, n, SR);
  const one = (at, from, dur, node, fadeIn) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.connect(g).connect(node); if (fadeIn) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + X); } if (dur > X * 2) { g.gain.setValueAtTime(1, at + dur - X); g.gain.linearRampToValueAtTime(0, at + dur); } s.start(at, from, dur + 0.01); };
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1; lp.connect(c.destination); const t = len * 2; lp.frequency.setValueAtTime(20000, 0); lp.frequency.setValueAtTime(20000, t); lp.frequency.exponentialRampToValueAtTime(750, t + bar * bars / 4); lp.frequency.setValueAtTime(750, t + bar * bars / 2); lp.frequency.exponentialRampToValueAtTime(20000, t + len - 0.02);
  one(0, first, len, c.destination, false); one(len - X, first - X, len + X, c.destination, true); one(len * 2 - X, first - X, len + X, lp, true); if (X > 0) one(len * 3 - X, first - X, X, c.destination, true); return offline(c);
}
