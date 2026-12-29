// Rails, boxes, logs and walls as plain sums: where the top line is, and how far along and beside it a point is.
import { EXACT as Math } from './exact.js';
export const DRAG = { rail: 0.035, box: 0.055, log: 0.15, wall: 0.06 }; // glide friction by material
const cache = new WeakMap();
// Geometry worked out once for each rail: straight pieces with a level heading (hx, hz), a true direction (dx, dy, dz) and where each one starts.
export function shape(r) {
  let G = cache.get(r); if (G) return G; const segs = []; let u = 0;
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, ay, az] = r.pts[i - 1], [bx, by, bz] = r.pts[i], X = bx - ax, Y = by - ay, Z = bz - az, len = Math.sqrt(X * X + Y * Y + Z * Z), flat = Math.sqrt(X * X + Z * Z) || 1e-6; if (len < 0.05) continue;
    segs.push({ x: ax, y: ay, z: az, len, u, dx: X / len, dy: Y / len, dz: Z / len, hx: X / flat, hz: Z / flat, h: flat / len, yaw: Math.atan2(X, Z) }); u += len;
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, , z] of r.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  G = { id: r.id, type: r.type, segs, len: u, half: (r.wide || 0.1) / 2, high: r.high ?? 0.5, mu: DRAG[r.type] ?? 0.05, x0, x1, z0, z1 }; cache.set(r, G); return G;
}
export const segAt = (G, u) => { let i = 0; while (i < G.segs.length - 1 && u >= G.segs[i + 1].u) i++; return G.segs[i]; };
export function pointAt(G, u, o) { const g = segAt(G, u), k = u - g.u; o.x = g.x + g.dx * k; o.y = g.y + g.dy * k; o.z = g.z + g.dz * k; o.g = g; return o; } // runs on straight past either end
export function beside(G, x, z, o) { // o.u metres along the line, o.lat metres to its left (looking down it), o.y height of the top there
  let best = 1e9;
  for (let i = 0; i < G.segs.length; i++) {
    const g = G.segs[i], X = x - g.x, Z = z - g.z, flat = g.len * g.h; let k = X * g.hx + Z * g.hz; const lat = X * g.hz - Z * g.hx, over = k < 0 ? (i ? -k : 0) : k > flat ? (i < G.segs.length - 1 ? k - flat : 0) : 0, d = Math.abs(lat) + over * 1.01;
    if (d < best) { best = d; if (over) k = k < 0 ? 0 : flat; o.u = g.u + k / g.h; o.lat = lat; o.g = g; o.y = g.y + g.dy * k / g.h; }
  }
  return o;
}
export const railById = (terrain, id) => terrain.rails?.find((r) => r.id === id) || null;
