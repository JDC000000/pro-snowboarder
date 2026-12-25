// Everything that does not move: the ridden face, the real range around it, trees, gates, sky and light.
import * as THREE from 'three';
import { mulberry32 } from './rng.js';
import { ownOf } from './terrain.js'; import { makeShards } from './shards.js'; import { SUN, SUN_COL, LOOK, AIR_GLSL, makeMat, outdoors, setMood, mood } from './shade.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- where each mountain stands. One survey, but every mountain looks at another part of it, turned or mirrored, with its own walls, summits and valley. ----
// turn, flip, at: which part of the survey. gain: how tall. axis: a point on the valley, its heading (0 runs down the hill, + turns left), half its width, how far the sides take to climb. floor: height of the valley.
// walls: ridges beside the way down [x, z from, z to, height, half width, height at the far end]. The sun stands low on the left, so what stands on the left must leave it room. peaks: single summits [x, z, height, how wide]. vale: 0 cloud, 1 frozen lake, 2 river and dark forest, 3 the sea, 4 a town. wood: tree line. stone: colour of the rock. flute: how ribbed the walls are.
const PLACES = {
  'last-light': { own: true, vale: 0, sea: 1, wood: 60, stone: [1, 1, 1] },
  'broken-stairs': { turn: 2.3, flip: 1, at: [5200, 3900], gain: 0.95, lift: 60, axis: [700, 2700, 1.15, 430, 900], floor: -210, vale: 1, sea: 0, wood: -40, stone: [0.78, 0.62, 0.54], flute: 0.35,
    walls: [[760, 1250, 2700, 330, 560, 760], [1700, 900, 3600, 700, 800, 1250], [-1500, -600, 700, 760, 640, 300]], peaks: [[-1900, 5400, 1750, 2100], [900, 6300, 1500, 1700]] },
  lake: { turn: 0.9, flip: 0, at: [-9000, -6500], gain: 0.42, lift: -60, axis: [-300, 2900, -0.55, 620, 2300], floor: -190, vale: 2, sea: 0, wood: 190, stone: [1.0, 0.95, 0.9], flute: 0,
    walls: [[-1500, 300, 1700, 330, 1000], [1700, 500, 1900, 260, 1100]], peaks: [[2600, 9500, 1500, 3600]] },
  'the-far-teeth': { turn: -1.9, flip: 1, at: [1500, 9000], gain: 1.45, lift: 60, axis: [-250, 3600, -0.12, 900, 700], floor: -260, vale: 3, sea: 0, wood: -9999, stone: [0.52, 0.55, 0.62], flute: 1,
    walls: [[820, -300, 2300, 980, 470, 240], [-620, -300, 1900, 1330, 430, 620], [2300, 900, 5200, 900, 900, 1250], [-1650, 300, 3900, 1750, 820, 1150]], peaks: [[2100, 5600, 2150, 1500], [-2500, 5200, 2000, 1500], [-1500, 9200, 1900, 2000], [3400, 8600, 2500, 2100], [1150, 12500, 2100, 2200]] },
  'second-shift': { turn: 3.6, flip: 0, at: [-7500, 6500], gain: 0.55, lift: 40, axis: [500, 2600, 0.95, 640, 1500], floor: -40, vale: 4, sea: 0, wood: 330, stone: [0.95, 0.93, 0.95], flute: 0,
    walls: [[-1350, 200, 2100, 520, 900], [1500, -200, 1300, 480, 800]], peaks: [[1050, 7200, 2350, 1900], [-1500, 8800, 1300, 2400]] },
  'needle-and-thread': { turn: 4.4, flip: 1, at: [3000, -9000], gain: 0.62, lift: 0, axis: [100, 2400, 0.35, 170, 650], floor: -160, vale: 2, sea: 0, wood: 620, stone: [0.70, 0.76, 0.70], flute: 0,
    walls: [[760, 300, 3000, 640, 600, 300], [-700, 100, 2700, 820, 580, 420]], peaks: [[-600, 5200, 1250, 1600]] },
  'the-undertaker': { turn: 0.55, flip: 0, at: [6200, 8200], gain: 1.35, lift: 90, axis: [160, 3300, -0.22, 520, 620], floor: -300, vale: 0, sea: 1, wood: -9999, stone: [0.235, 0.245, 0.285], flute: 1,
    walls: [[790, -300, 1500, 800, 430, 330], [-560, -300, 2300, 1500, 440, 780], [1500, 1900, 4600, 760, 760, 1300], [-1750, 600, 4600, 2050, 860, 1500]], peaks: [[-900, 7600, 2500, 1500], [1500, 9800, 2450, 1700], [-3100, 5400, 2300, 1500], [3300, 7400, 2300, 1900], [300, 13500, 2600, 2300]] },
};
const KINDS = { freeride: ['broken-stairs', 'lake'], alaska: ['the-far-teeth'], park: ['second-shift'], trees: ['needle-and-thread'] };
function placeOf(t) { // the mountain of the day borrows a place of its kind and looks at it from another side
  const m = t.mountain; if (!m) return PLACES['last-light']; if (PLACES[m.id]) return PLACES[m.id]; const rnd = mulberry32(t.seed * 13 + 3), pick = KINDS[m.kind] || KINDS.freeride, P = PLACES[pick[Math.floor(rnd() * pick.length)]], mir = rnd() < 0.5 ? -1 : 1, near = (v, k) => v * (1 + (rnd() - 0.5) * k);
  return { ...P, turn: rnd() * 6.28, at: P.at.map((v) => v + (rnd() - 0.5) * 5000), axis: [P.axis[0] * mir, P.axis[1], P.axis[2] * mir, P.axis[3], P.axis[4]], walls: P.walls.map((w) => [w[0] * mir, w[1], w[2], near(w[3], 0.25), w[4], w[5] ?? w[3]]), peaks: P.peaks.map((q) => [q[0] * mir * near(1, 0.8), near(q[1], 0.3), near(q[2], 0.3), q[3]]) };
}
const box = (h, n, R) => { const a = new Float32Array(n * n), b = new Float32Array(n * n); for (const [src, dst, s, u] of [[h, a, 1, n], [a, b, n, 1]]) for (let j = 0; j < n; j++) { let r = 0; for (let i = -R; i <= R; i++) r += src[j * u + Math.max(0, Math.min(n - 1, i)) * s]; for (let i = 0; i < n; i++) { dst[j * u + i * s] = r / (2 * R + 1); r += src[j * u + Math.min(n - 1, i + R + 1) * s] - src[j * u + Math.max(0, i - R) * s]; } } return b; };
function soft4(G, x, z) { // the survey is coarse: read it through a smooth curve, sixteen points at a time
  const gx = Math.max(1, Math.min(G.n - 2.001, (x - G.x0) / G.cell)), gz = Math.max(1, Math.min(G.n - 2.001, (z - G.z0) / G.cell)), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, h = G.h, n = G.n, a0 = (1 - u) ** 3 / 6, a1 = (3 * u ** 3 - 6 * u * u + 4) / 6, a3 = u ** 3 / 6, a2 = 1 - a0 - a1 - a3, b0 = (1 - v) ** 3 / 6, b1 = (3 * v ** 3 - 6 * v * v + 4) / 6, b3 = v ** 3 / 6, b2 = 1 - b0 - b1 - b3;
  const row = (o) => h[o - 1] * a0 + h[o] * a1 + h[o + 1] * a2 + h[Math.min(o + 2, n * n - 1)] * a3, o = j * n + i; return row(o - n) * b0 + row(o) * b1 + row(o + n) * b2 + (j + 2 < n ? row(o + 2 * n) : row(o + n)) * b3;
}
function quick(seed) { // the same kind of noise as rng.js, read from a table: there are three hundred thousand points to fill
  const T = new Float32Array(65536), rnd = mulberry32(seed + 77); for (let i = 0; i < 65536; i++) T[i] = rnd();
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = i & 255, b = i + 1 & 255, c = (j & 255) << 8, d = (j + 1 & 255) << 8, p = T[a + c], q = T[b + c], r = T[a + d]; return p + (q - p) * u + (r - p) * v + (p - q - r + T[b + d]) * u * v; };
  return { noise, ridged(x, y, oct) { let s = 0, a = 0.5, n = 0, w = 1; for (let o = 0; o < oct; o++) { let r = 1 - Math.abs(noise(x, y) * 2 - 1); r = r * r * w; s += a * r; n += a; w = Math.min(1, r * 1.6); x = x * 2.07 + 31.7; y = y * 2.07 + 5.3; a *= 0.45; } return s / n; } };
}
export function makeRange(t, kit) {
  const S = placeOf(t); if (S.own || !t.noise) return { S: { ...PLACES['last-light'], ...S }, near: kit.near, far: kit.far, map: [1, 0, 0, 1, 0, 0], own: true };
  const N = quick(t.seed), c = Math.cos(S.turn), s = Math.sin(S.turn), f = S.flip ? -1 : 1, A = kit.far, D = kit.near, mid = 520, tidy = box(D.h, D.n, 7), fine = { ...D, h: D.h.map((v, i) => v - tidy[i]) }, ax = Math.sin(S.axis[2]), az = Math.cos(S.axis[2]);
  const T = (x, z) => [(c * x * f + s * (z - 750)) + S.at[0], (-s * x * f + c * (z - 750)) + 750 + S.at[1]], wrap = (v, r) => { const q = ((v + r) % (4 * r) + 4 * r) % (4 * r); return (q < 2 * r ? q : 4 * r - q) - r; }; // the survey carries on past its edge as in a mirror
  let own = 1; const H = (x, z, detail) => {
    let [X, Z] = T(x, z); X = wrap(X, A.size / 2 - 200); Z = 750 + wrap(Z - 750, A.size / 2 - 200); let y = S.lift + S.gain * (soft4(A, X, Z) - mid); const out = Math.hypot(x, z - 750); own = 1;
    if (S.vale === 3) y -= 900 * smooth(5000, 15000, z - Math.abs(x) * 0.55); // beyond the last headland there is only the sea
    for (const [wx, z0, z1, h0, wide, h1 = h0] of S.walls) { const high = h0 + (h1 - h0) * smooth(z0, z1, z); if (Math.abs(x - wx) > wide * 1.5 || z < z0 - 1100 || z > z1 + 1100) continue; const top = wx + 150 * (N.noise(z / 700, wx) - 0.5) + 60 * (N.noise(z / 190, wx + 4) - 0.5), d = Math.abs(x - top) / wide, len = smooth(z0 - 1100, z0, z) * smooth(z1 + 1100, z1, z), notch = 0.62 + 0.5 * N.noise(z / 330 + 7, wx) + 0.22 * (N.noise(z / 105 + 2, wx) - 0.3);
      if (d >= 1) continue; const rib = S.flute ? Math.abs(((z + 40 * N.noise(x / 160, z / 200)) / 118 % 1 + 1) % 1 * 2 - 1) : 0.5, face = Math.pow(1 - d, 1.12), w = high * len * notch * face * (1 + S.flute * 0.30 * (rib - 0.5) * smooth(0.02, 0.25, d) * smooth(1, 0.6, d)) + S.floor * (1 - face) * 0.6; if (w > y) { own *= Math.max(0, 1 - (w - y) / 60); y = w; } }
    for (const [px, pz, high, wide] of S.peaks) { const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz) / wide; if (d >= 1.3) continue; const a = Math.atan2(dx, dz) + px, arm = 1 + 0.40 * Math.cos(3 * a + 1.2 * N.noise(d * 3, px)) + 0.27 * Math.cos(7 * a + 2.0 * N.noise(d * 5, px + 3)) * (0.3 + d), w = S.floor + (high - S.floor) * (1.02 / (1 + 2.9 * d * arm) - 0.02 - 0.22 * Math.max(0, d - 0.45)); if (w > y) { own *= Math.max(0, 1 - (w - y) / 90); y = w; } }
    { const up = smooth(S.floor + 30, S.floor + 420, y); if (up > 0 && S.gain > 0.5) y += up * 420 * S.gain * (N.ridged(x / 1250 + S.turn, z / 1250, detail > 0 ? 4 : 3) - 0.40); } // spurs and gullies on everything that stands
    const m = 260 * (N.noise(((x - S.axis[0]) * ax + (z - S.axis[1]) * az) / 1300, 5.5) - 0.5), away = Math.abs((x - S.axis[0]) * az - (z - S.axis[1]) * ax + m), k = smooth(S.axis[3], S.axis[3] + S.axis[4], away); if (k < 1 && z > 900) { const g = smooth(900, 1900, z); y += (S.floor + (y - S.floor) * (0.02 + 0.98 * k) - y) * g; own = Math.max(own, 0.45) * (1 - g * (1 - k)); } else own = Math.max(own, 0.45);
    if (detail > 0) { const [a, b] = [wrap(X * 1.0, 2900), 750 + wrap(Z - 750, 2900)], up = smooth(S.floor + 10, S.floor + 260, y); y += detail * up * (fine.height(a, b) * 1.15 + 74 * (N.ridged(x / 520 + S.turn, z / 520, 4) - 0.42) * (S.flute || S.gain > 0.6 ? 1 : 0.35)); }
    if (x > 60 && y > 0) { const z0 = z - x * SUN.z / SUN.x, k = smooth(5200, 3600, z0); if (k > 0) { const far = x / SUN.x * SUN.y, foot = t.height(0, Math.max(0, Math.min(1499, z0))), cap = foot + (S.floor - foot) * smooth(1500, 2300, z0) + far * (0.58 + 0.40 * N.noise(z / 290, x / 340)); if (y > cap) y += (cap - y) * k; } } // the sun is low on the left: nothing there may stand in the light of the way down
    return S.vale === 0 ? y : Math.max(S.floor, y); };
  const grid = (G, detail) => { const n = G.n, h = new Float32Array(n * n), hold = new Float32Array(n * n), sun = new Float32Array(n * n), S0 = new Float32Array(n * n), ao = new Uint8Array(n * n), X = (i) => G.x0 + i * G.cell, Z = (j) => G.z0 + j * G.cell;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = detail ? Math.min(i, j, n - 1 - i, n - 1 - j) : 0; h[j * n + i] = H(X(i), Z(j), detail * smooth(0, 30, e)); hold[j * n + i] = own; }
    const wide = box(h, n, 5), step = SUN.z / SUN.x, drop = SUN.y / SUN.x * G.cell; // the sun stands to the left: walk away from it, carrying the edge of the shadow along
    for (let i = n - 1; i >= 0; i--) for (let j = 0; j < n; j++) { const o = j * n + i; let up = -1e9; if (i < n - 1) { const jj = Math.min(n - 1.001, j + step), a = jj | 0, u = jj - a, at = (q) => Math.max(h[q * n + i + 1], S0[q * n + i + 1]); up = at(a) * (1 - u) + at(Math.min(n - 1, a + 1)) * u - drop; } S0[o] = up; sun[o] = 1 - smooth(-G.cell * 0.12, G.cell * 0.45, up - h[o]); ao[o] = 255 * Math.max(0.45, Math.min(1, 0.92 - (wide[o] - h[o]) / G.cell * 0.10)); }
    return { ...G, h, ao, sun, hold, height: D.height && ((x, z) => { const gx = Math.max(0, Math.min(n - 1.001, (x - G.x0) / G.cell)), gz = Math.max(0, Math.min(n - 1.001, (z - G.z0) / G.cell)), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, o = j * n + i; return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + n] * (1 - u) + h[o + n + 1] * u) * v; }) }; };
  fine.height = (x, z) => { const gx = Math.max(0, Math.min(D.n - 1.001, (x - D.x0) / D.cell)), gz = Math.max(0, Math.min(D.n - 1.001, (z - D.z0) / D.cell)), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, o = j * D.n + i, h = fine.h; return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + D.n] * (1 - u) + h[o + D.n + 1] * u) * v; };
  return { S, near: grid(D, 1), far: grid(A, 0), map: [c * f, s, -s * f, c, S.at[0], S.at[1]] };
}

// Ground height anywhere: the face, easing into the surveyed range over 340 m.
export function groundOf(t, near) {
  return (x, z) => { const B = t.bounds, cx = Math.max(B.x0, Math.min(B.x1, x)), cz = Math.max(0, Math.min(B.z1, z)), out = Math.hypot(x - cx, z - cz); if (out < 0.01) return t.height(x, z);
    const wob = 1 + 0.35 * Math.sin(x * 0.0071 + 1.3) * Math.sin(z * 0.0063) , k = smooth(0, 620, out * wob), base = t.height(cx, cz) - (z > cz ? out * 0.12 : z < cz ? -out * 0.25 : 0); return base + (near.height(x, z) - base) * k; };
}
// How much sun reaches each grid point: walk toward the sun and see what is in the way.
export function bakeSun(t, ground) {
  const out = new Float32Array(t.nx * t.nz), hl = Math.hypot(SUN.x, SUN.z), dx = SUN.x / hl, dz = SUN.z / hl, rise = SUN.y / hl;
  for (let j = 0; j < t.nz; j++) for (let i = 0; i < t.nx; i++) {
    const x = t.x0 + i * t.cell, z = j * t.cell, y = t.h[j * t.nx + i] + 0.4; let light = 1;
    for (let d = 4; d < 2600 && light > 0; d *= 1.16) light = Math.min(light, 1 - (ground(x + dx * d, z + dz * d) - (y + rise * d)) / (0.8 + d * 0.035));
    out[j * t.nx + i] = Math.max(0, Math.min(1, light));
  }
  return out;
}
function bakeOpen(t) { // hollows see less sky than crests: compare each point with the average around it, at two sizes
  const { nx, nz, h } = t, out = new Float32Array(nx * nz).fill(1), sum = new Float64Array((nx + 1) * (nz + 1));
  for (let j = 0; j < nz; j++) { let r = 0; for (let i = 0; i < nx; i++) { r += h[j * nx + i]; sum[(j + 1) * (nx + 1) + i + 1] = sum[j * (nx + 1) + i + 1] + r; } }
  for (const [R, k] of [[2, 0.55], [7, 0.075]]) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const r = Math.min(R, i, j, nx - 1 - i, nz - 1 - j); if (r < 1) continue; const w = nx + 1, a = (sum[(j + r + 1) * w + i + r + 1] - sum[(j - r) * w + i + r + 1] - sum[(j + r + 1) * w + i - r] + sum[(j - r) * w + i - r]) / (2 * r + 1) ** 2;
    out[j * nx + i] *= Math.max(0.45, Math.min(1.12, 1 - (a - h[j * nx + i]) * k));
  }
  return out;
}
// The lamps at the foot of the banners: a pool of light on the snow, and a little less open sky under each tree.
const lampAt = (feet, x, z) => { let k = 0; for (const f of feet) { const d = (x - f[0]) ** 2 + (z - f[2]) ** 2; if (d < 1200) k += 1.15 / (1 + d / 8) * smooth(1200, 300, d); } return Math.min(1.3, k); };
function bakeLamps(t, feet) { const out = new Float32Array(t.nx * t.nz); for (const f of feet) { const i0 = Math.round((f[0] - t.x0) / t.cell), j0 = Math.round(f[2] / t.cell), R = Math.ceil(35 / t.cell); for (let j = Math.max(0, j0 - R); j <= Math.min(t.nz - 1, j0 + R); j++) for (let i = Math.max(0, i0 - R); i <= Math.min(t.nx - 1, i0 + R); i++) out[j * t.nx + i] = lampAt(feet, t.x0 + i * t.cell, j * t.cell); } return out; }
function bakeTrees(t, open) { for (const q of t.trees) { const gx = (q.x - t.x0) / t.cell, gz = q.z / t.cell, i0 = gx | 0, j0 = gz | 0; for (let j = j0; j < j0 + 2 && j < t.nz; j++) for (let i = i0; i < i0 + 2 && i < t.nx; i++) if (i >= 0 && j >= 0) open[j * t.nx + i] *= 1 - 0.30 * Math.max(0, 1 - Math.hypot(i - gx, j - gz)); } }
// Tree shadows out to the horizon, painted once: for each patch of snow, which part of which tree stands between it and the sun. Half a metre a dot.
function paintShade(t, low) {
  const W = (t.nx - 1) * t.cell, L = (t.nz - 1) * t.cell, w = low ? 512 : 1024, h = low ? 1536 : 3072, out = new Uint8Array(w * h), hl = Math.hypot(SUN.x, SUN.z), ux = -SUN.x / hl, uz = -SUN.z / hl, rise = SUN.y / hl, sx = w / W, sz = h / L;
  for (const q of t.trees) { const tall = 7 * q.s * 1.1, far = Math.min(46, tall / rise * 1.7), wide = 1.75 * q.s, X = q.x - t.x0, Z = q.z, x0 = Math.max(0, Math.floor((Math.min(X, X + ux * far) - wide) * sx)), x1 = Math.min(w - 1, Math.ceil((Math.max(X, X + ux * far) + wide) * sx)), z0 = Math.max(0, Math.floor((Math.min(Z, Z + uz * far) - wide) * sz)), z1 = Math.min(h - 1, Math.ceil((Math.max(Z, Z + uz * far) + wide) * sz));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const dx = (i + 0.5) / sx - X, dz = (j + 0.5) / sz - Z, d = dx * ux + dz * uz, a = Math.abs(dx * uz - dz * ux); if (d < -wide || d > far || a > wide) continue; const f = (t.height(X + dx + t.x0, Z + dz) + d * rise - q.y) / tall; if (f > 1 || f < 0.02) continue;
      const rim = wide * (1 - f) ** 0.85 * (f < 0.1 ? 0.25 : 1) * (0.86 + 0.22 * Math.sin(f * 40 + q.r)) + 0.12, k = Math.max(0, Math.min(1, (rim - a) / 0.45 + 0.5)) * (0.93 - 0.35 * f) * smooth(far, far * 0.7, d) * 255, o = j * w + i; if (k > out[o]) out[o] = k; } }
  const m = new THREE.DataTexture(out, w, h, THREE.RedFormat); m.magFilter = THREE.LinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter; m.generateMipmaps = true; m.anisotropy = 4; m.unpackAlignment = 1; m.needsUpdate = true; return { map: m, face: [t.x0, 0, 1 / W, 1 / L] };
}
function bakeGear(t) { // where a snowcat has been, where the ice is blue, and how far down a hole each point lies
  if (!t.groom && !t.ice) return null; const { nx, nz, h } = t, out = new Float32Array(nx * nz * 3); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = t.x0 + i * t.cell, z = j * t.cell, ice = t.ice?.(x, z) || 0; out[k * 3] = t.groom?.(x, z) || 0; out[k * 3 + 1] = ice; if (ice > 0 && t.rim) out[k * 3 + 2] = Math.max(0, Math.min(1, (t.rim(x, z) - h[k]) / 16)); else if (ice > 0) { let rim = 0, n = 0; for (const [a, b] of [[5, 0], [-5, 0], [0, 5], [0, -5], [8, 0], [-8, 0], [0, 8], [0, -8]]) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < nx && J < nz) { rim += h[J * nx + I]; n++; } } out[k * 3 + 2] = Math.max(0, Math.min(1, (rim / n - h[k]) / 11)); } }
  return new THREE.BufferAttribute(out, 3);
}
function gridGeo(nx, nz, put, skip) {
  const pos = new Float32Array(nx * nz * 3), idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) put(i, j, pos, (j * nx + i) * 3);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (skip && skip(i, j)) continue; const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); } // same split as terrain.height
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

// A conifer: skirts of boughs, one above the other, each bowed down by the snow lying on it. The shader frays their hems into twigs.
// uv: which bough, and how far out along it. aKind: 0 boughs, 1 the trunk.
function treeGeo(seed, low) {
  const P = [], N = [], U = [], K = [], I = []; let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, tall = 7, tiers = low ? 5 : 8, n = low ? 6 : 8;
  for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), top = 2.5 + Math.pow(f, 0.86) * (tall + 0.15 - 2.5), h = (low ? 2.5 : 2.0) * (1 - f) + 1.0, R = (1.92 * Math.pow(1 - f, 0.78) + 0.36) * (0.92 + rnd() * 0.16), o = P.length / 3, turn = rnd() * 6.28, lx = (rnd() - 0.5) * 0.10, lz = (rnd() - 0.5) * 0.10;
    const reach = Array.from({ length: n }, (_, i) => (i % 2 ? 0.74 : 1.12) * (0.88 + rnd() * 0.28)), sag = Array.from({ length: n }, (_, i) => (i % 2 ? 0.86 : 1.04) + (rnd() - 0.5) * 0.18);
    for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) { const k = i % n, a = turn + i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = j === 0 ? 0.05 : j === 1 ? R * (0.60 + 0.06 * (k % 2 ? -1 : 1)) : R * reach[k], y = j === 0 ? top : j === 1 ? top - h * 0.45 : top - h * sag[k], up = [0.75, 0.62, 0.30][j], out = Math.sqrt(1 - up * up), e = (k % 2 ? -1 : 1) * 0; P.push(c * w + lx, y, s * w + lz); N.push(c * out - s * e, up, s * out + c * e); U.push(i + t * 3.7, j / 2); K.push(0);
      if (j && i < n) { const b = o + j * (n + 1) + i, d = b - n - 1; if (j > 1) I.push(d, d + 1, b, d + 1, b + 1, b); else I.push(d, b + 1, b); } } }
  const o = P.length / 3; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; for (const [y, w] of [[-0.6, 0.19], [tall * 0.5, 0.05]]) { P.push(Math.cos(a) * w, y, Math.sin(a) * w); N.push(Math.cos(a), 0, Math.sin(a)); U.push(0, 0); K.push(1); } const b = o + i * 2, d = o + ((i + 1) % 5) * 2; I.push(b, b + 1, d, d, b + 1, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}

// Tall feather banners either side of every take-off, and an arch of them at the finish.
function gates(t) {
  const own = ownOf(t.mountain), [hue1, hue2, cut] = own.flags; // each mountain cuts its flags its own way
  const P = [], C = [], I = [], W = [], Q = [], feet = [], add = (x, z, tall, hex, lean) => {
    feet.push([x, t.height(x, z), z]);
    const y = t.height(x, z) - 0.6, from = P.length, c = new THREE.Color(hex), white = new THREE.Color(hex === 0x17181b ? 0xf4f1ea : cut ? hue2 : hue1 === 0xffc21a ? hue2 : 0xf4f1ea), dark = new THREE.Color(0x17181b), n = 18, wide = tall * 0.17;
    const arc = (f) => cut ? [0, f * tall * 0.92] : [lean * (Math.max(0, f - 0.72) ** 2) * tall * 1.9, (f - Math.max(0, f - 0.86) ** 2 * 1.5) * tall];
    for (let k = 0; k < 2; k++) { const o = P.length / 3; for (let i = 0; i <= n; i++) { const [dx, dy] = arc(i / n), r = 0.055 * (1 - 0.6 * i / n); P.push(x + dx + (k ? 0 : r), y + dy, z + (k ? r : 0), x + dx - (k ? 0 : r), y + dy, z - (k ? r : 0)); C.push(...dark.toArray(), ...dark.toArray()); W.push(0, 0); if (i < n) I.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3); } }
    const o = P.length / 3, m = 4; for (let i = 0; i <= n; i++) { const f = 0.17 + 0.83 * i / n, [dx, dy] = arc(f), w = cut === 1 ? tall * 0.50 * Math.max(0.01, 1 - Math.abs(f - 0.80) / 0.20) * (f > 0.6 ? 1 : 0) : cut === 2 ? tall * 0.155 * (f > 0.26 ? 1 : 0.02) : wide * Math.pow(Math.sin(Math.min(1, (1.02 - f) * 4.2) * Math.PI / 2), 0.6) * (0.75 + 0.25 * smooth(0.1, 0.4, f)); for (let j = 0; j <= m; j++) { P.push(x + dx + lean * w * j / m, y + dy - w * 0.10 * j / m, z); const band = cut === 1 ? j === 0 || j === m : cut === 2 ? f > 0.84 || f < 0.34 : f > 0.50 && f < 0.62 || f < 0.22; C.push(...(band ? white : c).toArray()); W.push(j / m); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j; I.push(a, a + 1, a + m + 1, a + m + 1, a + 1, a + m + 2); } { const o = P.length / 3, r = 0.20, lx = x + lean * 0.55; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; for (const [up, k] of [[0, 1], [0.95, 1], [1.12, 0.35]]) { P.push(lx + Math.cos(a) * r * k, y + 0.35 + up, z + Math.sin(a) * r * k); C.push(...dark.toArray()); W.push(up > 1 ? 0 : -1); } const b = o + i * 3, d = o + ((i + 1) % 6) * 3; I.push(b, b + 1, d, d, b + 1, d + 1, b + 1, b + 2, d + 1, d + 1, b + 2, d + 2); } } // the lantern beside the pole
    for (let i = from; i < P.length; i += 3) Q.push(x, y, z);
  };
  for (const f of t.features) if (/lip|cliff|hip|crevasse/.test(f.type)) for (const s of [-1, 1]) { const w = s * Math.min(11, f.wide * 0.62 + 1.5), c = Math.cos(f.yaw || 0), n = Math.sin(f.yaw || 0), u = -1 - (/hip|spine/.test(f.kind) ? w * 0.58 * (f.lean || 1) : 0); add((f.lipX ?? f.x) + w * c + u * n, f.z - w * n + u * c, 7.5, f.way ? 0x17181b : hue1, s); } // black flags on the harder way
  for (let i = -2; i <= 2; i++) if (i) add((t.lineX ? t.lineX(t.finishZ) : 0) + i * 12 + (i < 0 ? 1 : -1), t.finishZ - 6 - (Math.abs(i) - 1) * 9, Math.abs(i) === 1 ? 8 : 6.5, i % 2 ? hue1 : cut ? hue1 : hue2, Math.sign(i));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aFoot', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('aWave', new THREE.Float32BufferAttribute(W, 1)); g.setAttribute('aAO', new THREE.Float32BufferAttribute(W.map(() => 1), 1)); g.setIndex(I); g.computeVertexNormals(); g.feet = feet; return g;
}

// Every sky in one shader, so changing the mood never waits for the graphics card. It is drawn after the ground, only where nothing hides it.
export function makeSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 24), new THREE.ShaderMaterial({ uniforms: { ...LOOK, uEnv: { value: 0 } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `${AIR_GLSL} varying vec3 vD; uniform sampler2D tSky; uniform float uEnv, uSky;
    float ice(vec2 p, vec2 comb) { vec2 q = p * comb; q += vec2(vn(p * 0.9), vn(p * 0.9 + 9.0)) * 1.6; return vn(q) * 0.45 + vn(q * 2.3 + 4.0) * 0.28 + vn(q * 5.1 + 8.0) * 0.17 + vn(q * 11.0) * 0.10; } // high ice cloud, combed by the wind
    vec3 sunset(vec3 d, float s) { vec2 uv = vec2(fract(atan(d.x, d.z) / 6.2831853 + 0.5), asin(clamp(d.y, 0.0, 1.0)) / 1.5707963);
      vec3 c = textureLod(tSky, vec2(uv.x, clamp(uv.y, 0.002, 0.998)), 0.0).rgb * mix(1.85, 1.0, uEnv); float l = dot(c, vec3(0.33)); c *= (1.0 + 2.6 * max(l - 0.42, 0.0)) * vec3(0.92, 1.0, 1.10);
      c = mix(c, hazeCol(d), exp(-max(d.y, 0.0) * mix(6.5, 15.0, uEnv)) * 0.85); if (d.y < 0.0) c = mix(hazeCol(d), skylight(vec3(0.0, 1.0, 0.0)) + uSunCol * 0.30, smoothstep(0.0, -0.25, d.y));
      vec2 p = d.xz / (max(d.y, 0.0) + 0.10); p = mat2(0.8, -0.6, 0.6, 0.8) * p; float ci = smoothstep(0.36, 0.78, ice(p, vec2(0.55, 2.4))) * smoothstep(0.02, 0.22, d.y) * (0.45 + 0.55 * vn(p * 0.35 + 21.0)); c = mix(c, vec3(1.05, 0.88, 0.76) * (0.55 + 0.5 * pow(max(s * 0.5 + 0.5, 0.0), 2.0)), ci * 0.72);
      return c + vec3(1.0, 0.70, 0.40) * (pow(max(s, 0.0), 220.0) * 1.1 + pow(max(s, 0.0), 24.0) * 0.18) + uSunCol * smoothstep(0.99985, 0.99994, s) * 26.0 * (1.0 - uEnv); }
    vec3 bluebird(vec3 d, float s) { float y = max(d.y, 0.0); vec3 c = mix(vec3(0.030, 0.115, 0.345), vec3(0.20, 0.42, 0.78), exp(-y * 3.4)); c = mix(c, hazeCol(d), exp(-y * 13.0) * 0.80); c *= 1.0 + 0.35 * pow(max(s, 0.0), 3.0);
      vec2 p = d.xz / (y + 0.12); p = mat2(0.42, -0.91, 0.91, 0.42) * p + uTime * 0.0015; float ci = smoothstep(0.42, 0.95, ice(p * 1.1, vec2(0.30, 2.3))) * smoothstep(0.03, 0.20, y) * smoothstep(0.35, 0.75, vn(p * 0.30 + 5.0)); c = mix(c, vec3(0.92, 0.98, 1.06) * (0.85 + 0.35 * max(s, 0.0)), ci * 0.42); // a few mares' tails
      return c + vec3(1.0, 0.96, 0.88) * (pow(max(s, 0.0), 420.0) * 1.6 + pow(max(s, 0.0), 40.0) * 0.26) + uSunCol * smoothstep(0.99985, 0.99994, s) * 24.0 * (1.0 - uEnv); }
    vec3 storm(vec3 d, float s) { float y = max(d.y, 0.0); vec2 p = d.xz / (y + 0.22); float n = vn(p * 0.9 + uTime * 0.02) * 0.55 + vn(p * 2.2 - uTime * 0.03) * 0.30 + vn(p * 5.0 + 3.0) * 0.15; vec3 c = hazeCol(d) * mix(1.0, 0.66 + 0.50 * n, smoothstep(0.26, 0.75, y)); // the underside of the cloud
      return c + vec3(0.92, 0.92, 0.90) * (smoothstep(0.99955, 0.99985, s) * 0.34 * (0.5 + n) + pow(max(s, 0.0), 160.0) * 0.16) * (1.0 - uEnv); }
    vec3 stars(vec3 d) { vec3 a = abs(d); vec2 p = a.y > max(a.x, a.z) ? d.xz / a.y : a.x > a.z ? d.yz / a.x + 5.0 : d.xy / a.z + 11.0; vec3 c = vec3(0.0); // two sizes of star, scattered on the faces of a cube
      for (int i = 0; i < 2; i++) { vec2 q = p * (i == 0 ? 42.0 : 120.0), k = floor(q); float r = h21(k + 3.0), m = h21(k + 31.0), cut = i == 0 ? 0.80 : 0.72; if (r < cut) continue; vec2 o = q - k - 0.5 - (vec2(m, fract(r * 57.3)) - 0.5) * 0.7; float px = max(length(dFdx(q)), length(dFdy(q))); if (px > 0.6) continue; float R = max(i == 0 ? 0.030 : 0.050, px * 0.75), hit = smoothstep(R, R * 0.2, length(o));
        c += mix(vec3(0.70, 0.82, 1.15), vec3(1.10, 0.92, 0.72), smoothstep(0.55, 1.0, fract(m * 9.1))) * hit * (i == 0 ? 0.25 + 1.9 * pow(m, 5.0) : 0.22 * m) * (0.85 + 0.15 * sin(uTime * (2.0 + 3.0 * m) + m * 40.0)); } return c; }
    vec3 aurora(vec3 d) { float y = max(d.y, 0.0); if (y < 0.03) return vec3(0.0); vec3 c = vec3(0.0); vec2 dir = d.xz / (y + 0.10); // curtains hanging along slow folds, green at the hem and violet above
      float jig = h21(gl_FragCoord.xy); for (int i = 0; i < 12; i++) { float h = (float(i) + jig) / 12.0; vec2 p = dir * (1.0 + 0.62 * h) * 0.34 + vec2(0.0, 0.9); float fold = p.y + 1.25 * vn(vec2(p.x * 0.60 + uTime * 0.012, 2.0)) + 0.50 * vn(vec2(p.x * 1.9 - uTime * 0.020, 7.0)) + 0.16 * vn(vec2(p.x * 5.5, uTime * 0.05)); float a = abs(fract(fold * 0.70) - 0.5) * 2.0, r = vn(vec2(p.x * 21.0 + uTime * 0.08, 1.0)) * 0.6 + vn(vec2(p.x * 47.0 - uTime * 0.10, 6.0)) * 0.4, ray = 0.25 + 2.2 * r * r * (0.4 + 1.2 * vn(vec2(p.x * 2.3 - uTime * 0.03, 4.0)));
        a = smoothstep(0.76, 1.0, a); c += mix(vec3(0.06, 0.95, 0.46), vec3(0.42, 0.16, 0.72), smoothstep(0.10, 0.75, h)) * a * a * ray * smoothstep(0.0, 0.10, h) * exp(-h * 1.5) * 1.9; }
      return c / 12.0 * smoothstep(0.03, 0.16, y) * (0.35 + 0.65 * smoothstep(-0.7, 0.5, dot(normalize(d.xz), vec2(-0.45, 0.89)))); }
    vec3 night(vec3 d, float s) { float y = max(d.y, 0.0); vec3 c = mix(vec3(0.0065, 0.014, 0.038), vec3(0.018, 0.040, 0.090), exp(-y * 3.5)); c = mix(c, hazeCol(d), exp(-y * 11.0) * 0.75);
      float band = dot(d, normalize(vec3(0.62, 0.42, -0.66))), milk = exp(-band * band * 26.0) * (0.35 + 0.9 * vn(d.xy * 7.0 + d.z * 5.0) * vn(d.zy * 17.0)); float moon = smoothstep(0.99978, 0.99984, s), up = smoothstep(0.02, 0.20, y); c += (stars(d) * (1.0 - moon) * smoothstep(1.0, 0.985, s) + vec3(0.030, 0.034, 0.048) * milk) * up * (1.0 - uEnv); c += aurora(d) * 0.50;
      vec3 r = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0))), u = cross(r, uSunDir); vec2 q = vec2(dot(d, r), dot(d, u)) * 48.0; float sea = smoothstep(0.35, 0.7, vn(q * 1.8 + 4.0) * 0.6 + vn(q * 4.6 + 2.0) * 0.4);
      return c + vec3(0.55, 0.68, 0.95) * (pow(max(s, 0.0), 900.0) * 0.55 + pow(max(s, 0.0), 60.0) * 0.085) + vec3(1.0, 0.98, 0.92) * moon * (3.4 - 1.7 * sea) * (1.0 - uEnv); }
    vec3 dawn(vec3 d, float s) { float y = max(d.y, 0.0), side = dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz)); vec3 c = mix(vec3(0.060, 0.105, 0.290), vec3(0.27, 0.32, 0.56), exp(-y * 3.6)); // the shadow of the earth still lies on the far side, with a rose belt above it
      c += vec3(0.42, 0.15, 0.17) * exp(-pow((y - 0.15) / 0.12, 2.0)) * (0.55 - 0.25 * side); c += vec3(0.62, 0.26, 0.12) * exp(-y * 6.0) * pow(max(side * 0.5 + 0.5, 0.0), 3.0); c = mix(c, hazeCol(d), exp(-y * 13.0) * 0.75);
      vec2 p = d.xz / (y + 0.14); p = mat2(0.86, 0.51, -0.51, 0.86) * p + uTime * 0.0012; float ci = smoothstep(0.44, 0.80, ice(p, vec2(0.50, 2.0))) * smoothstep(0.03, 0.20, y) * (0.35 + 0.65 * vn(p * 0.4 + 2.0)); c = mix(c, mix(vec3(0.62, 0.36, 0.46), vec3(1.25, 0.62, 0.44), pow(max(s * 0.5 + 0.5, 0.0), 3.0)), ci * 0.70);
      return c + stars(d) * 0.10 * smoothstep(0.25, 0.7, y) * (1.0 - uEnv) + vec3(1.0, 0.52, 0.34) * (pow(max(s, 0.0), 260.0) * 0.9 + pow(max(s, 0.0), 22.0) * 0.20) + uSunCol * smoothstep(0.99985, 0.99994, s) * 22.0 * (1.0 - uEnv); }
    vec3 clearing(vec3 d, float s) { float y = max(d.y, 0.0); vec3 c = mix(vec3(0.055, 0.130, 0.300), vec3(0.34, 0.44, 0.58), exp(-y * 4.0)); vec2 p = d.xz / (y + 0.20) + uTime * vec2(0.006, 0.002), q = p + 0.35 * vec2(vn(p * 1.3), vn(p * 1.3 + 9.0)); // torn cloud on its way out, lit from under
      float n = vn(q * 0.8 + 2.0) * 0.50 + vn(q * 1.9 + 5.0) * 0.27 + vn(q * 4.3) * 0.15 + vn(q * 9.5) * 0.08, m = smoothstep(0.38, 0.56, n + 0.06 * (1.0 - s)), warm = pow(max(s * 0.5 + 0.5, 0.0), 4.0); vec3 cl = mix(vec3(0.42, 0.45, 0.50), vec3(0.115, 0.140, 0.185), smoothstep(0.42, 0.72, n)); cl += vec3(1.30, 0.70, 0.30) * warm * (0.10 + 1.1 * smoothstep(0.62, 0.40, n)); c = mix(c, cl, m * smoothstep(0.0, 0.10, y)); c = mix(c, hazeCol(d), exp(-y * 9.0) * 0.80);
      return c + vec3(1.0, 0.70, 0.36) * (pow(max(s, 0.0), 180.0) * 1.3 + pow(max(s, 0.0), 14.0) * 0.26) + uSunCol * smoothstep(0.99985, 0.99994, s) * 20.0 * (1.0 - 0.8 * m) * (1.0 - uEnv); }
    void main(){ vec3 d = normalize(vD), c; float s = dot(d, uSunDir); if (uSky < 0.5) c = sunset(d, s); else { c = uSky < 1.5 ? bluebird(d, s) : uSky < 2.5 ? storm(d, s) : uSky < 3.5 ? night(d, s) : uSky < 4.5 ? dawn(d, s) : clearing(d, s); if (d.y < 0.0) c = mix(hazeCol(d), (skylight(vec3(0.0, 1.0, 0.0)) + uSunCol * 0.30) * 0.92, smoothstep(0.0, -0.25, d.y)); if (uSky > 2.5 && uSky < 3.5) c *= 1.0 + 1.3 * uEnv; }
      gl_FragColor = vec4(c, 1.0); }` }));
  m.renderOrder = 10; m.frustumCulled = false; return m;
}
const envs = new Map(); let studio = null;
function envOf(renderer, name) { // what the rider's jacket and goggles reflect: built the first time a mood is used, then kept
  if (!studio || studio.renderer !== renderer) { envs.clear(); const sky = makeSky(), scene = new THREE.Scene(); sky.material.uniforms.uEnv.value = 1; sky.material.depthTest = false; scene.add(sky); studio = { renderer, scene, gen: new THREE.PMREMGenerator(renderer) }; }
  if (!envs.has(name)) envs.set(name, studio.gen.fromScene(studio.scene, 0, 1, 40000).texture); return envs.get(name);
}

const seen = new Map(); // the last few places, so going back to one costs nothing
export function makeWorld(scene, terrain, kit, { low = false } = {}) {
  const known = seen.get(kit) || seen.set(kit, new Map()).get(kit), key = terrain.mountain?.id || 'own'; if (!known.has(key)) { if (known.size > 2) known.delete(known.keys().next().value); known.set(key, makeRange(terrain, kit)); }
  const range = known.get(key), place = range.S; kit = { ...kit, near: range.near, far: range.far };
  const t = terrain, group = new THREE.Group(), ground = groundOf(t, kit.near), sun = bakeSun(t, ground), open = bakeOpen(t), B = t.bounds; scene.add(group);
  const add = (geo, mat, opt = {}) => { const m = new THREE.Mesh(geo, mat); Object.assign(m, opt); m.matrixAutoUpdate = false; group.add(m); return m; };
  const light = (n, f) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(f(i), i * 3); return new THREE.BufferAttribute(a, 3); }; // sun, open sky, lamp
  const flags = gates(t), glow = bakeLamps(t, flags.feet); bakeTrees(t, open);

  for (const [z0, z1] of t.mountain?.walls || []) for (let j = 0; j < t.nz; j++) { const k = smooth(z0 - 20, z0 + 20, j * t.cell) * (1 - smooth(z1 - 10, z1 + 30, j * t.cell)); if (k > 0) for (let i = 0; i < t.nx; i++) open[j * t.nx + i] *= 1 + 0.75 * k; } // snow light thrown back and forth between the walls: blue shade you can still read
  const face = gridGeo(t.nx, t.nz, (i, j, p, k) => { p[k] = t.x0 + i * t.cell; p[k + 1] = t.h[j * t.nx + i]; p[k + 2] = j * t.cell; });
  face.setAttribute('normal', new THREE.BufferAttribute(t.normals, 3)); face.setAttribute('aLight', light(t.nx * t.nz, (i) => [sun[i], open[i], glow[i]])); const keep = new Float32Array(t.nx * t.nz); // the line itself holds snow; bare rock stays on cliff faces and beside it
  if (t.lineX) for (let j = 0; j < t.nz; j++) { const z = j * t.cell, x0 = t.lineX(z), drop = t.features.some((f) => /cliff|waterfall/.test(f.kind || f.type) && !f.way && z > f.z - 2 && z < f.z + 26); if (!drop) for (let i = 0; i < t.nx; i++) keep[j * t.nx + i] = smooth(17, 7, Math.abs(t.x0 + i * t.cell - x0)); }
  if (t.rocky) for (let k = 0; k < keep.length; k++) if (t.rocky(t.x0 + (k % t.nx) * t.cell, Math.floor(k / t.nx) * t.cell) > 0.5) keep[k] = -0.7;
  face.setAttribute('aMix', new THREE.BufferAttribute(keep, 1));
  const gear = bakeGear(t), painted = paintShade(t, low), kind = t.mountain?.face === 'couloir' ? [0.7, -0.04] : t.mountain?.kind === 'alaska' ? [1, 0.18] : [0, 0]; if (gear) face.setAttribute('aGear', gear);
  const fine = new Uint16Array(t.nx * t.nz * 4), half = THREE.DataUtils.toHalfFloat; for (let i = 0; i < t.nx * t.nz; i++) { fine[i * 4] = half(t.normals[i * 3]); fine[i * 4 + 1] = half(t.normals[i * 3 + 2]); fine[i * 4 + 2] = half(sun[i]); fine[i * 4 + 3] = half(open[i]); }
  const lean = new THREE.DataTexture(fine, t.nx, t.nz, THREE.RGBAFormat, THREE.HalfFloatType); lean.magFilter = lean.minFilter = THREE.LinearFilter; lean.needsUpdate = true;
  add(face, makeMat({ ...painted, kind, low, fine: lean, grid: [(t.nx - 1) / t.nx, (t.nz - 1) / t.nz, 0.5 / t.nx, 0.5 / t.nz], place }), { receiveShadow: true });

  // the surveyed range, near and far, each tucked under the finer one inside it
  const inside = (x, z, m) => x > B.x0 + m && x < B.x1 - m && z > m && z < B.z1 - m;
  const S = kit.near, L = kit.far, st = low ? 2 : 1, sn = (S.n - 1) / st + 1, ln = (L.n - 1) / st + 1, of = (R, n) => (i) => Math.floor(i / n) * st * R.n + (i % n) * st; // phones get every other point of the range
  { const sc = S.cell * st, at = of(S, sn), X = (i) => S.x0 + i * sc, Z = (j) => S.z0 + j * sc, g = gridGeo(sn, sn, (i, j, p, k) => { const x = X(i), z = Z(j); p[k] = x; p[k + 2] = z; p[k + 1] = ground(x, z) - (inside(x, z, -1) ? 10 : 0.2); }, (i, j) => inside(X(i), Z(j), sc) && inside(X(i + 1), Z(j + 1), sc));
    g.computeVertexNormals(); { const n = g.attributes.normal, v = new THREE.Vector3(); for (let j = 0; j < sn; j++) for (let i = 0; i < sn; i++) { const x = X(i), z = Z(j); if (!inside(x, z, -45) || inside(x, z, 45)) continue; n.setXYZ(j * sn + i, ...v.set(ground(x - 8, z) - ground(x + 8, z), 16, ground(x, z - 8) - ground(x, z + 8)).normalize().toArray()); } } // no crease where the two nets meet
    g.setAttribute('aLight', light(sn * sn, (i) => { const x = Math.max(B.x0, Math.min(B.x1, X(i % sn))), z = Math.max(0, Math.min(B.z1, Z(Math.floor(i / sn)))); const edge = sun[Math.min(t.nz - 1, Math.round(z / t.cell)) * t.nx + Math.min(t.nx - 1, Math.round((x - t.x0) / t.cell))], k = smooth(20, 160, Math.hypot(x - X(i % sn), z - Z(Math.floor(i / sn)))); return [S.sun ? edge + (S.sun[at(i)] - edge) * k : edge, S.ao[at(i)] / 255, 0]; })); const mix = new Float32Array(sn * sn); for (let j = 0; j < sn; j++) for (let i = 0; i < sn; i++) { const x = X(i), z = Z(j), cx = Math.max(B.x0, Math.min(B.x1, x)), cz = Math.max(0, Math.min(B.z1, z)); mix[j * sn + i] = smooth(120, 560, Math.hypot(x - cx, z - cz)); }
    g.setAttribute('aMix', new THREE.BufferAttribute(mix, 1)); add(g, makeMat({ low, outer: true, map: kit.nearMap, mapAt: [0, 750, S.size], place, mapped: range.own ? [1, 0, 0, 1, 0, 0, 1] : [1, 0, 0, 1, 0, 0, 0] })); }
  { const m = 90, at = of(L, ln), X = (i) => L.x0 + i * L.cell * st, Z = (j) => L.z0 + j * L.cell * st, inN = (x, z, e) => Math.abs(x) < S.size / 2 - e && Math.abs(z - 750) < S.size / 2 - e;
    const g = gridGeo(ln, ln, (i, j, p, k) => { const x = X(i), z = Z(j); p[k] = x; p[k + 2] = z; p[k + 1] = L.h[(j * L.n + i) * st] - (inN(x, z, 0) ? 60 : 0); }, (i, j) => inN(X(i), Z(j), m) && inN(X(i + 1), Z(j + 1), m));
    g.computeVertexNormals(); g.setAttribute('aLight', light(ln * ln, (i) => [L.sun ? L.sun[at(i)] : 1, L.ao[at(i)] / 255, 0])); g.setAttribute('aMix', new THREE.BufferAttribute(new Float32Array(ln * ln).fill(1), 1)); if (L.hold) g.setAttribute('aHold', new THREE.BufferAttribute(Float32Array.from({ length: ln * ln }, (_, i) => L.hold[at(i)]), 1)); add(g, makeMat({ low, outer: true, map: kit.farMap, mapAt: [0, 750, L.size], place, mapped: [...range.map, range.own ? 1 : 2] }), { frustumCulled: false }); }

  { const m = makeShards(t, (x, z) => sun[Math.max(0, Math.min(t.nz - 1, Math.round(z / t.cell))) * t.nx + Math.max(0, Math.min(t.nx - 1, Math.round((x - t.x0) / t.cell)))], low); if (m) group.add(m); }
  // trees: the ones you can hit, and more of the same forest beyond the ridden face
  const forest = t.trees.map((q) => ({ ...q, lit: sun[Math.min(t.nz - 1, Math.round(q.z / t.cell)) * t.nx + Math.round((q.x - t.x0) / t.cell)] }));
  if (t.noise && !low && place.wood > -999) { const rnd = mulberry32(t.seed + 99); let n = 0; for (let k = 0; k < 26000 && n < 1500; k++) { const x = B.x0 - 420 + rnd() * (B.x1 - B.x0 + 840), z = 620 + rnd() * 1500, s = 0.8 + rnd() * 0.9, r = rnd(); if (inside(x, z, -3)) continue; const y = ground(x, z), slope = Math.hypot(ground(x + 6, z) - y, ground(x, z + 6) - y) / 6;
    if (slope > 0.95 || r > smooth(0.40, 0.68, t.noise.fbm(x / 85, z / 120, 3)) * smooth(place.wood + 370, place.wood + 240, y) || y < (place.floor ?? -1e9) + 6) continue; n++; forest.push({ x, y: y - 0.3, z, s, r: r * 40, lit: 0.8, far: true }); } }
  for (let v = 0; v < 4; v++) { // three shapes of tree near the line, a plainer one behind
    const list = forest.filter((q, i) => (q.far ? v === 3 : v === i % 3)), geo = treeGeo(11 + v * 97, low || v === 3); if (!list.length) continue; const lit = new Float32Array(list.length * 2), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const mesh = new THREE.InstancedMesh(geo, makeMat({ tree: true, low }), list.length);
    list.forEach((tr, i) => { mesh.setMatrixAt(i, M.compose(P.set(tr.x, tr.y - 0.1, tr.z), Q.setFromAxisAngle(Y, tr.r), K.set(tr.s * 0.95, tr.s * (1.0 + (i % 7) * 0.09), tr.s * 0.95))); lit[i * 2] = tr.lit; lit[i * 2 + 1] = lampAt(flags.feet, tr.x, tr.z); });
    geo.setAttribute('iSun', new THREE.InstancedBufferAttribute(lit, 2)); mesh.frustumCulled = false; group.add(mesh);
    mesh.castShadow = !low && v < 3; mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  }

  const flag = outdoors(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), { pars: 'uniform float uLamp; varying vec2 vFoot;', uniforms: { uSunK: { value: 1 }, uWind: { value: 1 } }, vert: 'vec3 toWho = uWho - cameraPosition; float seg = clamp(dot(aFoot.xz - cameraPosition.xz, toWho.xz) / max(dot(toWho.xz, toWho.xz), 0.01), 0.0, 0.97), shy = smoothstep(4.0, 6.0, distance(aFoot.xz, cameraPosition.xz)); if (length(toWho) < 60.0) shy = min(shy, smoothstep(1.6, 2.8, distance(aFoot.xz, cameraPosition.xz + toWho.xz * seg))); transformed = aFoot + (transformed - aFoot) * shy * (1.0 + uGrow * clamp((distance(cameraPosition, aFoot) - 45.0) / 95.0, 0.0, 1.5)); float wave = max(aWave, 0.0); vFoot = vec2(position.y - aFoot.y, step(aWave, -0.5)); transformed.z += wave * (sin(uTime * 7.0 + position.y * 1.7 - wave * 3.0 + position.x) * 0.28 + 0.12); transformed.y += wave * sin(uTime * 5.0 + position.x) * 0.06;' });
  { const base = flag.onBeforeCompile; flag.onBeforeCompile = (s) => { base(s); s.vertexShader = s.vertexShader.replace('attribute float aAO;', 'attribute float aAO; attribute float aWave; attribute vec3 aFoot; uniform vec3 uWho; uniform float uGrow; varying vec2 vFoot;'); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * 0.30 * max(dot(-inverseTransformDirection(normal, viewMatrix), uSunDir), 0.0); reflectedLight.directDiffuse += uLamp * (diffuseColor.rgb * vec3(1.0, 0.62, 0.34) * (0.35 + 2.6 * exp(-max(vFoot.x - 0.6, 0.0) * 0.42)) + vec3(1.0, 0.56, 0.22) * vFoot.y * 9.0);'); }; } // light glows through the cloth
  add(flags, flag, { castShadow: true });

  const sky = makeSky(); group.add(sky);
  const lamp = new THREE.DirectionalLight(SUN_COL, Math.PI); lamp.castShadow = true; // three divides by pi, our own shaders do not
  const DOTS = low ? 1024 : 2048; lamp.shadow.mapSize.set(DOTS, DOTS); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.03; lamp.shadow.radius = 5; let wide = 0;
  const reach = (r) => { if ((low ? Math.min(r, 9) : r) === wide) return; wide = low ? Math.min(r, 9) : r; r = wide; Object.assign(lamp.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); lamp.shadow.camera.updateProjectionMatrix(); }; reach(26);
  group.add(lamp, lamp.target);

  return {
    group, sun, ground, reach, get mood() { return mood; },
    setMood(name) { const now = setMood(name); lamp.color.copy(SUN_COL).multiplyScalar(1 + 0.7 * LOOK.uLamp.value); return now; }, // the caller then sets scene.environment = world.env(renderer)
    env: (renderer) => envOf(renderer, mood),
    lampAt: (x, z) => lampAt(flags.feet, x, z) * LOOK.uLamp.value, // how much lamplight falls on something standing here
    dispose() { scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); o.customDepthMaterial?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); }); painted.map.dispose(); lean.dispose(); lamp.dispose(); group.clear(); }, // scans and range belong to the kit and stay
    sunAt(x, z) { const gi = Math.max(0, Math.min(t.nx - 1, Math.round((x - t.x0) / t.cell))), gj = Math.max(0, Math.min(t.nz - 1, Math.round(z / t.cell))); return sun[gj * t.nx + gi]; },
    follow(x, y, z, time) {
      const q = wide * 2 / DOTS * 4, X = Math.round(x / q) * q, Z = Math.round(z / q) * q; // whole steps, so shadow edges do not crawl
      lamp.target.position.set(X, y, Z); lamp.position.set(X + SUN.x * 200, y + SUN.y * 200, Z + SUN.z * 200); LOOK.uTime.value = time; LOOK.uReach.value.set(X, y, Z, wide);
    },
  };
}
