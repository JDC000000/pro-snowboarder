// The floor of the party, zone by zone: where a rider usually comes to rest, where the tub and the round track for the bike lie from there, and what has to stay free of people. All in metres of the party: x to the side of the stage, z down the hill from the line.
// Only numbers, no drawing, so that the finale can read it too.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ZONES = { // stop: how far down he stops; tub, ring: the middle of each; close: the ribs of the whale stand over the floor, and no lens looks from behind them
  'x-games': { stop: 26.8, tub: [-9.75, 36.0], ring: [9.4, 31.2] }, seymour: { stop: 30.2, tub: [-9.8, 40.6], ring: [9.4, 34.6] }, callahan: { stop: 17.7, tub: [-9.75, 27.6], ring: [9.4, 24.4] }, 'peak-chair': { close: true, stop: 21.3, tub: [-9.75, 31.0], ring: [10.2, 27.6] }, backcountry: { stop: 16.8, tub: [-9.75, 26.8], ring: [9.4, 23.6] } };
export const planOf = (id) => ZONES[id] || ZONES['x-games'];
export const TUB_R = 1.32, TUB_RIM = 1.08, TUB_WATER = 0.80, LANE = 1.35, RING = { r: 3.4, wide: 3.0, in: 1.9, out: 4.9 }; // half the width of the way to the tub; the middle line of the track and its width
export const KICK = { long: 1.9, wide: 1.5, high: 0.46 }; // where a little ramp may stand at the top of the ring, thrown towards the middle of the floor: the finale builds its own, so there is none in the party
const ROOM = RING.out + 0.3, FAR = ROOM + 2.8;
// Out of the ring: whoever would stand on the track is moved outward, those behind him make room.
export function offRing(p, x, z, k = 1) { const dx = x - p.ring[0], dz = z - p.ring[1], d = Math.hypot(dx, dz); if (d >= FAR || k <= 0) return [x, z]; const to = ROOM + d * (FAR - ROOM) / FAR, q = d < 0.05 ? [-1, 0] : [dx / d, dz / d], m = (to - d) * k; return [x + q[0] * m, z + q[1] * m]; }
// Out of a straight way from a to b, half as wide as w.
export function offWay(ax, az, bx, bz, w, x, z, k = 1) { const ux = bx - ax, uz = bz - az, l = Math.hypot(ux, uz) || 1, X = x - ax, Z = z - az, t = (X * ux + Z * uz) / l, s = (X * uz - Z * ux) / l, far = w * 2.3; if (t < -0.5 || t > l || Math.abs(s) >= far || k <= 0) return [x, z]; const m = (w + Math.abs(s) * (far - w) / far - Math.abs(s)) * k * ss(-0.5, 0.6, t), e = s < 0 ? -1 : 1; return [x + e * m * uz / l, z - e * m * ux / l]; }
// Where the bike comes onto the ring from where he stopped.
export function onto(p, x, z) { const dx = x - p.ring[0], dz = z - p.ring[1], d = Math.hypot(dx, dz) || 1; return [p.ring[0] + dx / d * RING.r, p.ring[1] + dz / d * RING.r]; }
export const freeWays = (p, wx, wz, since, x, z) => { const k = ss(0.1, 1.5, since); if (!k) return [x, z]; const [ex, ez] = onto(p, wx, wz); [x, z] = offWay(wx, wz, p.tub[0], p.tub[1], LANE, x, z, k); [x, z] = offWay(wx, wz, ex, ez, 1.0, x, z, k); return offRing(p, x, z, k); };
// Where whoever holds up a word stands while he undresses (from where he stopped) and after the cut to the bike (from where that comes to rest), so that no word hides another and none is behind him.
// j: the four who judge, c: the two of the front row, h: the cardboard of the crowd, by number. The first list is for a camera to the one side of him; for the other stance it is mirrored.
export const SPOTS = { strip: { j0: [-3.9, 3.56], j1: [-1.19, 5.2], j2: [-0.17, 5.81], j3: [0.84, 6.43], c0: [-4.48, 4.14], h0: [-0.49, 6.56], c1: [0.61, 7.23], h3: [-5.53, 3.5] },
  bike: { j0: [-2.15, 5.1], j1: [-0.95, 5.1], j2: [1.75, 5.1], j3: [2.95, 5.1], c0: [-1.0, 5.9], h0: [1.95, 5.9], c1: [3.2, 5.9], h3: [-4.7, 5.9], h9: [4.5, 5.9], h2: [5.8, 5.9] } };
// Behind the bike once it stands: nobody's head beside his shoulders. h: where it stands; the way of the look runs straight down the hill.
export function offLook(h, x, z) { const d = z - h[1], l = x - h[0] - 0.25, w = 0.8 + 0.086 * d; if (d < 0.8 || d > 17 || Math.abs(l) > 2.2 * w) return [x, z]; return [h[0] + 0.25 + (l < 0 ? -1 : 1) * (w + Math.abs(l) * 1.2 / 2.2), z]; }
// Everything the finale needs, in the world's own coordinates as well. who: where he stands, { x, z } in the world; without it, where he usually stops.
export function partyLanes(terrain, place, who = null) {
  const p = planOf(terrain.mountain?.id), s = place.side, at = (x, z) => { const X = place.x + s * x, Z = place.z + z; return { x: X, y: terrain.height(X, Z), z: Z }; }, wx = who ? (who.x - place.x) * s : 0, wz = who ? who.z - place.z : p.stop, [ex, ez] = onto(p, wx, wz), dx = p.tub[0] - wx, dz = p.tub[1] - wz, l = Math.hypot(dx, dz) || 1, tub = at(...p.tub), foot = at(p.tub[0], p.tub[1] - 0.9).y + 0.02; // the tub stands level, a little below the snow on the upper side
  return { side: s, stop: { party: [wx, wz], ...at(wx, wz) }, tub: { party: p.tub, ...tub, r: TUB_R, rim: foot + TUB_RIM, water: foot + TUB_WATER, lane: { from: at(wx, wz), to: at(p.tub[0] - dx / l * (TUB_R + 0.5), p.tub[1] - dz / l * (TUB_R + 0.5)), wide: LANE * 2, long: l } },
    ring: { party: p.ring, ...at(...p.ring), r: RING.r, wide: RING.wide, enter: at(ex, ez), from: Math.atan2(ex - p.ring[0], ez - p.ring[1]), at: (a) => at(p.ring[0] + Math.sin(a) * RING.r, p.ring[1] + Math.cos(a) * RING.r) }, // a: from straight down the hill round towards the stage
    way: 1, // he rides with a growing: up past the stage, over the ramp at a = pi, back across the floor
    kicker: { party: [p.ring[0], p.ring[1] - RING.r], ...at(p.ring[0], p.ring[1] - RING.r), a: Math.PI, ...KICK } };
}
// On an upright phone the stage is far behind him and the band no bigger than a thumb. So once in every such ending the film goes over to them, close enough to know them by: [from, to] on the act's clock, where he does nothing but go from one thing to the next. In and out are clean cuts.
// bike: the way from the doughnuts to the ramp; tub: between the shake of his hair and the first pint; surf: they pass him along on his back. (The rockstar plays with them himself, and the jet hangs over their stage: end-jet.js looks at both through a longer lens.)
export const BAND_AT = { bike: [6.12, 7.62], tub: [6.92, 8.42], surf: [6.49, 8.00] };
export const bandLook = (ending, w) => { const q = BAND_AT[ending]; return q && w >= q[0] && w < q[1] ? (w - q[0]) / (q[1] - q[0]) : -1; }; // how far through it, or -1
// Metres from the middle of the stage (x across the party, up over the boards, z down the hill): the lens, first and last, what it looks at, and the name on its balloons.
export const BAND_EYE = { from: [[5.1, 2.5, -13.1], [4.8, 2.3, -12.3]], at: [[0.50, 3.62, 0], [0.45, 3.57, 0]], fov: 54, name: [2.86, 4.4, -5.34, 2.25, -0.30] };
// On an upright phone, how far down the picture his head begins: under the score and the line for the thumb. The two who talk sit below him then (host.js), so he may fill the rest.
export const HEAD = 0.24;
