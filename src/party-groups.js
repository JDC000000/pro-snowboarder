// Those who dance together: the line of kicks, the pyramid, the conga that really goes somewhere, W A S H in arms and legs, limbo under a ski, two breakers in a ring of friends, a slow couple who notice nothing, somebody on somebody's back, a circle of elbows, and four judges.
// They wait beside the way in and run onto the floor when he is home. Places are in metres from where he stops: x to the side of the stage, z down the hill.
import { hash01 } from './rng.js'; import { RING } from './party-plan.js';
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const PAIRS = { five: [0.94, ['five', 'five']], bump: [1.26, ['bump', 'bump']], slow: [0.46, ['slowA', 'slowB']], piggy: [-0.27, ['horse', 'jockey']] }, JOCKEY = 0.38; // how far apart two stand, and what each of them does
const LIMBO = [2.55, 6.3], CIRCLE = [2.3, 9.7], PILE = [-3.3, 8.9], MOSH = [6.5, 12.6], UPHILL = Math.PI;
export function groupsOf(low, plan) { // [x, z, act, which way they face, more]
  const L = [], add = (x, z, act, face = UPHILL, o = {}) => L.push({ at: [x, z], act, face, set: 1, off: 0, ...o }), show = (x, z, i, bare) => add(x, z, bare ? 'bare' : 'sign', UPHILL + x * 0.05, { sign: i, spot: `h${i}`, off: 0.07 * i });
  ['letterW', 'letterA', 'letterS', 'letterH'].forEach((a, i) => add(1.05 - i * 1.32, 7.95, a, UPHILL, { off: [0, 0.06, -0.05, 0.03][i] })); // read from where he stands
  [[-1.95, 4.4], [-0.45, 4.6], [1.1, 4.6], [2.65, 4.3]].forEach(([x, z], i) => add(x, z, 'score', UPHILL + x * 0.03, { spot: `j${i}`, lift: i + 1, off: i * 0.02 }));
  show(0.33, 5.25, 0); show(4.1, 5.0, 9); show(4.4, 8.4, 2, 1); show(-4.3, 6.6, 3); show(-6.9, 3.6, 4, 1); // cardboard: which of the zone's own, and whether there is a stick under it
  if (low) { add(-3.2, 9.2, 'horse', UPHILL - 0.3, { bond: 1 }); add(-3.2 + 0.27 * sin(0.3), 9.2 + 0.27, 'jockey', UPHILL - 0.3, { up: JOCKEY, bond: 1 }); for (let i = 0; i < 4; i++) add(3.9 - i * 0.98, 9.0, 'cancan'); return L; }
  for (const x of [-0.62, 0, 0.62]) add(PILE[0] + x, PILE[1], 'table', UPHILL, { bond: 1, off: x * 0.1 }); for (const x of [-0.31, 0.31]) add(PILE[0] + x, PILE[1] + 0.02, 'table', UPHILL, { bond: 1, up: 0.62, off: x * 0.1 }); add(PILE[0], PILE[1] + 0.16, 'kneel', UPHILL, { bond: 1, up: 1.24 }); // three, two, one
  add(LIMBO[0], LIMBO[1], 'limbo', UPHILL, { bond: 1 }); add(LIMBO[0] - 1.52, LIMBO[1], 'skiend', Math.PI / 2, { bond: 1 }); add(LIMBO[0] + 1.52, LIMBO[1], 'skiend', -Math.PI / 2, { bond: 1, off: 0.5 });
  add(CIRCLE[0] - 0.55, CIRCLE[1], 'windmill', 0, { bond: 1, warm: true }); add(CIRCLE[0] + 0.75, CIRCLE[1] + 0.1, 'headspin', 0, { bond: 1, warm: true }); [['clap', 1.1], ['pump', 1.9], ['laugh', 2.9], ['stars', 4.2]].forEach(([a, w], i) => add(CIRCLE[0] + 1.75 * sin(w), CIRCLE[1] + 1.25 * cos(w), a, w + Math.PI, { off: i * 0.13 }));
  { const [x, z] = [-0.75, 8.5]; add(x, z, 'slowA', 0.9, { bond: 1 }); add(x + 0.46 * sin(0.9), z + 0.46 * cos(0.9), 'slowB', 0.9 + Math.PI, { bond: 1 }); } { const y = UPHILL + 0.5, x = 0.55, z = 9.2; add(x, z, 'horse', y, { bond: 1 }); add(x - 0.27 * sin(y), z - 0.27 * cos(y), 'jockey', y, { up: JOCKEY, bond: 1 }); }
  for (let i = 0; i < 8; i++) add(1.7 - i * 0.96, 11.9 + 0.02 * i, 'cancan', UPHILL, { off: 0 }); // the line, arm in arm
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(MOSH[0] + 1.55 * sin(a), MOSH[1] + 1.55 * cos(a), 'mosh', a, { off: i * 0.21, round: [a, i] }); }
  return L;
}
// Where they wait: on the empty track of the ring, and on the other side along the way to the tub.
export function homes(L, plan) { let l = 0, r = 0; for (const q of L) { const X = q.at[0], Z = plan.stop + q.at[1]; if (X > 0) { const n = r++, a = 0.35 + (n % 14) / 14 * 2.55, d = RING.r + 0.95 * (n / 14 | 0) - 0.3; q.x = plan.ring[0] + d * sin(a); q.z = plan.ring[1] + d * cos(a); } else { const n = l++; q.x = -8.15 - 0.92 * (n % 3); q.z = plan.tub[1] - 3.0 - 0.95 * (n / 3 | 0) - 0.3 * (n % 3); } q.x = Math.sign(q.x) * Math.max(7.9, Math.abs(q.x)); q.run = [X - q.x, Z - q.z, 0.35 + 0.5 * hash01(q.x * 3 + q.z)]; q.yaw = Math.atan2(-q.x, plan.stop - 10 - q.z); } return L; }
// The circle of elbows goes round. The conga goes round everybody else: an egg eleven metres long, everybody one step a beat, so no foot slides.
export const mosh = (q, plan, P, side) => { const [a0] = q.round; q.move2 = (beat, k) => { const a = a0 + beat * 0.21, r = 1.55 + 0.28 * sin(beat * 1.7 + a0 * 3); return [(MOSH[0] + r * sin(a) - q.at[0]) * k, (MOSH[1] + r * cos(a) - q.at[1]) * k, a + Math.PI / 2 + 0.5 * sin(beat * 0.9 + a0)]; }; };
const EGG = (() => { const c = [-1.2, 10.05], rx = 5.5, rz = 3.15, n = 160, p = [], l = [0]; for (let i = 0; i <= n; i++) p.push([c[0] + rx * sin(i / n * TAU), c[1] + rz * cos(i / n * TAU)]); for (let i = 1; i <= n; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { len: l[n], at(s) { s = ((s % l[n]) + l[n]) % l[n]; let i = 1; while (l[i] < s) i++; const k = (s - l[i - 1]) / (l[i] - l[i - 1]), a = p[i - 1], b = p[i]; return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[0] - a[0], b[1] - a[1])]; } }; })();
export const STRIDE = 0.60;
export function congaAt(n, beat, since, plan, shift, o) { // o: [x, z, yaw]
  const s = beat * STRIDE - n * 0.80, k = ss(0.4, 4.6, since), [x, z, yaw] = EGG.at(s), z0 = 46.5 - 10.05, z1 = plan.stop + shift[1]; o[0] = x + shift[0] * k; o[1] = z + mix(z0, z1, k); o[2] = yaw; return o;
}
export { AFTER } from './party-signs.js'; // what the judges hold up: party-signs.js
export const limboSki = (plan, shift) => [LIMBO[0] + shift[0], plan.stop + LIMBO[1] + shift[1]];
export const footprint = (x, z) => x > -7.4 && x < 5.2 && z > 3.6 && z < 14.2 || Math.hypot(x - MOSH[0], z - MOSH[1]) < 2.5; // the floor they need, in metres from where he stops
