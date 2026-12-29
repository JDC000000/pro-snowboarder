// What can be picked up on the way down, the giant mushrooms, where the glory beer stands, and whose jump that was. Plain sums: no three.js, no page.
import { EXACT as Math } from './exact.js';
import { hash01 } from './rng.js';
export const PAY = { beer: 200, joint: 300, bikini: 500, glory: 500, named: 150, mushroom: 1000 }, NEAR = 2.4; // NEAR: metres from the middle of the rider that count as taking it
const cache = new WeakMap();
export const drinksOf = (t) => { let q = cache.get(t); if (!q) cache.set(t, (q = [...(t.pickups || [])].sort((a, b) => a.z - b.z))); return q; };
const wild = (t) => !!t.mountain?.quick && !t.mountain.park; // the four fast mountains: flights of eighty to a hundred metres
export const reachOf = (t) => (wild(t) ? 1.6 : t.mountain?.quick ? 1.4 : 1); // at speed the arm is longer
export const takes = (q, p, near = NEAR) => { const dx = q.x - p[0], dz = q.z - p[2]; if (dx * dx + dz * dz > near * near) return false; const y = q.y - p[1]; return y > -NEAR && y < 1.8 + NEAR; };

// Which way he is on: the way down the middle, or the other side of a fork.
const wayOf = (t, x, z) => { let line = t.lineX || (() => x), best = Math.abs(line(z) - x); for (const q of t.routes || []) if (q.risk > 1 && z > q.z0 + 30 && z < q.z1 - 30 && Math.abs(q.lineX(z) - x) < best) { best = Math.abs(q.lineX(z) - x); line = (v) => (v < q.z1 - 10 ? q.lineX(v) : t.lineX(v)); } return line; };
// A place for the glory beer: on the way he is riding, two and a half to four seconds ahead, on open snow he will be standing on and not flying over. null: nowhere good just now.
export function gloryBelongs(t, s, dice = 0) {
  const z0 = s.p[2], v = Math.max(8, s.v[2]) * (s.v[2] < 13 ? 1.12 : 1), line = wayOf(t, s.p[0], z0), end = Math.min(t.finishZ - 14, t.bounds.z1 - 10), side = hash01(Math.round(dice * 71 + z0)) > 0.5 ? 1 : -1;
  for (const secs of wild(t) ? [3.2, 3.0, 3.5, 2.8, 3.8, 2.6, 4.1] : [3.2, 3.0, 3.5, 2.8]) for (const w of [1.6 * side, 0, -1.6 * side, 3 * side, -3 * side]) { const z = z0 + v * secs, x = line(z) + w; if (z < end && open(t, x, z)) return { x, y: t.height(x, z) + 0.9, z }; }
  return null;
}
const n3 = [0, 1, 0];
function open(t, x, z) {
  const b = t.bounds; if (x < b.x0 + 20 || x > b.x1 - 20 || t.hitTree(x, -1e6, z, 1.9)) return false;
  for (const [a, c] of [[0, 0], [2, 0], [-2, 0], [0, 3], [0, -3]]) if (t.hole?.(x + a, z + c)) return false;
  for (const f of t.features) { if (Math.abs(wild(t) ? (f.lipX ?? f.x) - t.lineX(f.z) - x + t.lineX(z) : (f.lipX ?? f.x) - x) > (f.wide || 10) + 8) continue; /* measured from the line, which bends away from the jump */ const long = wild(t) ? (/pillows|rollers|slabs/.test(f.kind) ? (f.kind === 'pillows' ? 78 : 120) : f.rise < 1.6 && !f.sheer ? 74 : 108) : t.mountain?.quick ? (f.type === 'hip' || f.rise > 2 ? 96 : 76) : f.gap ? f.gap * 2 + 30 : 34; /* on a fast hill every jump throws you a long way */ if (/lip|cliff|hip|crevasse|creek|rock/.test(`${f.type} ${f.kind}`) || wild(t) && /pillows|rollers/.test(f.kind)) if (z > f.z - 7 && z < f.z + long) return false; } // in the air there, or about to be
  for (const r of t.rails || []) { const a = r.pts[0], e = r.pts[r.pts.length - 1]; if (z > a[2] - 10 && z < e[2] + 4) { const k = (z - a[2]) / Math.max(1, e[2] - a[2]); if (Math.abs(a[0] + (e[0] - a[0]) * k - x) < 2.6) return false; } }
  for (const q of t.scenes || []) if (Math.abs(q.z - z) < 9 + (q.len || 0) / 2 && Math.abs(q.x - x) < 7) return false;
  for (const q of t.pickups || []) if (Math.abs(q.z - z) < 5 && Math.abs(q.x - x) < 3) return false;
  t.normal(x, z, n3); return n3[1] > 0.72;
}
// The jump with a name that he took off from, or came down past the lip of. at: where he left the snow, p: where he landed.
export function namedBy(t, at, p) { let best = null, least = 1e9; for (const q of t.named || []) { const long = Math.max(8, q.len || 0); if (at[1] < q.z - 14 || at[1] > q.z + long + 4 || p[2] < q.z || Math.abs(at[0] - q.x) > (q.wide || 10) + 6) continue; const d = Math.abs(at[1] - q.z); if (d < least) { least = d; best = q; } } return best; }

// The giant mushrooms: whoever rides the log, or goes between the stems or under the caps beside it, has them. WIDE: metres to either side of the log, which lies twice that from the line. TALL: over the caps does not count.
export const WIDE = 5.6, TALL = 6.5;
export function capsAt(t, p) { for (const [i, q] of (t.scenes || []).entries()) { if (q.type !== 'mushrooms' || !q.pts || p[2] < q.z - 12 || p[2] > q.z + q.len + 12) continue; const [a, b] = [q.pts[0], q.pts[q.pts.length - 1]], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), u = ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / L, w = ((p[0] - a[0]) * dz - (p[2] - a[2]) * dx) / L; if (u > 0 && u < L && Math.abs(w) < WIDE && p[1] - t.height(p[0], p[2]) < TALL) return i; } return -1; }

// For the picture and the film, from the tape alone: which are gone at t (entries of terrain.pickups), and the glory beer that stands there, as { n, x, y, z, t0, gone } or null.
export function takenAt(rec, terrain, t) { const out = new Set(), all = terrain.pickups || []; for (const e of rec?.events || []) if (e.t <= t && /^(beer|joint|bikini)$/.test(e.type)) { const q = all.find((p) => p.id === e.data.id); if (q) out.add(q); } return out; }
export function gloryAt(rec, t) { const E = rec?.events || []; let g = null; for (const e of E) { if (e.t > t) break; if (e.type === 'glory') g = { ...e.data, t0: e.t, gone: 0 }; else if (g && e.type === 'gloryBeer') g.gone = e.t; else if (e.type === 'gloryGone') g = null; } return g && g.gone && t > g.gone + 0.8 ? null : g; }
