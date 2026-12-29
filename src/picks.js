// The five film reels hidden on every mountain. Each asks for a choice: down the harder way at a fork, off the side of a take-off, on top of a rail, between trees, or out wide.
// Worked out from the ground alone, the same every time. No three.js, no page.
import { EXACT as Math } from './exact.js';
import { shape, pointAt } from './rails.js';
import { hash01 } from './rng.js';
import { newRider, step } from './physics.js';
import { STEP } from './config.js';
import { reelBot } from './bot.js';
export const REELS = 5, NEAR = 1.8, CHEST = 0.95; // how close counts, and how high the middle of the rider is
const cache = new WeakMap(), n = [0, 1, 0], O = { x: 0, y: 0, z: 0, g: null };

export function placePicks(t) { // [{ id: 0..4, x, y, z, kind, via }]. via: where to jump from, or null
  if (!t.mountain && !t.custom || !t.lineX) return []; if (cache.has(t)) return cache.get(t);
  const line = t.lineX, seed = Math.round((t.seed || 0) * 13), out = [], free = (z, room = 95) => out.every((q) => Math.abs(q.z - z) > room), b = t.bounds;
  const clear = (x, z, r) => x > b.x0 + 24 && x < b.x1 - 24 && !t.hitTree(x, -1e6, z, r - 0.4) && !t.hole?.(x, z), add = (kind, x, y, z, via = null) => { out.push({ kind, x, y, z, via }); return true; };
  const wayIn = (x, z, len, r) => { const from = line(z - len); for (let d = 0; d <= len; d += 1.5) if (!clear(from + (x - from) * Math.min(1, (len - d) / (len * 0.8)), z - d, r)) return false; for (let d = 1; d <= 14; d += 1.5) if (!clear(x + (line(z + 30) - x) * d / 30, z + d, r)) return false; return true; }; // from the line to it, and on past it
  const idle = []; { const s = newRider(t, 'packed'), inp = { steer: 0, tuck: 0, brake: 0, crouch: 0, grab: 0, tweak: 0, spin: 0, flip: 0, special: 0 }; for (let k = 0; k < 12000 && s.mode !== 'done'; k++) { inp.steer = s.mode === 'ground' && s.speed > 5 ? lean(t, s) : 0; step(s, inp, t, STEP); if (k % 3 === 0) idle.push([...s.p]); } } // where the board goes with nobody steering it: no reel lies there
  const away = (x, z, far) => !idle.some((q) => Math.abs(q[2] - z) < 0.6 && Math.abs(q[0] - x) < far);
  // Ridden to from the line on every kind of snow before it is hidden there, so it can always be reached
  let tries = 40; const ridden = (q, near = 1.45, from = line) => tries-- > 0 && [['packed', 17], ['powder', 14], ['ice', 14], ['spring', 17]].every(([snow, max]) => { const s = newRider(t, snow), bot = reelBot(q, { max }), z = Math.max(8, q.z - 135), v = Math.min(12, 3 + z / 10); s.p = [from(z), t.height(from(z), z), z]; s.v = [0, -0.4 * v, v]; let low = 99; for (let k = 0; k < 3200 && s.p[2] < q.z + 4; k++) { step(s, bot(s, t), t, STEP); if (s.mode === 'bail') return false; const dx = s.p[0] - q.x, dy = s.p[1] + CHEST - q.y, dz = s.p[2] - q.z; low = Math.min(low, dx * dx + dy * dy + dz * dz); } return low < near * near; });
  // Off the side of a take-off: where a rider who jumps there with a full pop is a moment later
  function air(f, side) {
    const x = (f.lipX ?? f.x) + side * Math.min(7.5, Math.max(3.4, f.wide * 0.46)), z0 = f.z - 0.6; if (!clear(x, z0, 1.2) || !free(f.z)) return false; const s = newRider(t, 'packed'), x1 = line(f.z - 45), dx = x - x1, sp = 15 / Math.hypot(1, dx / 45, 0.5), inp = { steer: 0, tuck: 0, brake: 0, crouch: 0, grab: 0, tweak: 0, spin: 0, flip: 0, special: 0 };
    s.p = [x1 + dx * 0.45, 0, f.z - 24.75]; s.p[1] = t.height(s.p[0], s.p[2]); s.v = [sp * dx / 45, -0.5 * sp, sp]; s.yaw = Math.atan2(dx, 45); for (let k = 0; k < 600 && !(s.mode === 'air' && s.popped && s.airT >= 0.4); k++) { const eta = (z0 - s.p[2]) / Math.max(4, s.v[2]); inp.crouch = eta < 0.55 && eta > 0.02 ? 1 : 0; inp.steer = s.mode === 'ground' ? Math.max(-0.5, Math.min(0.5, -2.2 * (Math.atan2(x - s.p[0], Math.max(2, z0 - s.p[2])) - Math.atan2(s.v[0], s.v[2])))) : 0; step(s, inp, t, STEP); if (s.mode === 'bail' || s.p[2] > f.z + 20) return false; }
    if (s.mode !== 'air') return false; const X = s.p[0], z = s.p[2], y = s.p[1]; // a real rider, ridden into it
    if (Math.abs(X - line(z)) < 2.6 || idle.some((q) => Math.abs(q[2] - z) < 0.6 && Math.abs(q[0] - X) < 2.6 && Math.abs(q[1] - y) < 2.6) || !clear(X, z, 1.8) || y < (t.rim || t.height)(X, z) + 0.7) return false; for (let d = 2; d < 34; d += 2) if (!clear(X + (line(z + d) - X) * d / 60, z + d, 0.9)) return false;
    if (!ridden({ x: X, y: y + CHEST, z, via: [x, z0] }, 1.75)) return false; return add(t.hole?.(x, f.z + 3) ? 'gap' : 'air', X, y + CHEST, z, [x, z0]);
  }
  function rail(r) { const G = shape(r); if (Math.abs(r.pts[0][0] - line(r.pts[0][2])) < 3 || G.type === 'wall' || !free(G.z0)) return false; pointAt(G, G.len * 0.55, O); const q = { x: O.x, y: O.y + CHEST, z: O.z, via: [r.pts[0][0], r.pts[0][2] - 2.2] }; tries = 4; return ridden(q, 1.2) && add('rail', q.x, q.y, q.z, q.via); }
  function trees(z0, side) { for (let k = 0; k < 40; k++) for (let off = 10; off < 34; off += 2) { const z = z0 + k * 5, x = line(z) + side * off; if (z > 1330 || !free(z)) break; let near = 0; for (const [u, w] of [[4, 0], [-4, 0], [3, 3], [-3, 3], [3, -3], [-3, -3]]) if (t.hitTree(x + u, -1e6, z + w, 1.8)) near++; if (near > 1 && wayIn(x, z, 40, 1.15) && ridden({ x, y: t.height(x, z) + CHEST, z })) return add('trees', x, t.height(x, z) + CHEST, z); } return false; }
  function wide(z0, side) { for (let k = 0; k < 16; k++) for (const off of [40, 32, 25, 18]) { const z = z0 + k * 14, x = line(z) + side * off; if (tries < 1 || z > 1340 || !free(z, 60)) break; t.normal(x, z, n); if (n[1] > 0.6 && away(x, z, 6) && wayIn(x, z, off * 1.7, 1.2) && ridden({ x, y: t.height(x, z) + CHEST, z })) return add('wide', x, t.height(x, z) + CHEST, z); } return false; }

  // The harder way pays: just off its own line, late enough that you must have chosen it
  function fork(r) { for (const u of [0.72, 0.62, 0.52, 0.8, 0.44]) for (const w of [r.side * 3, -r.side * 3, r.side * 5, 0]) { const z = r.z0 + (r.z1 - r.z0) * u, x = r.lineX(z) + w; if (Math.abs(x - line(z)) < 12 || !free(z, 60) || !clear(x, z, 1.3) || !away(x, z, 8)) continue; tries = 4; if (ridden({ x, y: t.height(x, z) + CHEST, z }, 1.45, (q) => (q > r.z0 ? r.lineX(q) : line(q)))) return add('fork', x, t.height(x, z) + CHEST, z); } return false; }

  const side = hash01(seed) < 0.5 ? 1 : -1; for (const r of t.routes || []) if (r.risk > 1) fork(r); tries = 40;
  const jumps = t.features.filter((f) => /lip|cliff|hip|crevasse/.test(f.type) && f.z > 120).sort((p, q) => (/crev|cliff/.test(q.type) || q.creek ? 1 : 0) - (/crev|cliff/.test(p.type) || p.creek ? 1 : 0) || p.z - q.z), rails = [...(t.rails || [])].filter((r) => r.type !== 'wall').sort((p, q) => Math.abs(q.pts[0][0] - line(q.pts[0][2])) - Math.abs(p.pts[0][0] - line(p.pts[0][2])));
  const some = (list, make) => { const k = Math.floor(hash01(seed + 7) * list.length); for (let i = 0; i < list.length; i++) if (make(list[(i + k) % list.length])) return true; return false; };
  if (out.length < REELS) some(jumps.slice(0, 3), (f) => air(f, side) || air(f, -side)); if (out.length < REELS) some(rails.slice(0, 5), rail); tries = 40; if (out.length < REELS) trees(700, -side) || trees(300, side); if (out.length < REELS) some(jumps.slice(2), (f) => air(f, -side) || air(f, side));
  for (const [z, s] of [[230, side], [1000, -side], [520, -side], [780, side], [330, -side], [180, side], [1100, side]]) if (out.length < REELS) { tries = 14; wide(z, s); }
  tries = 40; for (const sure of [1, 0]) for (let z = 260; out.length < REELS && z < 1300; z += 25) for (const off of [6, -6, 9, -9]) { const x = line(z) + off, y = t.height(x, z) + CHEST; if (out.length < REELS && free(z, 40) && clear(x, z, 1.3) && away(x, z, 3) && (!sure || ridden({ x, y, z }))) add('wide', x, y, z); } // little room left: just off the line
  out.sort((p, q) => p.z - q.z).forEach((q, id) => { q.id = id; }); cache.set(t, out); return out;
}
function lean(t, s) { // the game's own nudge toward the arrows
  const z = s.p[2] + 16 + s.speed * 0.7; if (Math.abs(t.lineX(s.p[2]) - s.p[0]) > 45) return 0; let e = Math.atan2(t.lineX(z) - s.p[0], z - s.p[2]) - Math.atan2(s.v[0], s.v[2]); if (e > Math.PI) e -= 2 * Math.PI; if (e < -Math.PI) e += 2 * Math.PI; return Math.max(-0.4, Math.min(0.4, -1.6 * e));
}
export function reach(list, p) { for (const q of list) { const dx = q.x - p[0], dz = q.z - p[2]; if (dz > 3 || dz < -3) continue; const dy = q.y - p[1] - CHEST; if (dx * dx + dy * dy + dz * dz < NEAR * NEAR) return q; } return null; }

// The book: which ones have been found, kept for good.
export const reelsOf = (book, id) => (Array.isArray(book?.[id]?.reels) ? book[id].reels : []);
export const caught = (run) => [...new Set((run.rec?.events || []).filter((e) => e.type === 'pick').map((e) => e.data.id))];
export function keepReels(book, mountain, run) { // files what this ride found. Returns { fresh, have, of, full }: full only on the ride that finds the last one
  const page = book[mountain.id] ||= { best: 0, goals: {} }, had = reelsOf(book, mountain.id), fresh = caught(run).filter((id) => !had.includes(id)); if (fresh.length) page.reels = [...had, ...fresh].sort((a, b) => a - b);
  return { fresh, have: had.length + fresh.length, of: REELS, full: fresh.length > 0 && had.length + fresh.length >= REELS };
}
