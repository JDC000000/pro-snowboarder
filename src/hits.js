// Which moments get a drawing, which drawing is up at a given age, and where they go in a film. Plain sums: no graphics, no clock.
import { trickName } from './tricks.js';

export const LEVELS = ['Full', 'Light', 'Off'], TWOS = 12;
// last: seconds the ink stays. text: seconds the lettering stays. freeze: seconds the ride holds its breath, at least and at most. rank: a stronger moment pushes out a weaker one, never the other way round.
export const KINDS = {
  grab: { id: 1, last: 0.10, rank: 1 }, air: { id: 0, last: 0.17, rank: 2 }, star: { id: 3, last: 0.25, rank: 3, text: 0.75 }, close: { id: 4, last: 0.17, rank: 3 }, cleared: { id: 5, last: 0.18, rank: 4, text: 0.75 },
  stomp: { id: 2, last: 0.18, rank: 5, text: 0.70, freeze: [0.06, 0.09] }, signature: { id: 8, last: 0.50, rank: 6, text: 0, freeze: [0.06, 0.09] }, slam: { id: 6, last: 0.18, rank: 7, freeze: [0.05, 0.07] }, buried: { id: 7, last: 1.10, rank: 9, freeze: [0.08, 0.09] },
  poster: { id: 9, last: 99, rank: 8, text: 99 }, // the held last frame of a film, printed
};
const BIG = /stomp|signature|slam|buried|close/, APART = 0.36, c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const freezeFor = (kind, power = 1) => { const f = KINDS[kind]?.freeze; return f ? f[0] + (f[1] - f[0]) * c01(power) : 0; };
// Decides whether a hit may be drawn: at most three large ones start in any second, and nothing interrupts something stronger.
export function makeGate() {
  let last = null, bigs = [], frozeAt = -9; return {
    reset() { last = null; bigs = []; frozeAt = -9; },
    take(kind, t) { const K = KINDS[kind]; if (!K) return null; if (t < (last?.t ?? -1)) this.reset(); if (last && t - last.t < last.K.last && K.rank < last.K.rank) return null; if (BIG.test(kind)) { bigs = bigs.filter((q) => t - q < 1); if (bigs.length >= 3 || (bigs.length && t - bigs[bigs.length - 1] < APART && K.rank < 9)) return null; bigs.push(t); } last = { t, K }; const froze = !!K.freeze && t - frozeAt > 0.8; if (froze) frozeAt = t; return { K, froze }; },
  };
}
// Which drawing is up at this age: n counts them, k is how far through it is. Null when the ink is gone.
export function drawing(kind, age) { const K = KINDS[kind]; if (!K || age < 0) return null; const n = Math.floor(age * TWOS + 1e-6), ink = age < K.last, text = !!K.text && age < K.text; return ink || text ? { id: K.id, n, k: Math.min(1, n / TWOS / K.last), ink, text } : null; }

// Where the drawings of a film go: a list of { at (clip seconds), kind, power, text, run (run seconds) }. Few of them: the best trick, the cut out of the title, a fall, the slide.
export function punchesOf(rec, edit) {
  if (!edit) return []; const beat = 60 / edit.bpm, out = [], when = (s, t) => { const k = s.srcKeys; for (let i = 1; i < k.length; i++) if (k[i][1] >= t - 1e-6 && k[i][1] > k[i - 1][1]) return k[i - 1][0] + (k[i][0] - k[i - 1][0]) * (t - k[i - 1][1]) / (k[i][1] - k[i - 1][1]); return null; };
  const add = (s, t, kind, power, more = {}) => { const at = when(s, t); if (at !== null && at >= s.beat0 * beat - 1e-6 && at < (s.beat0 + s.beats) * beat - 0.1) out.push({ at, kind, power, text: '', run: t, ...more }); };
  const tricks = edit.shots.filter((s) => s.moment.type === 'trick' && !s.hero && s.moment.trick?.score > 0).sort((a, b) => b.moment.worth - a.moment.worth).slice(0, 2);
  for (const s of edit.shots) { const m = s.moment, T = m.trick;
    if (m.type === 'dropin') out.push({ at: s.beat0 * beat, kind: 'air', power: 0.8, text: '', run: s.t0 });
    else if (m.type === 'angle' && T) { add(s, T.t0 + 0.04, 'air', 0.9); add(s, T.t1, 'stomp', 0.9, { text: trickName(T) }); }
    else if (s.hero && T) { const mid = T.grab && T.grabHold ? T.grabStart + T.grabHold * 0.3 : (T.t0 + T.t1) / 2; if (T.sig || T.score > 40) add(s, Math.max(T.t0 + 0.05, Math.min(T.t1 - 0.3, mid)), 'signature', 1); else if (T.grab) add(s, mid, 'grab', 1); add(s, T.t1, 'stomp', 1); }
    else if (tricks.includes(s)) add(s, T.t1, 'stomp', 0.55);
    else if (m.type === 'bail') add(s, m.at, 'slam', 0.8);
    else if (m.type === 'slab') add(s, m.at, 'close', 0.8);
    else if (m.type === 'buried') add(s, m.at, 'buried', 1);
    if (s.end === 'ink' && s.freezeAt !== null) out.push({ at: s.freezeAt + 0.45 * beat, kind: 'poster', power: 1, text: '', run: s.t1 });
  }
  return out.sort((a, b) => a.at - b.at);
}
export const punchAt = (list, clip) => { let best = null; for (const h of list) if (clip >= h.at - 1e-4 && drawing(h.kind, clip - h.at) && (!best || KINDS[h.kind].rank >= KINDS[best.kind].rank)) best = h; return best; };

