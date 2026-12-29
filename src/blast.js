// The big one behind the dirt bike: a pile of somebody's fireworks goes up, and a toilet with it. He does not look round.
// Everything is worked out from u, the seconds since it went off. dots: the soft dots of end-rock.js.
import * as THREE from 'three'; import { V, TAU, sin, cos, ss, mix } from './finale-acts.js'; import { hash01 as H } from './rng.js'; import { lump, rubber } from './end-surf.js';
export function loo() { // one metre and a bit wide, two and a half high, its middle at the origin, the door to -z
  const b = (x, y, z) => new THREE.BoxGeometry(x, y, z), L = lump(), BLUE = 0x1274c9, DARK = 0x0b4f94, PALE = 0xf2f5f8;
  L.add(b(1.16, 2.1, 1.16), BLUE, 0, 0, 0).add(b(1.24, 0.12, 1.24), 0x2b2f36, 0, -1.08, 0).add(b(1.28, 0.10, 1.28), PALE, 0, 1.08, 0).add(new THREE.CylinderGeometry(0.42, 0.62, 0.20, 4, 1), PALE, 0, 1.22, 0, 0, TAU / 8).add(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), 0x2b2f36, 0.42, 1.30, 0.42);
  L.add(b(0.86, 1.80, 0.03), PALE, 0, -0.04, -0.59).add(b(0.74, 1.66, 0.03), 0x2a93e8, 0, -0.04, -0.605).add(b(0.16, 0.05, 0.05), 0xd8262c, 0.24, -0.02, -0.63); for (let i = 0; i < 4; i++) L.add(b(0.46, 0.035, 0.02), DARK, 0, 0.62 + i * 0.07, -0.622);
  L.add(new THREE.CylinderGeometry(0.10, 0.10, 0.02, 14), 0xffffff, 0, 0.36, -0.622, Math.PI / 2); L.add(b(0.05, 0.16, 0.02), 0xffffff, 0, 0.20, -0.622); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) L.add(b(0.03, 1.9, 0.07), DARK, e * 0.59, 0, -0.42 + i * 0.28);
  return L.geo((x, y) => 0.72 + 0.28 * ss(-1.1, 0.4, y)); }
export const LOO = () => new THREE.Mesh(loo(), rubber(0.45));
export const looAt = (u) => ({ up: 1.6 + 4.6 * u + 0.5 * u * u, x: 0.55 * u + 0.12 * sin(u * 9), tilt: 0.16 * sin(u * 7) - 0.10 * u, turn: 2.6 * u, gone: u < 0 || u > 2.6 });
// fx: dots; at: where it goes off, in the world; to: which way is up the hill for the lens side
export function blast(fx, at, u, side = 1) {
  if (u < 0 || u > 3) return; const P = (x, y, z) => V(at.x + side * x * 1.5, at.y + 0.6 + y * 1.5, at.z + z);
  for (let j = 0; j < 46; j++) { const a = j * 2.39996, r = 0.4 + 2.6 * H(j * 3), t = u - 0.10 - 0.25 * H(j * 7), L = 1.5 + 0.9 * H(j * 5); if (t < 0 || t > L) continue; const k = 1 - Math.exp(-2.6 * t); fx.cloud(P(cos(a) * r * (0.5 + 0.8 * k), 1.0 + (1.2 + 3.4 * H(j * 11)) * k + 0.7 * t, sin(a) * r * 0.6 * k + 0.5), 1.0 + 1.8 * k, [0.16, 0.13, 0.14], 0.60 * ss(0, 0.15, t) * (1 - t / L)); } // smoke
  for (let j = 0; j < 150; j++) { const a = j * 2.39996, v = 0.25 + 0.75 * H(j * 3 + 1), h = H(j * 7), t = u - 0.10 * H(j * 13), L = 0.70 + 0.85 * H(j * 5 + 2); if (t < 0 || t > L) continue; const k = t / L, d = 1 - Math.exp(-5 * t), R = Math.sqrt(H(j * 3 + 1)) * d, x = cos(a) * 2.5 * R, y = 0.3 + 2.3 * d + sin(a) * 2.0 * R + 1.1 * t, z = (h - 0.5) * 1.8 * d, r = (0.30 + 0.72 * d) * (0.55 + 0.75 * H(j)), o = (1 - k) ** 0.7 * ss(0, 0.03, t), hot = (1 - k) * (1.15 - 0.55 * v);
    fx.cloud(P(x, y, z), r * 1.35, [0.20 + 0.95 * hot, 0.05 + 0.20 * hot, 0.03], 0.95 * o); if (hot > 0.15) fx.cloud(P(x * 0.97, y - r * 0.22, z - 0.05), r * 0.85, [2.3, 0.45 + 1.35 * hot, 0.08 + 0.75 * hot * hot], 0.95 * o * ss(0.12, 0.5, hot)); } // the ball of fire
  if (u < 0.35) fx.light(P(0, 2, 0), 5.5, [1.6, 1.2, 0.8], 0.8 * (1 - u / 0.35));
  for (let j = 0; j < 90; j++) { const a = H(j) * TAU, s = 2.5 + 6.5 * H(j * 3), L = 0.8 + 1.1 * H(j * 5), t = u - 0.06 * H(j * 9); if (t < 0 || t > L) continue; const vx = cos(a) * s, vy = 4 + 8 * H(j * 7), vz = sin(a) * s * 0.6; fx.light(P(vx * t, 1 + vy * t - 4.9 * t * t, vz * t), 0.035 + 0.03 * H(j * 2), j % 3 ? [2.6, 1.5, 0.5] : [2.4, 0.6, 1.4], 1.1 * (1 - t / L), V(side * vx * 0.06, (vy - 9.8 * t) * 0.06, vz * 0.06).multiplyScalar(6)); } // sparks
  if (u < 2.6) { for (let j = 0; j < 44; j++) { const back = j * 0.035, t = u - back; if (t < 0) break; const q = looAt(t); fx.cloud(V(at.x + side * (q.x + 0.12 * sin(j * 3)), at.y + q.up - 1.7 - 0.5 * back, at.z), 0.34 + 0.70 * back, back < 0.22 ? [2.0, 1.1 - 3 * back, 0.25] : [0.62, 0.58, 0.60], (back < 0.22 ? 0.95 : 0.50) * (1 - back / 1.55)); } }
}
// The duck: nearly two metres from bill to tail, yellow, with shades. Its middle is where it sits in the water, it looks along +z, and its back is flat enough to stand on
export function quack(slim = 1) { const L = lump(), Y = 0xffc012, D = 0xffb80e, egg = (x, y, z, a = 26, b = 18) => new THREE.SphereGeometry(1, a, b).scale(x, y, z), body = egg(0.80 * slim, 0.52, 0.98, 34, 24), p = body.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); p.setY(i, Math.min(y, 0.40 + 0.25 * Math.max(0, y - 0.40)) + 0.55 * Math.max(0, -z - 0.50) ** 1.4); } body.computeVertexNormals();
  L.add(body, Y, 0, 0.50, 0).add(egg(0.40, 0.38, 0.40), Y, 0, 1.22, 0.62).add(egg(0.30, 0.26, 0.30), Y, 0, 0.92, 0.58); for (const e of [-1, 1]) L.add(egg(0.10, 0.24, 0.42, 18, 12), D, e * 0.755 * slim, 0.58, -0.12, 0.18, 0, 0);
  L.add(egg(0.26, 0.055, 0.24, 18, 10), 0xff5a10, 0, 1.17, 1.04, 0.10).add(egg(0.20, 0.045, 0.18, 18, 10), 0xe0420a, 0, 1.09, 1.00, -0.12);
  for (const e of [-1, 1]) L.add(egg(0.165, 0.125, 0.06, 18, 12), 0x0b0c10, e * 0.175, 1.34, 0.955, -0.12, e * 0.42).add(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 6), 0x0b0c10, e * 0.375, 1.37, 0.72, Math.PI / 2, 0, 0); L.add(new THREE.BoxGeometry(0.12, 0.035, 0.04), 0x0b0c10, 0, 1.38, 1.01);
  return L.geo((x, y) => (0.68 + 0.32 * ss(0.0, 0.7, y)) * 1.75); }
void mix;
