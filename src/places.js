// Where each mountain stands: the real or made range round the ridden face.
import { mulberry32 } from './rng.js';
import { SUN } from './shade.js';
import { address, bytes, isLean, picture } from './files.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// ---- the five zones: each from the true heights of the true place (tools/dem7.py), looking the true way. ----
// water: height of the sea in the game's metres. city: lights below; cityAt, bridges, ships: at their true places (tools/dem7.py bearing). wood: tree line. sea: how much cloud lies in the valley. stone: colour of the rock. flute: how ribbed the walls are.
// tusk: a summit to look for [name, x, z]. sees: what stands in the picture, for whoever aims a camera
const REAL = {
  'x-games': { sea: 0, wood: 420, stone: [1.0, 0.86, 0.76], town: [-3560, 2268], sees: 'Aspen lies to the right, Red Mountain ahead' },
  seymour: { sea: 0, vale: 5, wood: 640, stone: [0.80, 0.84, 0.88], water: -823, floor: -823, city: true, cityAt: [{ x: -1267, z: 15300, r: 1700, dense: 2.6 }, { x: -1381, z: 11248, r: 1500, dense: 1.2 }, { x: 579, z: 8275, r: 1900, dense: 0.8 }, { x: 3484, z: 14600, r: 3800 }, { x: 6903, z: 10629, r: 3500, dense: 0.8 }, { x: 3955, z: 6556, r: 1300, dense: 0.5 }, { x: -6798, z: 14188, r: 1200, dense: 0.6 }],
    bridges: [[-4885, 13718, -4535, 14560], [2454, 9626, 3021, 10534]], ships: [[-6207, 16100, 0.7], [-7900, 15700, 0.9], [-780, 13124, 1.4], [700, 11900, 1.2]], sees: 'Burrard Inlet and Vancouver straight ahead, the strait behind it' },
  grouse: { sea: 0, vale: 5, wood: 330, stone: [0.86, 0.86, 0.88], water: -936, floor: -936, city: true, cityAt: [{ x: -62, z: 11820, r: 1500, dense: 2.6 }, { x: 2010, z: 7900, r: 1500, dense: 1.2 }, { x: 5170, z: 6183, r: 1900, dense: 0.7 }, { x: -4147, z: 7767, r: 1300, dense: 0.6 }, { x: 4241, z: 13871, r: 3800 }, { x: -1224, z: 15400, r: 3200 }, { x: 9551, z: 12400, r: 3800, dense: 0.8 }],
    bridges: [[-2251, 8285, -2346, 9202], [6142, 8270, 6205, 9340]], ships: [[-5448, 11319, 0.7], [-9248, 11179, 0.9], [-8117, 12596, 0.6], [1634, 9762, 1.5], [-3900, 12300, 0.8]], sees: 'The harbour and downtown Vancouver straight ahead' },
  callahan: { sea: 0.35, wood: -120, stone: [0.70, 0.66, 0.64], sees: 'The Callaghan valley and the Tantalus side' },
  'peak-chair': { sea: 0.25, wood: -90, stone: [0.62, 0.62, 0.66], tusk: ['Black Tusk', -1199, 11033], sees: 'Black Tusk a little to the right of straight down' },
  backcountry: { sea: 0, wood: -260, stone: [0.60, 0.56, 0.55], sees: 'Castle Towers and the Cheakamus glacier ahead' },
};
const held = new Map(), most = () => (isLean() ? 2 : 3); // most: how many places stay in memory
export const isReal = (id) => !!REAL[id];
export async function unpack(buf) { // two squares of heights, near and far, told as steps from what their neighbours lead you to expect, and squeezed
  const heads = [0, 4].map((k) => new Float32Array(buf.slice(k * 4, k * 4 + 16))), raw = new Uint8Array(await new Response(new Blob([buf.slice(32)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); let o = 0;
  return heads.map(([N, cell, lo, step]) => { const n = N | 0, m = n * n, u = new Int32Array(m), h = new Float32Array(m), half = (n - 1) * cell / 2, x0 = -half, z0 = 750 - half; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, d = ((raw[o + k] | raw[o + m + k] << 8) << 16) >> 16; u[k] = d + (i ? u[k - 1] : 0) + (j ? u[k - n] : 0) - (i && j ? u[k - n - 1] : 0); h[k] = lo + u[k] * step; } o += m * 2;
    const wide = box(h, n, 5), ao = new Uint8Array(m); for (let k = 0; k < m; k++) ao[k] = 255 * Math.max(0.45, Math.min(1, 0.94 - (wide[k] - h[k]) / cell * 0.16)); const G = { n, cell, h, ao, x0, z0, size: half * 2 };
    G.height = (x, z) => { const gx = Math.max(0, Math.min(n - 1.001, (x - x0) / cell)), gz = Math.max(0, Math.min(n - 1.001, (z - z0) / cell)), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = j * n + i; return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + n] * (1 - u) + h[k + n + 1] * u) * v; }; return G; });
}
// Fetches one place, once. Give it the kit so that its pictures get the same sharpness as the rest. Resolves to what makeRange hands to the world; null when the mountain has no true place (the day's own).
export function loadPlace(id, kit = null) {
  if (!REAL[id]) return Promise.resolve(null); if (held.has(id)) { const q = held.get(id); held.delete(id); held.set(id, q); return q.wait; }
  const q = { data: null, wait: null }, tex = async (f) => { const t = await picture(f); t.flipY = false; t.anisotropy = kit?.nearMap?.anisotropy || 4; t.needsUpdate = true; return t; };
  q.wait = Promise.all([bytes(`place-${id}.bin`).then(unpack), tex(`place-${id}-near.webp`), tex(`place-${id}-far.webp`)])
    .then(([[near, far], nearMap, farMap]) => { q.data = { near, far, nearMap, farMap }; for (const r of q.shown || []) fill(r, id, q.data, kit); return q.data; }).catch((e) => { held.delete(id); throw e; });
  held.set(id, q); if (held.size > most()) { const old = held.keys().next().value, was = held.get(old); if (old !== id) { held.delete(old); was.data?.nearMap.dispose(); was.data?.farMap.dispose(); } } return q.wait;
}
// The files of every other place, asked for quietly while somebody looks at the menu, so that changing zone finds them already here. One at a time, and nothing is kept in memory.
export async function warmPlaces(ids, busy = () => false) { for (const id of ids) { if (!REAL[id] || held.has(id)) continue; for (const f of [`place-${id}.bin`, `place-${id}-near.webp`, `place-${id}-far.webp`]) { while (busy()) await new Promise((r) => setTimeout(r, 1500)); try { await (await fetch(address(f), { priority: 'low' })).arrayBuffer(); } catch { return; } } } }
// Only this place stays in memory: a phone calls it once the new hill stands and nothing drawn wants the old pictures.
export function onlyPlace(id) { for (const [k, q] of held) if (k !== id && q.data) { held.delete(k); q.data.nearMap.dispose(); q.data.farMap.dispose(); } }
export const placeReady = (id) => !REAL[id] || !!held.get(id)?.data;
const fill = (r, id, d, kit) => Object.assign(r, { S: { own: true, vale: 0, ...REAL[id] }, near: d.near, far: d.far, nearMap: d.nearMap, farMap: d.farMap, map: [1, 0, 0, 1, 0, 0], own: true, waiting: false });
// ---- the mountain of the day: one survey, but every day looks at another part of it, turned or mirrored, with its own walls, summits and valley. ----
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
  const id = t.mountain?.id; if (REAL[id]) { const q = held.get(id); if (q?.data) return fill({}, id, q.data, kit); const r = { S: { own: true, vale: 0, ...REAL[id] }, near: kit.near, far: kit.far, map: [1, 0, 0, 1, 0, 0], own: true, waiting: true }; loadPlace(id, kit).catch(() => {}); (held.get(id).shown ||= []).push(r); return r; } // not here yet: the old range stands in, and this very object is filled in when the true one arrives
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
