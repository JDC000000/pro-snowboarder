// The run on tape: 60 snapshots a second in one flat array, plus the events.
import { EXACT as Math } from './exact.js';
export const F = 24, RATE = 60, MAXT = 300;
export const MODES = ['ground', 'air', 'bail', 'done', 'rail'];

// What is kept is what is shown. Two things in the ride are right for the sums and wrong for the eye, and are eased here: a step in which the board stood still
// (a pop costs one step of travel, 20 cm at speed), and a board that turns further in one sixtieth than any body could.
const EASE = Math.exp(-1 / (0.11 * RATE)), TURN = 0.21; // how fast a lost piece of travel is made up; the most the board may turn between two snapshots (12 degrees)
const q0 = [0, 0, 0, 1];
export function makeRecorder() {
  const data = new Float32Array(F * (RATE * MAXT + 4)), off = new Float32Array(3 * (RATE * MAXT + 4)); // off: how far each kept place lies from the true one
  const rec = {
    data, count: 0, events: [],
    push(s) {
      if (rec.count >= RATE * MAXT + 4) return;
      const i = rec.count++, o = i * F, a = o - F, e = i * 3, d = data, mode = MODES.indexOf(s.mode); let qx = s.q[0], qy = s.q[1], qz = s.q[2], qw = s.q[3]; off[e] = off[e + 1] = off[e + 2] = 0;
      if (i) {
        const dt = s.t - d[a], X = s.p[0] - d[a + 1] + off[e - 3], Y = s.p[1] - d[a + 2] + off[e - 2], Z = s.p[2] - d[a + 3] + off[e - 1], went = Math.sqrt(X * X + Y * Y + Z * Z), v = Math.sqrt(Math.pow(s.v[0], 2) + Math.pow(s.v[1], 2) + Math.pow(s.v[2], 2));
        if (dt > 0 && dt < 0.03 && went < v * dt + 1) { // not a cut
          for (let k = 0; k < 3; k++) off[e + k] = off[e + k - 3] * EASE;
          if (mode === 1 && d[a + 11] !== 1 && v > 3 && went < v * dt * 0.8) { const lost = v * dt - went, k = lost / v; off[e] += s.v[0] * k; off[e + 1] += s.v[1] * k; off[e + 2] += s.v[2] * k; }
          let dot = qx * d[a + 4] + qy * d[a + 5] + qz * d[a + 6] + qw * d[a + 7]; const sg = dot < 0 ? -1 : 1; qx *= sg; qy *= sg; qz *= sg; qw *= sg; dot = Math.min(1, dot * sg); // the same turn, told so that blending goes the short way
          const angle = 2 * Math.acos(dot), most = Math.max(TURN, angle * 0.3); if (angle > most) { slerp(d, a + 4, qx, qy, qz, qw, most / angle, q0, 0); qx = q0[0]; qy = q0[1]; qz = q0[2]; qw = q0[3]; }
        }
      }
      d[o] = s.t; d[o + 1] = s.p[0] + off[e]; d[o + 2] = s.p[1] + off[e + 1]; d[o + 3] = s.p[2] + off[e + 2]; d[o + 4] = qx; d[o + 5] = qy; d[o + 6] = qz; d[o + 7] = qw;
      d[o + 8] = s.v[0]; d[o + 9] = s.v[1]; d[o + 10] = s.v[2]; d[o + 11] = mode; d[o + 12] = s.edge; d[o + 13] = s.crouch;
      d[o + 14] = s.grab || (s.mode === 'air' && s.reach > 0 ? s.grabKey : 0); /* the hand sets off when the key goes down */ d[o + 15] = s.tweak; d[o + 16] = s.skid; d[o + 17] = s.speed; d[o + 18] = s.switch ? 1 : 0; d[o + 19] = s.mode === 'bail' ? s.bailT : s.slide * s.slideSide + (s.but ? 0.7 * Math.asin(Math.sin(s.but)) : 0); d[o + 20] = s.cork; d[o + 21] = s.flip;
      d[o + 22] = s.pump || 0; d[o + 23] = s.mode === 'ground' ? s.press : 0; // how deep in a pump; weight on the tail (-1) or the nose (1) in a butter
    },
    event(type, t, info) { rec.events.push({ type, t, data: info || null }); },
    get duration() { return rec.count ? data[(rec.count - 1) * F] : 0; },
    // Fills out (length F) with the state at time t, blended between snapshots. Places follow a curve that leaves each snapshot at the speed it was recorded with.
    sample(t, out) {
      const n = rec.count; if (!n) return out;
      const start = data[0], x = Math.max(0, Math.min(n - 1, (t - start) * RATE)), i = Math.min(Math.floor(x), Math.max(0, n - 2)), a = i * F, b = Math.min(n - 1, i + 1) * F; let k = Math.min(1, x - i);
      const cut = Math.abs(data[b + 1] - data[a + 1]) + Math.abs(data[b + 2] - data[a + 2]) + Math.abs(data[b + 3] - data[a + 3]) > 3; if (cut) k = k < 0.5 ? 0 : 1; // set back on the snow after a crevasse: a cut, not a slide
      for (let j = 0; j < F; j++) out[j] = data[a + j] + (data[b + j] - data[a + j]) * k;
      if (!cut && k > 0 && k < 1) for (let j = 1; j < 4; j++) { // only where the two speeds agree with the way between: a landing or a wall stays a straight line
        const D = data[b + j] - data[a + j], u = data[a + 7 + j] / RATE - D, w = data[b + 7 + j] / RATE - D; if (u < 0.012 && u > -0.012 && w < 0.012 && w > -0.012) out[j] += k * (1 - k) * ((1 - k) * u - k * w); }
      { const d = data[b + 21] - data[a + 21]; if (Math.abs(d) > 3) out[21] = data[(k < 0.5 ? a : b) + 21]; } // the angle starts again at the landing
      const near = k < 0.5 ? a : b; out[11] = data[near + 11]; out[14] = data[near + 14]; out[18] = data[near + 18]; if (data[a + 11] !== data[b + 11]) out[19] = data[near + 19]; // [19] means another thing on a rail and in a fall
      slerp(data, a + 4, data[b + 4], data[b + 5], data[b + 6], data[b + 7], k, out, 4);
      return out;
    },
  };
  return rec;
}
// from A[i..i+3] a share k of the short way to (x, y, z, w)
function slerp(A, i, x, y, z, w, k, out, o) {
  const ax = A[i], ay = A[i + 1], az = A[i + 2], aw = A[i + 3]; let dot = ax * x + ay * y + az * z + aw * w, p = 1 - k, q = k; const s = dot < 0 ? -1 : 1; dot *= s; if (dot < 0.9995) { const h = Math.acos(dot), m = 1 / Math.sin(h); p = Math.sin(h * p) * m; q = Math.sin(h * q) * m; } q *= s;
  x = ax * p + x * q; y = ay * p + y * q; z = az * p + z * q; w = aw * p + w * q; const m = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); out[o] = x * m; out[o + 1] = y * m; out[o + 2] = z * m; out[o + 3] = w * m;
}
