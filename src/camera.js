// The chase camera for riding and the film cameras for the tape.
// Film cameras are worked out from the recording alone, so a given moment always frames the same way.
import { CFG } from './config.js';
import { F } from './recorder.js';

const c01 = (v) => Math.max(0, Math.min(1, v)), wrapA = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), soft = (v) => { const k = c01(v); return k * k * (3 - 2 * k); };
// A value on a spring that never overshoots, solved exactly, so 60, 120 or 144 pictures a second and uneven ones all end in the same place. vt: how fast the goal itself moves.
class Damp { constructor(x = 0) { this.x = x; this.v = 0; } set(x, v = 0) { this.x = x; this.v = v; return this; } go(to, w, dt, vt = 0) { const e = this.x - to + vt * dt, u = this.v - vt, k = (u + w * e) * dt, q = Math.exp(-w * dt); this.x = to + (e + k) * q; this.v = vt + (u - w * k) * q; return this.x; } }
const smax = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * 0.25; }; // the larger of two, rounded where they cross
const VIEW = { slow: 52, fast: 81, calm: 59, v0: 8, v1: 31, kick: 5, most: 87 }; // the lens: degrees from top to bottom at a walk and at 120 km/h, what a burst of speed adds, and where it stops
export const WHIP = 0.12; // seconds the look back takes: a whip of the wrist, not a cut
// Everything hangs on the rider: where the camera stands is an angle, a distance and a height about him, each on its own spring, so nothing can jump from one way of riding to another.
export function makePlayCam(camera, terrain) {
  const D = (x) => new Damp(x), ax = D(), ay = D(), az = D(), yaw = D(), lead = D(), fall = D(-0.4), back = D(5), up = D(1.6), orbit = D(), aside = D(), steep = D(), fov = D(CFG.camFov), roll = D(), dip = D(), fast = D(), near = D(), aim = D(8), high = D(2.1), px = D(), pz = D(), lift = D(), land = [D(), D(), D()], hang = D(), lag = D(), push = D(), tall = D(), grip = D();
  const all = [lead, orbit, aside, steep, roll, dip, fast, near, px, pz, lift, hang, push, tall, grip]; let knock = 0, tight = false, fresh = true, shake = 0, was = '', heli = null, whip = 0, spinWay = 1, P0 = null, flown = 0, thud = 0, thudT = 0;
  const lineAt = (z) => { const f = terrain.lineX; return f ? f(Math.min(z, terrain.finishZ ?? z)) : null; };
  const api = {
    calm: false, reset() { fresh = true; was = ''; }, toggle() { tight = !tight; }, close(v) { tight = !!v; }, bump(k) { if (!api.calm) shake = Math.min(1, shake + k); },
    get looking() { return whip; },
    // s: the rider. pos: where he is drawn. chase: how close the slide is, 0 to 1, or run.chase itself
    update(s, pos, dt, chase = 0) {
      const h = Math.max(1e-4, Math.min(dt, 0.1)), sp = s.speed, flat = Math.hypot(s.v[0], s.v[2]), rail = s.mode === 'rail', air = s.mode === 'air' && s.airT > 0.08, ground = s.mode === 'ground', ttl = Math.min(s.ttl ?? 1, 9), far = Math.min(s.far ?? ttl, ttl), total = s.airT + far, C = typeof chase === 'number' ? chase : chase ? chase.near ?? c01(1 - (chase.gap ?? 60) / 60) : 0;
      const moved = P0 && Math.hypot(pos[0] - P0[0], pos[1] - P0[1], pos[2] - P0[2]) > Math.max(6, sp * h * 4 + 3); if (moved) fresh = true; const vt = fresh || !P0 ? [0, 0, 0] : [(pos[0] - P0[0]) / h, (pos[1] - P0[1]) / h, (pos[2] - P0[2]) / h]; P0 = [pos[0], pos[1], pos[2]];
      // which way the ride is going, and which way it is about to go
      const head = flat > 1.2 ? Math.atan2(s.v[0], s.v[2]) : fresh ? 0 : yaw.x, base = fresh ? head : yaw.x + wrapA(head - yaw.x); let turn = 0;
      if (!air) { turn = -s.edge * 0.12 * c01(sp / 12); const x1 = lineAt(pos[2] + 12 + sp * 1.25), x0 = lineAt(pos[2]); if (x1 !== null && Math.abs(x0 - pos[0]) < 30) turn += Math.max(-0.26, Math.min(0.26, wrapA(Math.atan2(x1 - pos[0], 12 + sp * 1.25) - head) * 0.55)) * (1 - c01((Math.abs(x0 - pos[0]) - 14) / 16)) * c01(sp / 8); }
      const slope = sp > 1.5 ? Math.asin(Math.max(-1, Math.min(1, s.v[1] / Math.max(sp, 0.5)))) : fall.x;
      if (fresh) { yaw.set(base); fall.set(ground ? Math.atan((terrain.height(pos[0] + Math.sin(base) * 4, pos[2] + Math.cos(base) * 4) - terrain.height(pos[0], pos[2])) / 4) : slope); fov.set(VIEW.slow); lag.set(sp); ax.set(pos[0]); ay.set(pos[1]); az.set(pos[2]); for (const q of all) q.set(0); whip = s.lookBack ? 1 : 0; shake = knock = thud = 0; }
      yaw.go(base, air ? 3.6 : rail ? 5 : 6.2, h); lead.go(turn, 4.2, h); fall.go(Math.max(-1.05, Math.min(0.25, slope)), air ? 2.6 : 4.6, h); hang.go(air ? 1 : 0, air ? 4 : 5, h);
      // the hand that holds the camera follows the rider at once from side to side, and takes the bumps out of up and down
      ax.go(pos[0], 16, h, vt[0]); az.go(pos[2], 16, h, vt[2]); ay.go(pos[1], 7, h, vt[1] * 0.96);
      // a big air: round to the side while the grab is held, back behind him in time to see the landing. The signature goes further round.
      const u = air && total > 0.1 ? s.airT / total : 0, arc = Math.sin(Math.PI * c01((u - 0.02) / 0.74)) ** 2; if (!air || s.airT < 0.12) spinWay = s.spin || s.spunTotal ? Math.sign(s.spunTotal || s.spin) || 1 : Math.sin(yaw.x) > 0 ? -1 : 1;
      orbit.go(!air ? 0 : s.sig ? arc * 1.9 * Math.sign(s.sig.spin || 1) : (s.grab || orbit.x * spinWay > 0.2 ? 1 : 0.35) * c01((total - 1.0) / 1.0) * arc * 0.80 * spinWay, 4.6, h);
      const k = (tight ? 0.62 : 1) * (typeof window !== 'undefined' && window.innerHeight < 500 ? 0.84 : 1); near.go(C, 2.4, h); aside.go(rail ? 1 : 0, 4, h); steep.go(air ? steep.x : c01((-Math.sin(fall.x) - 0.34) / 0.42), 3, h); fast.go((rail ? 0.4 : air ? 0.6 : 1) * soft((sp - 11) / 20), 2.6, h); lag.go(sp, 1.5, h); push.go(c01((sp - lag.x) / 6), 5, h); grip.go(air && s.grab ? 1 : 0, 2.2, h); /* a held grab is worth a closer look */ tall.go(air ? soft((total - 1.1) / 1.7) * c01(Math.sin(Math.PI * Math.min(1, 0.16 + 1.02 * c01(u)))) : 0, air ? 3.4 : 5, h); // tall: how high and long this air is, most just before the top, and gone again by the landing, so the board meets the snow large
      const slow = 1.0 * (1 - c01(sp / 13)), B = (CFG.camBack + 0.25) * 0.69 * k * (rail ? 0.8 : air ? 1.02 + 0.06 * c01(total - 1) : 1) * (1 - 0.22 * near.x) * (1 - (api.calm ? 0.10 : 0.23) * fast.x) * (1 + 0.30 * tall.x), T = ((CFG.camUp + 0.50) * 0.88 * k * (rail ? 0.66 : air ? 0.80 : 1) + (rail || air ? 0 : steep.x * 0.8) + slow) * (1 - 0.42 * near.x) * (1 - 0.30 * fast.x) + 0.85 * k * tall.x;
      if (fresh) { back.set(B); up.set(T); aim.set(8); high.set(2.1); } back.go(B, 4, h); up.go(T, 4, h);
      if (was === 'air' && (ground || rail) && !api.calm) { knock = Math.min(0.95, 0.14 + (s.land?.impact || 3) * 0.07 + 0.12 * soft((flown - 1.0) / 1.6)); thud = Math.min(1, thud + 0.8 * soft((flown - 1.0) / 1.6) + 0.5 * c01(((s.land?.impact || 0) - 4) / 6)); thudT = s.t; } flown = air ? s.airT : ground || rail ? 0 : flown; was = s.mode; dip.go(-knock, 13, h); knock *= Math.exp(-9 * h); // the knees of whoever holds the camera
      { const go = Math.sign((s.lookBack ? 1 : 0) - whip) * h / (api.calm ? 1e-3 : WHIP); whip = go > 0 ? Math.min(1, whip + go) : go < 0 ? Math.max(0, whip + go) : whip; }
      const w = soft(whip), R = back.x * (1 + 0.16 * Math.abs(orbit.x) / 2) * (1 - w) + 6.2 * w, side = yaw.x + orbit.x + aside.x * 0.42 + w * (Math.PI - 0.24), dx = Math.sin(side), dz = Math.cos(side), drop = Math.sin(fall.x), cosF = Math.max(0.55, Math.cos(fall.x));
      let X = ax.x - dx * R * cosF, Z = az.x - dz * R * cosF, Y = ay.x - drop * R * Math.cos(orbit.x + aside.x * 0.42 + w * Math.PI) * (1 - 0.45 * w) + up.x * (1 - w) + 1.0 * w;
      // trunks are pushed round, not through; it starts a little before one is reached
      { let tx = 0, tz = 0; if (terrain.hitTree) for (const e of [0, 0.12, 0.26]) { const x = X + s.v[0] * e, z = Z + s.v[2] * e, q = terrain.hitTree(x, Y + s.v[1] * e - 1, z, 2.6); if (q) { const a = x - q.x, b = z - q.z, L = Math.hypot(a, b) || 1, out = Math.max(0, 3.0 - L); if (out > Math.hypot(tx, tz)) { tx = a / L * out; tz = b / L * out; } } } px.go(tx, 9, h); pz.go(tz, 9, h); X += px.x; Z += pz.x; { const q = terrain.hitTree?.(X, Y - 1, Z, 0.9); if (q) { const a = X - q.x, b = Z - q.z, L = Math.hypot(a, b) || 1, out = Math.max(0, 1.15 - L); X += a / L * out; Z += b / L * out; } } }
      // over the ground: the spring lifts it early, and a rounded floor holds where the spring is late
      { let g = -1e9; for (const [a, b] of [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) g = Math.max(g, terrain.height(X + a, Z + b)); let need = g + 1.1 - Y; for (const e of [0.35, 0.65]) need = Math.max(need, (terrain.height(X + (pos[0] - X) * e, Z + (pos[2] - Z) * e) + 0.35 - (Y + (pos[1] + 1 - Y) * e)) / (1 - e)); lift.go(Math.max(0, Math.min(4, need)), 9, h); Y = smax(Y + lift.x, terrain.height(X, Z) + 0.75, 0.7); }
      // where it looks: down the line on the snow, toward the landing in the air, never so far that he leaves the middle of the picture
      const look = yaw.x + lead.x, reach = aim.go(8 * k * (1 - 0.35 * Math.abs(Math.sin(orbit.x))) * (1 - w), 5, h), hi = high.go((3.0 - steep.x * 1.7) * (1 - 0.35 * near.x), 4, h), away = reach * (1 - c01(Math.abs(orbit.x) * 0.55)); let lx = ax.x + Math.sin(look) * away * cosF, ly = ay.x + drop * away + hi, lz = az.x + Math.cos(look) * away * cosF;
      { const g = 9.81, t = air ? Math.min(far, 3.2) : 0, L = air && far < 8.5 ? [pos[0] + s.v[0] * t, pos[1] + s.v[1] * t - g * t * t / 2, pos[2] + s.v[2] * t] : null; const wsum = hang.x * (L ? c01((total - 0.7) / 0.9) * (0.30 + 0.30 * u) : 0); land[0].go(L ? (L[0] - lx) * wsum : 0, 4.5, h); land[1].go(L ? (L[1] + 0.8 - ly) * wsum : 0, 4.5, h); land[2].go(L ? (L[2] - lz) * wsum : 0, 4.5, h); if (fresh) for (const q of land) q.set(0); lx += land[0].x * (1 - w); ly += land[1].x * (1 - w); lz += land[2].x * (1 - w); }
      lx += (ax.x - Math.sin(yaw.x) * 5 - lx) * w; ly += (ay.x + 2.2 - ly) * w; lz += (az.x - Math.cos(yaw.x) * 5 - lz) * w;
      { const q = s.t < 2.6 && (heli ??= (terrain.props || []).find((o) => o.type === 'heli') || 0), g = q ? soft(s.t / 0.4) * (1 - soft((s.t - 1.0) / 1.4)) * (1 - w) * soft((q.z - Z - 2) / 9) : 0; if (g > 0) { const e = g * 0.42, L = Math.hypot(lx - X, lz - Z) || 1, hx = q.x - X, hz = q.z - Z, H = Math.hypot(hx, hz) || 1, y = (Math.max(q.y, terrain.height(q.x, q.z) + 5) - Y) / H * L + Y; if (hz > 2) { lx += (X + hx / H * L - lx) * e; lz += (Z + hz / H * L - lz) * e; ly += (y - ly) * e * 0.45; } } } // the machine that brought you up is still there: a glance at it, then down the line
      const F0 = Math.min(VIEW.most, VIEW.slow + ((api.calm ? VIEW.calm : VIEW.fast) - VIEW.slow) * soft((sp - VIEW.v0) / (VIEW.v1 - VIEW.v0)) + (api.calm ? 0 : push.x * VIEW.kick + near.x * 4)) - (api.calm ? 0 : 10 * tall.x + 9 * grip.x); fov.go(F0 * (1 - w) + 46 * w, whip > 0 && whip < 1 ? 20 : 3.4, h); const wide = fov.x + (camera.aspect < 1.2 ? 14 : 0);
      { // turned back toward the rider when the look strays: at most this much of the half picture
        const rx = pos[0] - X, ry = pos[1] + 0.9 - Y, rz = pos[2] - Z, a = Math.atan2(rx, rz), b = Math.atan2(lx - X, lz - Z), half = Math.tan(wide * Math.PI / 360), top = Math.atan(half * Math.min(1.8, camera.aspect || 1.7)) * 0.36, topY = Math.atan(half) * 0.60, q = wrapA(b - a), ea = Math.atan2(ry, Math.hypot(rx, rz)), eb = Math.atan2(ly - Y, Math.hypot(lx - X, lz - Z)), bend = (v, m) => m * Math.tanh(v / m), A = a + bend(q, top), E = ea + bend(eb - ea, topY); lx = X + Math.sin(A) * Math.cos(E) * 10; ly = Y + Math.sin(E) * 10; lz = Z + Math.cos(A) * Math.cos(E) * 10; }
      roll.go(s.edge * CFG.camRoll * (rail ? 0.2 : air ? 0.1 : 1), rail ? 5 : 7, h); shake *= Math.exp(-7 * h); thud *= Math.exp(-6.5 * h); const hit = thud * (api.calm ? 0 : 1), H1 = Math.sin((s.t - thudT) * 34) * hit; const still = api.calm ? 0 : 1, rumble = near.x * near.x * near.x, j = (fast.x * fast.x * (air ? 0.006 : 0.017) + rumble * 0.075) * still, J = (q) => Math.sin(s.t * 23 + q * 9) * 0.6 + Math.sin(s.t * 37 + q * 4) * 0.4, floor = terrain.height(X, Z) + 0.5;
      camera.up.set(0, 1, 0); camera.position.set(X + J(1) * j, Math.max(floor, Y + dip.x + Math.sin(s.t * 71) * shake * 0.10 * still + J(2) * j), Z); camera.lookAt(lx + J(1) * j, ly + dip.x * 0.55 + J(4) * j - H1 * 0.20, lz); camera.rotateZ(-roll.x * (1 - 2 * w) + J(3) * j * 0.25 + Math.sin(s.t * 9.1) * rumble * 0.006 * still + Math.sin((s.t - thudT) * 27) * hit * 0.013);
      camera.near = 0.3; camera.far = 34000; camera.fov = wide; camera.updateProjectionMatrix(); fresh = false;
    },
  };
  return api;
}

const A = new Float32Array(F), B = new Float32Array(F), S = new Float32Array(F), M = new Float32Array(F);
const wob = (t, k) => Math.sin(t * 1.7 + k * 9.1) * 0.5 + Math.sin(t * 3.1 + k * 4.7) * 0.3 + Math.sin(t * 6.7 + k * 2.3) * 0.2;

function clear(terrain, x, y, z, X, Y, Z) { // is the straight line open air?
  for (let i = 1; i < 40; i++) { const k = i / 40; if (terrain.height(x + (X - x) * k, z + (Z - z) * k) > y + (Y - y) * k + 0.4) return false; }
  const L = Math.hypot(X - x, Y - y, Z - z); // and no tree in the last stretch, where the ray is near the snow
  for (let d = 2; d < Math.min(220, L); d += 1.5) { const k = 1 - d / L; if (terrain.height(x + (X - x) * k, z + (Z - z) * k) > y + (Y - y) * k) return false; if (terrain.hitTree(x + (X - x) * k, y + (Y - y) * k, z + (Z - z) * k, 1)) return false; }
  return true;
}
// How much of what is behind the rider is sky or far mountain: rays through the upper part of the frame that miss this slope.
function skyline(terrain, X, Y, Z, x, y, z, tall) {
  let open = 0; const L = Math.hypot(x - X, z - Z), rx = (z - Z) / L, rz = -(x - X) / L;
  for (const [a, b] of [[-0.45, 0.3], [0, 0.42], [0.45, 0.3], [-0.45, 0.12], [0.45, 0.12]]) {
    const dx = x + rx * a * tall - X, dy = y + 0.7 + b * tall - Y, dz = z + rz * a * tall - Z; let hit = false;
    for (let k = 1.03; k < 9 && !hit; k *= 1.07) hit = terrain.height(X + dx * k, Z + dz * k) > Y + dy * k; if (!hit) open++;
  }
  return open / 5;
}
// How often bare rock is what stands behind the rider, 0 to 1: dark clothes vanish against it.
function rockBehind(terrain, rec, t0, t1, X, Y, Z) { let n = 0; if (!terrain.normal) return 0; for (const k of [0.15, 0.4, 0.65, 0.9]) { rec.sample(t0 + (t1 - t0) * k, B); const dx = B[1] - X, dy = B[2] + 0.9 - Y, dz = B[3] - Z; for (let q = 1.01; q < 12; q *= 1.05) if (terrain.height(X + dx * q, Z + dz * q) > Y + dy * q) { if (terrain.normal(X + dx * q, Z + dz * q, N3)[1] < 0.66) n++; break; } } return n / 4; }
// How far the hill seems to lean in the picture when you look along (dx, dz): nothing straight up or down it, its whole angle from the side.
function tilt(terrain, x, z, dx, dz) { const e = 9, gx = (terrain.height(x + e, z) - terrain.height(x - e, z)) / (2 * e), gz = (terrain.height(x, z + e) - terrain.height(x, z - e)) / (2 * e), l = Math.hypot(dx, dz) || 1; return Math.abs(Math.atan((gx * dz - gz * dx) / l)); }
const SX = 0.876, SZ = 0.482; // where the sun is, seen from above
// Pick a long-lens spot that keeps the rider in sight from t0 to t1. Null when every spot is blocked.
// Tripods low on the snow, across the slope, come first: from there the rider stands against the skyline.
const SPOTS = []; for (const h of [2.6, 5, 9]) for (const d of [60, 90, 130, 180]) for (const dz of [-40, -15, 10, 40, 80]) for (const s of [-1, 1]) SPOTS.push([s * d, dz, null, h]);
for (const h of [1.3, 3]) for (const d of [10, 22, 38]) for (const dz of [16, 28, 45, 70]) for (const s of [-1, 1]) SPOTS.push([s * d, dz, null, h]); // close below, looking up at the rider
SPOTS.push([-330, 70, -14], [330, 70, -14], [-300, 150, -45], [300, 150, -45], [-190, 400, -95], [200, 420, -90], [-60, 460, -120], [-300, 260, -10], [300, 260, -10], [-150, 330, 10], [160, 330, 20]);
// Something close to the lens at the side of the frame, soft and dark: it is what makes a long lens look long. 0 to 1.
function front(terrain, X, Y, Z, x, y, z, tall) { if (!terrain.hitTree) return 0; const L = Math.hypot(x - X, z - Z), ux = (x - X) / L, uz = (z - Z) / L; let n = 0; for (const d of [7, 11, 16, 24, 34]) { if (d > L * 0.5) break; const half = tall * d / L * 1.2; for (const s of [-1, 1]) for (const k of [0.7, 1.0]) if (terrain.hitTree(X + ux * d - uz * half * k * s, Y - 1, Z + uz * d + ux * half * k * s, 0.6 + half * 0.15)) { n++; break; } } return Math.min(1, n * 0.6); }
export function longSpot(terrain, rec, t0, t1, tall = 8) {
  const mid = (t0 + t1) / 2; rec.sample(mid, A); const [x, y, z] = [A[1], A[2], A[3]]; let best = null, most = 0;
  for (const [dx, dz, up, h] of SPOTS) {
    const low = up === null, X = Math.max(-460, Math.min(460, x + dx)), Z = z + dz, g = terrain.height(X, Z), Y = low ? g + h : Math.max(y + up, g + 14); let seen = 0;
    if (terrain.hitTree(X, g, Z, 3)) continue;
    for (let i = 0; i < 16 && seen >= i - (low ? 0 : 1); i++) { rec.sample(t0 + (t1 - t0) * i / 15, B); if (clear(terrain, X, Y, Z, B[1], B[2] + 0.06, B[3])) seen++; }
    if (seen < (low ? 16 : 15)) continue;
    let sky = 0; for (const k of [0.25, 0.6, 1]) { rec.sample(t0 + (t1 - t0) * k, B); sky += skyline(terrain, X, Y, Z, B[1], B[2], B[3], tall) / 3; }
    const L = Math.hypot(x - X, z - Z), into = ((x - X) * SX + (z - Z) * SZ) / L, away = Math.hypot(x - X, y - Y, z - Z); // toward the sun the snow in the air lights up
    const tip = tilt(terrain, x, z, x - X, z - Z), v = 1 + sky * 1.5 - rockBehind(terrain, rec, t0, t1, X, Y, Z) * 0.8 - Math.max(0, tip - 0.20) * 2.6 + front(terrain, X, Y, Z, x, y, z, tall) * 0.22 - Math.max(0, (y - Y) / L - 0.20) * 2.5 + (seen - 15) * 0.1 + into * 0.22 - Math.max(0, tall * 1.1 - away) * 0.2; if (v > most) { most = v; best = [X, Y, Z]; }
  }
  return best;
}

function above(terrain, rec, t) { let h = 0; for (let i = 0; i < 9; i++) { rec.sample(t - 0.6 + i * 0.15, A); h += Math.max(0, A[2] - terrain.height(A[1], A[3])) / 9; } return h; }

// Points the camera for run time t. shot: { cam, spot, t0, t1, zoom, side, dutch, moment }. u: 0 to 1 through the shot by the film's own clock, for shots where the ride stands still. Returns the rider's snapshot.
// wide: the mountain alone. long: tripod across the valley. heli: circling above. follow: gimbal at the rider's shoulder. dive: a drone from behind and above, past the rider and down over the lip. dolly: level beside them. lead: in front, looking back up.
// fish: a wide lens by the board. tail: riding ahead of the board, looking back at the snow it throws. chase: what is coming. drone: from above. away: let them go. still: a stopped moment, walked round.
const MOVES = {
  heli: { side: [8.5, 6], back: [7.5, -6], up: [3.2, 1.9], fov: 32, smooth: 0.42, floor: 1.6, aim: 0.3, sweep: true },
  follow: { side: [1.5, 1.0], back: [4.6, 4.0], up: [0.9, 1.15], fov: 44, smooth: 0.30, floor: 0.75, aim: 0.25, hand: 1 },
  dive: { side: [2.6, 1.5], back: [8.5, -6.2], up: [4.6, 0.5], fov: 42, smooth: 0.40, floor: 1.0, aim: 0, sweep: true, hand: 0.4 },
  dolly: { side: [6.4, 5.6], back: [1.2, -1.4], up: [0.35, 0.65], fov: 34, smooth: 0.26, floor: 0.7, aim: 0.1, hand: 0.5 },
  lead: { side: [2.4, 1.5], back: [-7.4, -6.2], up: [0.2, 0.5], fov: 28, smooth: 0.30, floor: 0.7, aim: 0, hand: 0.6 },
  fish: { side: [1.9, 1.35], back: [-1.7, -0.6], up: [0.10, 0.35], fov: 74, smooth: 0.16, floor: 0.32, aim: 0.1, hand: 1.2, close: true },
  tail: { side: [0.9, 1.3], back: [-3.4, -2.9], up: [-0.1, 0.25], fov: 50, smooth: 0.20, floor: 0.4, aim: -0.5, hand: 1, close: true },
  chase: { side: [1.6, -0.8], back: [-9.5, -7.6], up: [-0.2, 0.4], fov: 52, smooth: 0.34, floor: 0.7, aim: -7, lift: 3, hand: 0.8 }, // in front, looking back up at what is coming
  drone: { side: [0.5, -0.5], back: [6, 3], up: [11, 8.5], fov: 30, smooth: 0.4, floor: 7, aim: 1.8 },
  still: { side: [2.6, 1.7], back: [-4.6, -4.2], up: [-0.35, 0.15], fov: 36, smooth: 0.05, floor: 0.6, aim: 0, clock: true, pan: 0.85 },
};
const mix = (p, k) => p[0] + (p[1] - p[0]) * k, ease = (k) => k * k * (3 - 2 * k), V = [0, 0, 0, 0, 0, 0], PI = Math.PI;
function steady(rec, t, w) { V.fill(0); const n = 9; for (let i = 0; i < n; i++) { rec.sample(t + (i / (n - 1) * 2 - 1) * w, A); for (let k = 0; k < 3; k++) { V[k] += A[1 + k] / n; V[3 + k] += A[8 + k] / n; } } return V; }
const E = { X: 0, Y: 0, Z: 0, ux: 0, uz: 1, px: 0, py: 0, pz: 0, lift: 0 };
function stand(terrain, rec, m, t, k, side, turn) { // where a moving camera is: turn swings it about the rider, the same all through the shot
  const [px, py, pz, vx, vy, vz] = steady(rec, t, m.smooth), h = Math.hypot(vx, vz) || 1, ux = vx / h, uz = vz / h, s0 = side * mix(m.side, k), b0 = mix(m.back, m.sweep ? ease(k) : k), c = Math.cos(turn), s = Math.sin(turn), sd = s0 * c + b0 * s, back = b0 * c - s0 * s, fall = Math.min(1, back / 6) * vy / h; // side + is the rider's left
  const X = px - ux * back + uz * sd, Z = pz - uz * back - ux * sd; let Y = py + mix(m.up, k) - (Math.abs(back) < 9 ? fall * Math.min(9, Math.abs(back)) * 0.8 : -Math.abs(back) * 0.12), g = -1e9; const w = m.close ? 0.7 : 1.5; for (const [a, b] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) g = Math.max(g, terrain.height(X + a, Z + b)); g += m.floor;
  E.lift = Math.max(0, g - Y); if (Y < g + 1) { const e = Math.max(0, 1 - Math.abs(Y - g)); Y = Math.max(Y, g) + e * e * (m.close ? 0.1 : 0.25); } // eases over the ground instead of bumping into it
  Object.assign(E, { X, Y, Z, ux, uz, px, py, pz }); return E;
}
function nearThing(terrain, x, y, z, r) { // a tree, a rail or something built within r metres of the lens
  if (terrain.hitTree(x, y - 0.5, z, r)) return true; for (const q of terrain.rails || []) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], dx = b[0] - a[0], dz = b[2] - a[2], k = c01(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(x - a[0] - dx * k, z - a[2] - dz * k) < (q.wide || 0.3) / 2 + 0.6 && y < a[1] + (b[1] - a[1]) * k + 0.7) return true; }
  for (const q of terrain.props || []) if (q.type !== 'heli' && Math.hypot(x - q.x, z - q.z) < r + (/cabin|snowcat/.test(q.type) ? 5 : /fence|flag|banner|crowd/.test(q.type) ? 3 : 1)) return true;
  for (const q of terrain.lift?.towers || []) if (Math.hypot(x - q.x, z - q.z) < r + 1) return true; return false;
}
// Before a shot is used its camera is walked through it from a few angles, and the one with a clear view, a level hill, light on the rider and something other than rock behind wins.
const PLANS = new WeakMap(), TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4];
function plan(terrain, rec, shot, m) {
  const had = PLANS.get(shot); if (had && had.rec === rec && had.terrain === terrain) return had; let best = { side: shot.side || 1, turn: 0 }, top = -1e9; const n = 6, inTo = shot.moment?.type === 'breath' ? -0.7 : 0.45;
  if (shot.moment) for (const side of [1, -1]) for (const turn of TURNS) { let v = side === (shot.side || 1) ? 0.12 : 0; v -= Math.abs(turn) * (shot.cam === 'dive' || shot.cam === 'chase' ? 0.9 : 0.28); let most = 0;
    for (let i = 0; i < n; i++) { const k = i / (n - 1), t = shot.t0 + (shot.t1 - shot.t0) * k; stand(terrain, rec, m, t, k, side, turn); const { X, Y, Z, lift } = E; rec.sample(t, B); const dx = B[1] - X, dy = B[2] + 0.9 - Y, dz = B[3] - Z, L = Math.hypot(dx, dy, dz), H = Math.hypot(dx, dz) || 1;
      if (nearThing(terrain, X, Y, Z, m.close ? 0.9 : 1.6)) v -= 2.2; for (let q = 1; q < 8; q++) { const a = q / 8; if (terrain.height(X + dx * a, Z + dz * a) > Y + (dy - 0.75) * a + 0.05) { v -= 1; break; } if (a < 0.9 && terrain.hitTree(X + dx * a, Y + dy * a, Z + dz * a, 0.9)) { v -= 1; break; } }
      const lean = tilt(terrain, B[1], B[3], dx, dz) * (m.clock ? 0.7 : 1); most = Math.max(most, lean); v -= Math.max(0, lean - (shot.dutch ? 0.5 : 0.27)) * 7 / n; if (shot.moment.trick && B[11] === 1) { const fx = 2 * (B[4] * B[6] + B[7] * B[5]), fy = 2 * (B[5] * B[6] - B[7] * B[4]), fz = 1 - 2 * (B[4] * B[4] + B[5] * B[5]); v -= Math.max(0, Math.abs(fx * dx + fy * dy + fz * dz) / (L || 1) - 0.3) * (m.clock ? 3 : 0.6) / n; } // the board broadside, so the grab can be read
      if (shot.moment.trick && k > 0.7) v -= Math.max(0, -(E.ux * (X - B[1]) + E.uz * (Z - B[3])) / H - 0.55) * 3 / n; // the snow of the landing would hide them
      v -= Math.min(1.5, Math.max(0, lift - 1)) * 0.5 / n; v += -(dx * SX + dz * SZ) / H * inTo / n;
      if (!(i % 2)) { let rock = 0, sky = 0; for (const [a, b] of [[0, 0.05], [-0.5, 0.15], [0.5, 0.15], [0, 0.35]]) { const rx = dz / H * a * L * 0.6, rz = -dx / H * a * L * 0.6, ex = dx + rx, ey = dy + b * L * 0.6, ez = dz + rz; let hit = 0; for (let q = 1.05; q < 14 && !hit; q *= 1.16) { const x = X + ex * q, z = Z + ez * q; if (terrain.height(x, z) > Y + ey * q) { hit = 1; if (terrain.normal && terrain.normal(x, z, N3)[1] < 0.64) rock++; } } sky += !hit; } v += sky * 0.10 / (n / 2) - rock * 0.16 / (n / 2); } }
    v -= Math.max(0, most - (shot.dutch ? 0.7 : 0.42)) * 3; if (v > top) { top = v; best = { side, turn }; } }
  best = { ...best, rec, terrain }; PLANS.set(shot, best); return best;
}
const N3 = [0, 1, 0];
// The opening: the mountain with nobody on it. The helicopter or the lift is in it when there is one.
function wide(terrain, rec, shot) {
  const had = PLANS.get(shot); if (had && had.terrain === terrain) return had; const h = (x, z) => terrain.height(x, z), all = [], heli = (terrain.props || []).find((q) => q.type === 'heli'), lift = terrain.lift, B0 = terrain.bounds, shut = !!shot.end, LX = (z) => (terrain.lineX ? terrain.lineX(z) : 0); // shut: the closing look at an empty hill, from the valley
  if (heli && !shut) { const y = Math.max(heli.y, h(heli.x, heli.z) + 5.2) + 2; for (const r of [30, 42, 56]) for (let a = 0; a < 12; a++) for (const up of [-7, 0, 6]) all.push({ x: heli.x + Math.sin(a * PI / 6) * r, z: heli.z + Math.cos(a * PI / 6) * r, y: y + up, at: [heli.x, y + 3, heli.z], fov: 32, w: 0.5 }); }
  else if (lift && !shut) for (const i of [1, 2, 4, 6, 8]) { const q = lift.towers[Math.min(i, lift.towers.length - 1)]; if (q) for (const s of [-1, 1]) for (const [dx, dz] of [[34, 60], [50, 95], [22, 110], [60, 40], [14, -34], [20, -55], [38, -60], [30, -25]]) for (const up of [4, 9]) all.push({ x: q.x + s * dx, z: q.z + dz, y: 0, up, at: [q.x, h(q.x, q.z) + (dz > 0 ? 24 : 9), q.z], fov: 38, w: 0.3 }); }
  for (const z of [240, 330, 430, 560]) for (const x of [-190, -120, -50, 50, 120, 190]) for (const up of [14, 40]) for (const lift of [6, 6 + z * 0.14, 6 + z * 0.24]) { const m = LX(z) * 0.6, a = LX(40); all.push({ x: x + m, z, y: 0, up, at: [a + x * 0.25, h(a, 40) + lift, 40], fov: shut ? 40 : 36, w: 0 }); } // from the valley, back up at the face
  let best = null, top = -1e9; for (const q of all) { if (q.z < 2 || q.x < B0.x0 + 6 || q.x > B0.x1 - 6) continue; const g = h(q.x, q.z), y = Math.max(q.y || g + q.up, g + 5); let v = q.w; const dx = q.at[0] - q.x, dy = q.at[1] - y, dz = q.at[2] - q.z, L = Math.hypot(dx, dz) || 1; if (nearThing(terrain, q.x, y, q.z, 7)) v -= 2;
    for (let i = 1; i < 24; i++) if (h(q.x + dx * i / 24, q.z + dz * i / 24) > y + dy * i / 24) { v -= 1.5; break; } let sky = 0; for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) { let hit = false; const ex = dx + dz * a, ez = dz - dx * a, ey = dy + L * 0.16; for (let k = 0.1; k < 20 && !hit; k *= 1.12) hit = h(q.x + ex * k, q.z + ez * k) > y + ey * k; if (!hit) sky++; } v += sky * 0.2; v -= Math.max(0, tilt(terrain, q.at[0], q.at[2], dx, dz) - 0.25) * 1.2; v -= Math.max(0, Math.abs(dy) / L - 0.35) * 2; v -= (dx * SX + dz * SZ) / L * 0.3;
    rec.sample(shot.t0, B); { const rx = B[1] - q.x, rz = B[3] - q.z, r = Math.hypot(rx, rz) || 1; if ((rx * dx + rz * dz) / r / L > 0.82 && r < 160) v -= 0.8 * (1 - r / 200); } if (v > top) { top = v; best = { ...q, y, L }; } }
  best = { ...best, terrain }; PLANS.set(shot, best); return best;
}
const fit = (d, tall) => 2 * Math.atan(tall / 2 / Math.max(0.5, d)) * 180 / PI;
export function filmCam(camera, terrain, rec, shot, t, u = -1) {
  rec.sample(t, S); camera.up.set(0, 1, 0); camera.far = 34000; const k0 = c01((t - shot.t0) / Math.max(0.1, shot.t1 - shot.t0));
  if (shot.cam === 'wide') {
    const q = wide(terrain, rec, shot), k = (u < 0 ? k0 : u) - 0.5, dx = q.at[0] - q.x, dz = q.at[2] - q.z, s = q.L * 0.07 * k; camera.position.set(q.x + dz / q.L * s + dx * 0.05 * k, q.y + q.L * 0.02 * k, q.z - dx / q.L * s + dz * 0.05 * k); camera.near = 1; camera.fov = q.fov; camera.lookAt(q.at[0], q.at[1], q.at[2]); // drifts, slowly
  } else if (shot.cam === 'long' && shot.spot) {
    const [x, y, z] = shot.spot, off = above(terrain, rec, t); rec.sample(t - 0.12, A); rec.sample(t + 0.05, B); // the operator is always a touch late
    const k = k0, w = shot.zoom || (shot.freezeAt ? 1 - 0.30 * k : 1), d = Math.hypot(S[1] - x, S[2] - y, S[3] - z), tall = (shot.freezeAt ? 4.6 : 4.6 - 0.8 * k) * w + off * 0.17; // metres of mountain in frame
    rec.sample((shot.t0 + shot.t1) / 2, M); const lx = M[1] - S[1], ly = M[2] - S[2], lz = M[3] - S[3], ll = Math.hypot(lx, ly, lz) || 1, lag = (shot.freezeAt ? 0.20 : 0.8) * tall * 0.26 * Math.tanh(ll * 0.3 / (tall * 0.24)) / ll; // pans slower than the rider moves
    camera.position.set(x, y, z); camera.near = Math.max(0.5, Math.min(20, d * 0.12)); camera.fov = Math.min(52, fit(d, tall));
    const j = tall * 0.008; camera.lookAt((A[1] + B[1]) / 2 + lx * lag + wob(t, 1) * j, (A[2] + B[2]) / 2 + (shot.freezeAt ? 0.62 : 0.8) - off * 0.08 + ly * lag * 0.4 + wob(t, 2) * j, (A[3] + B[3]) / 2 + lz * lag); if (shot.dutch) camera.rotateZ(0.14);
  } else if (shot.cam === 'away') { // stands beside the track a little way down; they come by, and go
    let P = PLANS.get(shot); if (!P || P.terrain !== terrain) { const [px, py, pz, vx, , vz] = steady(rec, shot.t0 + (shot.t1 - shot.t0) * 0.42, 0.3), h = Math.hypot(vx, vz) || 1; let top = -1e9; for (const s of [1, -1]) for (const r of [2.6, 4.2, 6, 8]) for (const up of [1.2, 2.6]) { const X = px + vz / h * r * s, Z = pz - vx / h * r * s, g = terrain.height(X, Z), Y = Math.max(py + up, g + 1); let v = (s > 0 ? 0.3 : 0) - Math.abs(r - 6) * 0.05 - (nearThing(terrain, X, Y, Z, 1.8) ? 3 : 0) - Math.max(0, Y - py - 3) * 0.4; for (const k of [0, 0.2, 0.5, 0.8, 1]) { rec.sample(shot.t0 + (shot.t1 - shot.t0) * k, B); if (!clear(terrain, X, Y, Z, B[1], B[2] + 0.8, B[3])) v -= 0.7; v -= Math.max(0, tilt(terrain, B[1], B[3], B[1] - X, B[3] - Z) - 0.35) * 0.5; } if (v > top) { top = v; P = { X, Y, Z, terrain }; } } PLANS.set(shot, P); }
    const q = steady(rec, t, 0.10), d = Math.hypot(q[0] - P.X, q[1] - P.Y, q[2] - P.Z); camera.position.set(P.X, P.Y + k0 * 0.5, P.Z); camera.near = 0.4; camera.fov = Math.min(58, fit(d, 4.0 + 3.6 * k0)); camera.lookAt(q[0] + wob(t, 1) * 0.04, q[1] + 0.9 + k0 * 0.7, q[2] + wob(t, 2) * 0.04);
  } else {
    const m = MOVES[shot.cam] || MOVES.follow, k = m.clock && u >= 0 ? u : k0, P = plan(terrain, rec, shot, m), e = stand(terrain, rec, m, t, k, P.side, P.turn + (m.clock ? (k - 0.5) * 0.34 : 0)), hand = m.hand || 0.2, j = Math.min(0.05, 0.012 + 0.018 * hand); // still: walks round the stopped rider
    camera.position.set(e.X + wob(t, 3) * j, e.Y + wob(t * 1.3, 4) * j, e.Z); camera.near = m.up[0] > 5 ? 2 : 0.2; const w = m.close ? 0.9 : m.hand ? 0.75 : 0.5, tx = e.px + (S[1] - e.px) * w + e.ux * (shot.end ? 0 : m.aim), ty = e.py + (S[2] - e.py) * w + 0.8 + (m.lift || 0), tz = e.pz + (S[3] - e.pz) * w + e.uz * (shot.end ? 0 : m.aim), dx = tx - e.X, dy = ty - e.Y, dz = tz - e.Z, L = Math.hypot(dx, dz) || 1, d = Math.hypot(L, dy), pan = m.pan || 0;
    camera.fov = Math.max(m.fov, Math.min(92, fit(Math.hypot(S[1] - e.X, S[2] + 0.8 - e.Y, S[3] - e.Z), shot.cam === 'fish' ? 5.3 : 3.1))); // never so tight that a head or a board is cut off
    camera.lookAt(tx + dz / L * pan, ty, tz - dx / L * pan); const n = hand * 0.0028, roll = Math.max(-0.11, Math.min(0.11, wob(t * 0.8, 5) * 0.012 - S[12] * (shot.cam === 'follow' ? 0.08 : 0.02))) + (shot.dutch ? 0.16 : 0); camera.rotateX((wob(t * 2.1, 6) + Math.sin(t * 27) * 0.18) * n); camera.rotateY((wob(t * 1.8, 7) + Math.sin(t * 31 + 1) * 0.18) * n); camera.rotateZ(roll);
  }
  camera.updateProjectionMatrix(); return S;
}
