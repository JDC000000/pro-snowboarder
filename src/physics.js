// The rider: a point on the snow with a board heading and an edge. Fixed step, plain numbers,
// no three.js, no clock, no Math.random: Node and Chrome give the same ride.
// yaw is where the nose points (0 = down the face, + = to the rider's left). steer + = right.
import { EXACT as Math } from './exact.js';
import { CFG, snowAt, COUSIN, SHIFTY } from './config.js';
import { shape, segAt, pointAt, beside, railById } from './rails.js';

const DEG = Math.PI / 180, PI = Math.PI, TAU = PI * 2;
export const wrap = (a) => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const n = [0, 1, 0], n2 = [0, 1, 0]; // scratch

export const EV = { NONE: 0, TAKEOFF: 1, LAND: 2, BAIL: 3, SLASH: 4, FINISH: 5, RAIL: 6, RAILOFF: 7, RESET: 8, BRUSH: 9 };

export function newRider(terrain, snow) {
  const { x, z } = terrain.start, go = terrain.mountain?.gate || 2.5; // gate: how fast the start ramp lets go of him
  return {
    t: 0, mode: 'ground', p: [x, terrain.height(x, z), z], v: [0, 0, go], q: [0, 0, 0, 1], up: [0, 1, 0],
    yaw: 0, edge: 0, crouch: 0, switch: false, slide: 0, slideSide: 1,
    hold: 0, wind: 0, windDir: 0, popLate: 0, stun: 0, align: 0, bailT: 0,
    spinRate: 0, spunTotal: 0, cork: 0, corkT: 0, flip: 0, flipRate: 0, flipLock: 0, sig: null, keyed: 0, goal: null, grab: 0, grabKey: 0, reach: 0, tweak: 0, grabT: 0, airT: 0, ttl: 9, lastSteer: 0, far: 9, late: 0, held: 0, lipY: terrain.height(x, z), bite: 0, biteDir: 0, flipDir: 0, flipEnd: 0,
    popped: false, overdue: 0, lip: [0, 1, 0], windT: 0, spinLock: 0, keep: 0, skid: 0, speed: go, slashT: 0, slashPeak: 0, slashAt: 0, brakeAgo: 99, rest: 0,
    snow: snowAt(terrain, snow),
    // on a rail: which one, metres along, speed along it, board angle to it, how that angle is changing, where it rests with no key held (in quarter turns)
    railId: null, railType: '', railU: 0, railV: 0, railT: 0, turn: 0, turnV: 0, stay: 0, press: 0, pressOk: 0, keyWas: 0, mute: 0, offLat: 0, offLatV: 0, offY: 0, offYV: 0, wall: 0, wallV: 0, kink: 0, railOn: 0, railFlips: 0, railFlipDir: 0, railSide: 0, railHit: 0, railOffT: -9, onDir: 0, offT: 0, fromRail: null, fromLat: 0, out: 0, outGoal: 0,
    // pump button: how deep in the stroke, seconds into it, speed still to come from it, how long since the last one, its rhythm, its quality for the tape
    pump: 0, pumpT: 9, pumpLeft: 0, pumpGap: 9, pumpBeat: 0, pumpWas: 9, pumpDid: 0, pumpKey: 0, pumpHeld: 0, pumpBuf: 0,
    // butter: on or not, board angle off the way of travel, its speed, which end, seconds in it, is it a revert. did: a trick on the snow just finished, for the run to pay
    butter: 0, but: 0, butV: 0, butDir: 1, butT: 0, butRev: 0, butTap: 0, spinWas: 0, revBuf: 0, landAgo: 9, landAir: 0, drag: 0, did: null, outOf: null, own: 0,
    load: 0, loadDir: 0, pumped: 0, grabWas: 0, grabWasT: -9, handWas: 0, tapKey: 0, tapT: -9, twin: 0, tweakWas: 0, shift: 0, spinHeld: 0, buf: 0, bufHold: 0, airHold: 0, magnet: false,
    safe: 0, resetWhy: '', // safe: seconds left in which no tree can take the rider down
    land: { flips: 0, flipDir: 0, sig: false, late: false, held: false, drop: 0, result: 'clean', headErr: 0, impact: 0, air: 0, spin: 0 }, bailWhy: '', slash: { t: 0, speed: 0 },
  };
}

function orient(s, dt, rate) { // ease the board's up vector toward n2, then rebuild the rotation
  const u = s.up, k = 1 - Math.exp(-rate * dt);
  u[0] += (n2[0] - u[0]) * k; u[1] += (n2[1] - u[1]) * k; u[2] += (n2[2] - u[2]) * k;
  let m = 1 / Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]); u[0] *= m; u[1] *= m; u[2] *= m;
  const y = s.yaw + s.slide * s.slideSide + s.but, sx = Math.sin(y), sz = Math.cos(y);
  let fx = sx, fy = -(sx * u[0] + sz * u[2]) / Math.max(0.2, u[1]), fz = sz; m = 1 / Math.sqrt(fx * fx + fy * fy + fz * fz); fx *= m; fy *= m; fz *= m;
  const lx = u[1] * fz - u[2] * fy, ly = u[2] * fx - u[0] * fz, lz = u[0] * fy - u[1] * fx; // left = up x forward
  // matrix columns (left, up, forward) to quaternion
  const q = s.q, tr = lx + u[1] + fz;
  let a, b, c, w;
  if (tr > 0) { const S = Math.sqrt(tr + 1) * 2; w = S / 4; a = (u[2] - fy) / S; b = (fx - lz) / S; c = (ly - u[0]) / S; }
  else if (lx > u[1] && lx > fz) { const S = Math.sqrt(1 + lx - u[1] - fz) * 2; w = (u[2] - fy) / S; a = S / 4; b = (u[0] + ly) / S; c = (fx + lz) / S; }
  else if (u[1] > fz) { const S = Math.sqrt(1 + u[1] - lx - fz) * 2; w = (fx - lz) / S; a = (u[0] + ly) / S; b = S / 4; c = (fy + u[2]) / S; }
  else { const S = Math.sqrt(1 + fz - lx - u[1]) * 2; w = (ly - u[0]) / S; a = (fx + lz) / S; b = (fy + u[2]) / S; c = S / 4; }
  if (a * q[0] + b * q[1] + c * q[2] + w * q[3] < 0) { a = -a; b = -b; c = -c; w = -w; }
  q[0] = a; q[1] = b; q[2] = c; q[3] = w;
}

function onto(v, nx, ny, nz) { // turn v onto the plane, keep its length; returns speed pushed into the snow
  const into = v[0] * nx + v[1] * ny + v[2] * nz, m0 = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  v[0] -= nx * into; v[1] -= ny * into; v[2] -= nz * into;
  const m1 = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  if (m1 > 1e-6) { const k = m0 / m1; v[0] *= k; v[1] *= k; v[2] *= k; }
  return into < 0 ? -into : 0;
}

// Out of a butter, wherever the board points: the angle becomes the rider's own heading.
function unbutter(s) {
  const a = s.but; s.but = 0; s.butter = 0; s.butV = 0; s.butRev = 0; if (!a) return 0; s.yaw = wrap(s.yaw + a); if (Math.cos(a) < 0) s.switch = !s.switch; return a;
}

function takeoff(s) {
  const on = s.butter && s.butT > 0.12 && !s.butRev, v = s.butV, nose = s.press >= 0 ? 1 : -1, turned = s.but, rest = unbutter(s); s.outOf = on ? { nose, spin: Math.round(Math.abs(turned) / PI) * 180 } : null; s.press = 0; s.revBuf = 0; s.drag = 0; if (s.pumpT < 0.4) s.pumpT = 0.4;
  s.mode = 'air'; s.airT = 0; s.spunTotal = 0; s.spinRate = -s.windDir * CFG.spinMax * s.wind;
  s.grab = 0; s.grabKey = 0; s.reach = 0; s.tweak = 0; s.grabT = 0; s.ttl = 9; s.slide = 0; s.skid = 0; s.wind = 0; s.windT = 0; s.spinLock = 0; s.corkT = 0; s.keyed = 0; s.goal = null;
  s.tapKey = 0; s.twin = 0; s.shift = 0; s.spinHeld = 0; s.flip = 0; s.flipRate = 0; s.flipDir = 0; s.flipLock = 1; s.sig = null; s.far = 9; s.late = 0; s.held = 0; s.lipY = s.p[1]; s.bite = 0; s.biteDir = 0; s.out = 0; s.fromRail = null; s.fromLat = 0; s.airHold = 0; s.buf = 0; s.magnet = false; s.load = 0; s.overdue = 0;
  if (on && Math.abs(v) > 1) { if (Math.abs(v) > Math.abs(s.spinRate)) s.spinRate = v; s.keyed = Math.sign(v); s.spunTotal = rest - Math.round(rest / PI) * PI; } // the turn goes on in the air
}

function bail(s, why) {
  unbutter(s); s.press = 0; s.pump = 0; s.pumpLeft = 0;
  s.mode = 'bail'; s.bailT = 0; s.cork = 0; s.flip = 0; s.sig = null; s.bailWhy = why; s.grab = 0; s.tweak = 0; s.slide = 0; s.wind = 0; s.hold = 0; s.crouch = 0;
  return EV.BAIL;
}

// Square into a trunk is a fall. A graze, or bumping one at walking pace, knocks the rider past it.
function treed(s, terrain) {
  if (s.safe > 0) return 0; const { p, v } = s, q = terrain.hitTree(p[0], p[1], p[2], 0.25); if (!q) return 0;
  const h = Math.sqrt(v[0] * v[0] + v[2] * v[2]) || 1e-6, ux = v[0] / h, uz = v[2] / h, off = (p[0] - q.x) * uz - (p[2] - q.z) * ux, side = off < 0 ? -1 : 1; // off: how far to the left of the trunk the rider passes
  if (Math.abs(off) < 0.3 && h > 5) return bail(s, 'tree');
  const push = Math.max(0, 0.72 - Math.abs(off)) * side; p[0] += uz * push; p[2] -= ux * push; v[0] = v[0] * 0.78 + uz * side * 1.2; v[1] *= 0.78; v[2] = v[2] * 0.78 - ux * side * 1.2; s.safe = 0.35; return EV.BRUSH;
}

function timeToLand(s, terrain, steps = 20) {
  const { p, v } = s; let y = p[1], vy = v[1];
  for (let i = 1; i <= steps; i++) {
    const T = i * 0.05; vy -= CFG.g * 0.05; y += vy * 0.05;
    if (y <= terrain.height(p[0] + v[0] * T, p[2] + v[2] * T)) return T;
  }
  return 9;
}

// Flips and the signature trick. A flip turns at its own pace, so it needs about 1.3 s of air; only the last fifth of it can be hurried to meet the snow.
const FLIP = 5.7, ROLL = 24, CARRY = 4.5;
function flips(s, inp, terrain, dt, velYaw) {
  const tick = ((s.t * 120 + 0.5) | 0) % 4 === 0; if (tick) s.far = timeToLand(s, terrain, 80);
  if (!inp.flip) s.flipLock = 0;
  if (inp.special && !s.sig && s.far < 9 && s.far > 1.05 && !s.flipDir) {
    const T = s.far - 0.25, dir = inp.spin < 0 ? -1 : 1, n = T > 1.9 ? 3 : T > 1.15 ? 2 : 1, back = wrap(velYaw - s.yaw);
    s.sig = { flip: -(T > 1.75 ? 2 : 1) * TAU, spin: s.spunTotal + back + dir * TAU * n }; if (Math.abs(back) > 2.6 && back * dir > 0) s.sig.spin -= dir * TAU;
  }
  if (s.sig) {
    const left = Math.max(0.1, s.far - 0.22), k = 1 - Math.exp(-12 * dt), ease = (e, top) => Math.sign(e) * Math.min(top, Math.abs(e) / left * (s.far > 0.6 ? 1.06 : 1), Math.abs(e) * 12 + 0.05);
    s.flipRate += (ease(s.sig.flip - s.flip, 11) - s.flipRate) * k; s.spinRate += (ease(s.sig.spin - s.spunTotal, 13) - s.spinRate) * k; s.flip += s.flipRate * dt; return true;
  }
  const level = s.flipDir && s.far < 0.55, want = level || s.flipLock || (inp.flip > 0 && Math.abs(s.spinRate) > 2.5) ? 0 : inp.flip || 0; // level: the snow is close, so the turn is brought home, key or no key
  if (want && !s.flipDir && s.far < 9 && s.far > 1) { s.flipDir = want; s.flipEnd = TAU; }
  if (s.flipDir) {
    const turned = s.flip * s.flipDir, left = Math.max(0.1, s.far - 0.2);
    if (want === s.flipDir) { if (s.flipEnd === 0) s.flipEnd = TAU; if (s.flipEnd - turned < 1.4 && s.far > (s.flipEnd - turned + TAU) / FLIP * 0.62) s.flipEnd += TAU; } else if (level) s.flipEnd = TAU * Math.max(0, Math.round((turned + 0.5) / TAU)); else if (turned < 0.7) s.flipEnd = 0; // still holding when it is round goes for another, wise or not. Changed your mind early: lean back up
    const e = s.flipEnd - turned, v = Math.sign(e) * Math.min(Math.abs(e) < 1.3 || s.far < 1.1 ? Math.min(level ? 11 : 8.4, Math.max(FLIP, Math.abs(e) / left)) : FLIP, Math.abs(e) * (level ? 14 : 10) + 0.1);
    s.flipRate += (v * s.flipDir - s.flipRate) * (1 - Math.exp(-(level ? 20 : 11) * dt)); s.flip += s.flipRate * dt;
    if (Math.abs(e) < 0.03 && want !== s.flipDir) { s.flip = s.flipEnd * s.flipDir; s.flipRate = 0; if (s.flipEnd === 0) s.flipDir = 0; }
  }
  return false;
}

// Would the hill throw the rider here without any jump? Half a second of air on its own counts as a full lip.
const lift = (s, terrain) => { if (s.speed < 3) return 0; const { p, v } = s, y = (T) => p[1] + v[1] * T - 0.5 * CFG.g * T * T - terrain.height(p[0] + v[0] * T, p[2] + v[2] * T); return clamp((Math.max(y(0.3), y(0.45)) - 0.12) / 0.7, 0, 1); };

function windUp(s, steer, dt, key) {
  if (key) { s.windDir = -key; s.wind = Math.min(1, s.wind + dt / 0.2); s.windT = 0; return; } // Q and E need no timing // shoulders wind while a turn is held; let go of it and they come back
  if (Math.abs(steer) > 0.5) {
    const d = steer > 0 ? 1 : -1; if (d !== s.windDir) { s.windDir = d; s.wind = 0; s.windT = 0; }
    s.windT += dt; if (s.windT > CFG.windWait) s.wind = Math.min(1, s.wind + Math.abs(steer) * dt / CFG.windTime);
  } else { s.windT = 0; s.wind = Math.max(0, s.wind - dt / 0.3); }
}

// lift: how much of a take-off this is, 0 on flat snow to 1 off a real lip. The hill does part of the work there, so the legs give a little less and the landing stays where it was built.
function pop(s, charge, lift = 0, rail = false) {
  const top = rail ? CFG.popRail : CFG.popMax + (CFG.popLip - CFG.popMax) * lift, k = (CFG.popMin + (top - CFG.popMin) * charge) * s.snow.pop, v = s.v; s.own = k;
  v[0] += n[0] * k; v[1] += n[1] * k; v[2] += n[2] * k; s.popped = true;
}

export function step(s, inp, terrain, dt) {
  const { p, v } = s;
  let ev = EV.NONE;
  s.t += dt; s.brakeAgo += dt; s.landAgo += dt; s.pumpGap += dt;
  if (s.mode === 'ground' || s.mode === 'done') ev = ground(s, inp, terrain, dt);
  else if (s.mode === 'air') ev = air(s, inp, terrain, dt);
  else if (s.mode === 'rail') ev = rail(s, inp, terrain, dt);
  else if (s.bailWhy === 'crevasse') ev = swallowed(s, terrain, dt);
  else ev = tumble(s, terrain, dt);
  // stay on the mountain
  const b = terrain.bounds;
  if (p[0] < b.x0 + 4 || p[0] > b.x1 - 4) { v[0] *= 0.99; v[1] *= 0.99; v[2] *= 0.99; } // the edge of the map is deep: no racing along it
  if (p[0] < b.x0 + 4) { p[0] = b.x0 + 4; if (v[0] < 0) v[0] *= -0.2; }
  if (p[0] > b.x1 - 4) { p[0] = b.x1 - 4; if (v[0] > 0) v[0] *= -0.2; }
  if (p[2] < 1) { p[2] = 1; if (v[2] < 0) v[2] = 0; }
  if (p[2] > b.z1 - 4) { p[2] = b.z1 - 4; if (v[2] > 0) v[2] = 0; }
  if (s.mode !== 'air') { const y = terrain.height(p[0], p[2]); if (p[1] < y || s.mode === 'ground' || s.mode === 'done') p[1] = y; }
  s.speed = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  if (terrain.hole && s.mode !== 'rail' && s.mode !== 'done' && !(s.mode === 'bail' && s.bailWhy === 'crevasse') && belowRim(terrain, p)) {
    const was = s.mode; bail(s, 'crevasse'); if (was !== 'bail') return EV.BAIL; } // sliding in after a fall is still the same fall
  s.handWas = inp.grab || 0; s.tweakWas = inp.tweak ? 1 : 0; s.spinWas = Math.sign(inp.spin || 0); s.pumpHeld = inp.pump ? s.pumpHeld + dt : 0; s.pumpKey = inp.pump ? 1 : 0;
  if (s.mode === 'ground' && p[2] >= terrain.finishZ) { s.mode = 'done'; return EV.FINISH; }
  if (s.safe > 0) s.safe -= dt;
  if (s.mode === 'ground' && s.speed > 3) { const q = treed(s, terrain); if (q) return q; }
  return ev;
}

// How much the ground under the way ahead bends up: the bottom of a dip, a roller, the foot of a wall. 0 flat, 1 a real one.
function dip(s, terrain) {
  const { p, v } = s, h = Math.sqrt(v[0] * v[0] + v[2] * v[2]); if (h < 2) return 0; const y = (T) => terrain.height(p[0] + v[0] * T, p[2] + v[2] * T);
  const past = (y(-0.08) - y(-0.26)) / (0.18 * h), now = (y(0.06) - y(-0.06)) / (0.12 * h), next = (y(0.40) - y(0.20)) / (0.20 * h); return clamp((Math.max(next - now, 0.9 * (now - past)) - 0.025) / 0.17, 0, 1);
}

// The pump button: legs in, legs out. Best in a dip, on the way up a wall or right after a landing, and at a steady beat; on plain snow it is a push. Hammering it gives next to nothing.
function pumping(s, inp, terrain, dt, sp, free) {
  const C = CFG, landed = s.landAgo < 0.45 && s.landAir > 0.45;
  if (free && (inp.pump && !s.pumpKey || s.pumpBuf > 0 && s.landAgo < 0.05)) {
    const gap = s.pumpGap, fresh = clamp((gap - 0.25) / (C.pumpRest - 0.25), 0.04, 1), good = Math.max(dip(s, terrain), landed ? 1 : 0), steady = gap > 0.5 && gap < 1.9 && Math.abs(gap - s.pumpWas) < 0.25; s.pumpBeat = steady ? Math.min(3, s.pumpBeat + 1) : gap < 0.5 ? 0 : good > 0.6 ? s.pumpBeat : 0; s.pumpWas = gap;
    const k = Math.min(1, fresh * (C.pumpFlat + (1 - C.pumpFlat) * good) * (1 + 0.14 * s.pumpBeat)), room = clamp((C.pumpTop - sp) / 9, 0, 1);
    s.pumpLeft = sp < 5 ? Math.max(1.3 * fresh, C.pumpGive * k) : C.pumpGive * k * room; s.pumpT = 0; s.pumpGap = 0; s.pumpDid = Math.max(0.01, k);
  }
  if (s.pumpT < 1) s.pumpT += dt; const u = s.pumpT, want = free && u < 0.45 ? (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.33) : 0; s.pump += clamp(want - s.pump, -12 * dt, 12 * dt); s.pumpBuf = 0;
  if (s.pumpLeft > 0) { const { v } = s, take = Math.min(s.pumpLeft, C.pumpGive / 0.2 * dt); s.pumpLeft -= take; if (sp > 0.8) { const k = 1 + take / sp; v[0] *= k; v[1] *= k; v[2] *= k; } else { const y = s.yaw + (s.switch ? PI : 0); v[0] += Math.sin(y) * take; v[2] += Math.cos(y) * take; } }
}

// Butters: Q or E on the snow turns the board with the weight on one end; let go and it comes round to a half turn. S or W picks the end. Right after a landing it is a revert.
const TIRED = 3;
function buttering(s, inp, dt, sp, free) {
  const key = Math.sign(inp.spin || 0), fresh = key && key !== s.spinWas, lean = Math.sign(inp.flip || 0), press = inp.pump && s.pumpHeld > 0.32 && lean && !inp.crouch; if (s.revBuf && s.landAgo > 0.05) s.revBuf = 0;
  if (!s.butter) {
    if (!free || sp < 3 || inp.crouch || !(fresh || press || s.revBuf)) { if (s.press) s.press = Math.abs(s.press) < 0.02 ? 0 : s.press * Math.exp(-14 * dt); return; }
    s.butter = 1; s.butT = 0; s.but = 0; s.butV = 0; s.butDir = s.revBuf || key || 1; s.butTap = key || s.revBuf ? 1 : 0; s.butRev = (s.revBuf || fresh && s.landAgo < 0.35) && s.landAir > 0.5 ? 1 : 0; s.revBuf = 0;
  }
  s.butT += dt; const end = lean < 0 ? -1 : lean > 0 ? 1 : s.press < -0.2 ? -1 : 1; s.press += clamp((s.butRev ? 0.35 : end) - s.press, -9 * dt, 9 * dt);
  const hold = key && !s.butRev && s.butT < TIRED && free ? key : 0; if (hold) s.butDir = hold;
  const d = s.butDir, a = s.but * d, goal = s.butRev ? PI : PI * Math.ceil((a - 0.12) / PI), left = goal - a, want = hold ? CFG.butterSpin : Math.abs(a) < 0.12 && s.butTap && !s.butRev && s.butT < 0.12 ? CFG.butterSpin : clamp(left * 10, -8, s.butRev ? 8.5 : 6);
  s.butV += (want * d - s.butV) * (1 - Math.exp(-18 * dt)); s.but += s.butV * dt;
  if (hold || press && s.butT < TIRED && free || inp.crouch && free || Math.abs(left) > 0.05) return;
  const half = Math.round(goal / PI), nose = s.press >= 0 ? 1 : -1; s.but = goal * d; const rev = s.butRev, time = s.butT, dir = s.butDir, from = s.switch; unbutter(s); s.yaw = wrap(s.yaw);
  if (half || time > 0.45) s.did = { kind: rev ? 'revert' : 'butter', nose, spin: Math.abs(half) * 180, dir, time, from };
}

function ground(s, inp, terrain, dt) {
  const { p, v } = s, C = CFG, W = s.snow, done = s.mode === 'done';
  let ev = EV.NONE;
  const stun = s.stun > 0; if (stun) s.stun -= dt;
  const speed = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); buttering(s, inp, dt, speed, !done && !stun);
  const steer = done || stun ? 0 : clamp(inp.steer, -1, 1), braking = done || (inp.brake && !inp.crouch && !s.butter); pumping(s, inp, terrain, dt, speed, !done && !stun && !inp.crouch && !braking);
  terrain.face(p[0], p[2], n);
  if (terrain.rails?.length && !done && rollOn(s, inp, terrain, dt)) return EV.RAIL;

  // crouch, wind-up and pop
  if (s.rest > 0) s.rest -= dt; if (inp.grab) { s.grabWas = inp.grab; s.grabWasT = s.t; }
  if (inp.crouch && !done) {
    s.hold += dt;
    windUp(s, steer, dt, inp.spin);
  } else if (s.buf > 0 && s.rest <= 0 && !done) { // Space let go just before the snow: it counts now
    pop(s, Math.min(0.55, s.bufHold / C.popCharge), lift(s, terrain), railAhead(s, terrain)); s.buf = 0; s.hold = 0; s.crouch = 0; takeoff(s); for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; return EV.TAKEOFF;
  } else if (s.hold > 0 && s.rest > 0) { s.buf = 0.2; s.bufHold = s.hold; s.hold = 0; s.wind = 0; // knees are still soaking up the landing: the jump comes as soon as they can
  } else if (s.hold > 0) {
    pop(s, Math.min(1, s.hold / C.popCharge), lift(s, terrain), railAhead(s, terrain)); s.hold = 0; s.crouch = 0;
    takeoff(s); for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; return EV.TAKEOFF;
  } else { s.wind = 0; s.windT = 0; }
  s.crouch += ((inp.crouch ? Math.min(1, s.hold / C.popCharge) : Math.max(inp.tuck ? 0.6 : 0, s.pump * 0.75)) - s.crouch) * Math.min(1, 14 * dt);

  let sp = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  // edge
  const lean = steer * C.edgeMaxDeg * DEG * (inp.crouch ? 0.35 : 1) * (inp.tuck ? 0.7 : 1) * (s.butter ? 0.4 : 1);
  s.edge += (lean - s.edge) * Math.min(1, (sp > 20 ? C.edgeRateFast : C.edgeRate) * W.edge * dt);
  const e = clamp(Math.abs(s.edge) / (C.edgeMaxDeg * DEG), 0, 1), dir = s.edge > 0 ? -1 : 1;

  // forward along the slope, in the direction of travel
  let head = s.yaw + (s.switch ? PI : 0);
  const velYaw = Math.atan2(v[0], v[2]);
  if (s.align > 0) { s.align -= dt; head += wrap(velYaw - head) * Math.min(1, dt / 0.05); }
  let sx = Math.sin(head), sz = Math.cos(head);
  let fx = sx, fy = -(sx * n[0] + sz * n[2]) / n[1], fz = sz, m = 1 / Math.sqrt(fx * fx + fy * fy + fz * fz); fx *= m; fy *= m; fz *= m;
  let lx = n[1] * fz - n[2] * fy, ly = n[2] * fx - n[0] * fz, lz = n[0] * fy - n[1] * fx;
  let vf = v[0] * fx + v[1] * fy + v[2] * fz, vs = v[0] * lx + v[1] * ly + v[2] * lz;

  const slick = terrain.ice ? 1 - 0.5 * terrain.ice(p[0], p[2]) : 1, hold = C.gripMax * W.gripMax * slick; // blue ice holds half as well
  let turn = 0;
  if (braking) {
    if (s.slide < 0.1) s.slideSide = steer ? (steer > 0 ? -1 : 1) : (s.edge > 0 ? -1 : 1);
    s.slide += (70 * DEG - s.slide) * Math.min(1, 12 * dt);
    turn = -steer * C.brakeTurn; s.skid += (1 - s.skid) * Math.min(1, 14 * dt); s.brakeAgo = 0;
  } else {
    s.slide += (0 - s.slide) * Math.min(1, 12 * dt); if (s.slide < 0.01) s.slide = 0;
    const R = C.turnWide + (C.turnTight - C.turnWide) * Math.pow(e, 0.7), need = (vf * vf) / R, w = Math.max(Math.abs(vf), 0.1);
    turn = dir * Math.min(w / R, hold / w) * Math.min(1, e * 12);
    if (sp < 4) turn += -steer * 1.8 * (1 - sp / 4); // shuffle the board round when nearly stopped
    s.skid += (0.35 * clamp((need - hold) / (hold * 3), 0, 1) - s.skid) * Math.min(1, 12 * dt);
    // a new turn starts from the feet: the board swings in at once, while the edge is still going over. Gone after a quarter of a second, and less of it at speed
    const way = Math.abs(steer) > 0.3 ? Math.sign(steer) : 0; if (way !== s.biteDir) { s.biteDir = way; s.bite = way ? 1 : 0; }
    if (s.bite > 0) { turn -= steer * s.bite * C.turnIn * W.turnIn * clamp((34 - sp) / 18, 0.2, 1) * (inp.crouch ? 0.3 : 1); s.bite = Math.max(0, s.bite - dt / 0.26); }
  }
  // a flat board drifts round to the way it is sliding
  if (sp > 0.5) turn += clamp(wrap(velYaw - head), -1, 1) * C.fallSeek * (1 - e) * 2;
  head += turn * dt;
  // carving carries the velocity round with the board
  { sx = Math.sin(head); sz = Math.cos(head); 
    fx = sx; fy = -(sx * n[0] + sz * n[2]) / n[1]; fz = sz; m = 1 / Math.sqrt(fx * fx + fy * fy + fz * fz); fx *= m; fy *= m; fz *= m;
    lx = n[1] * fz - n[2] * fy; ly = n[2] * fx - n[0] * fz; lz = n[0] * fy - n[1] * fx; }

  // forces along the slope
  const gn = -C.g * n[1], gx = -gn * n[0], gy = -C.g - gn * n[1], gz = -gn * n[2]; // gravity minus its normal part
  vf += (gx * fx + gy * fy + gz * fz) * dt; vs += (gx * lx + gy * ly + gz * lz) * dt;
  const kept = Math.exp(-(C.gripFlat * W.gripFlat + C.gripEdge * W.gripEdge * e) * slick * dt), lost = Math.abs(vs) * (1 - kept); vs *= kept;
  vf += Math.sign(vf) * lost * C.carveKeep * e * (1 - s.skid);
  sp = Math.abs(vf);
  const mu = terrain.inTrees(p[0], p[2]) ? C.muTrees : C.mu;
  let slow = mu * W.mu * C.g * n[1] + (inp.tuck && !braking ? C.dragTuck : C.drag) * W.drag * sp * sp;
  if (braking) slow += C.brake * W.brake; else slow += C.skidLoss * W.skid * s.skid; if (s.butter) slow += C.butterDrag;
  vf = Math.sign(vf) * Math.max(0, sp - slow * dt);
  v[0] = fx * vf + lx * vs; v[1] = fy * vf + ly * vs; v[2] = fz * vf + lz * vs;

  // a clean carve loads the board; let it run out into the next turn and it gives the load back. Held under a third of a second it holds nothing
  if (!braking && !stun && e > 0.45 && s.skid < 0.2 && sp > 6) { if (s.loadDir !== dir) { s.loadDir = dir; s.load = 0; } s.load = Math.min(1, s.load + dt / 0.75); }
  else if (s.load > 0 && (e < 0.3 || braking)) { if (!braking && s.load > 0.4 && vf > 0) { const give = C.carveGive * s.load * clamp((27 - sp) / 8, 0, 1) * clamp(-v[1] / (sp || 1) / 0.25, 0, 1); s.pumped = give; const k = 1 + give / Math.max(4, sp); v[0] *= k; v[1] *= k; v[2] *= k; } s.load = 0; }
  if (s.pumped > 0) s.pumped = Math.max(0, s.pumped - 3 * dt);

  // a grab key held through a full carve puts a hand on the snow
  if (inp.grab && e > 0.8 && sp > 9 && !braking && !stun && !s.butter && !inp.crouch) s.drag += dt; else { if (s.drag > 0.6) s.did = { kind: 'drag', nose: 0, spin: 0, dir, time: s.drag, from: s.switch }; s.drag = 0; }

  // slash: a loaded sideways slide with a turn
  const side = sp * Math.sin(s.slide);
  if (braking && !done && steer && side > 5) {
    s.slashT += dt; if (side > s.slashPeak) { s.slashPeak = side; s.slashAt = s.t; }
  } else {
    if (s.slashT >= 0.15) { s.slash.t = s.slashAt; s.slash.speed = s.slashPeak; ev = EV.SLASH; }
    s.slashT = 0; s.slashPeak = 0;
  }

  // travelling backwards: the tail leads now
  if (vf < -0.3) { s.switch = !s.switch; head += PI; }
  s.yaw = wrap(head - (s.switch ? PI : 0));

  // stick or fly: would a free fall leave the knees behind?
  const T = 0.16, ax = p[0] + v[0] * T, az = p[2] + v[2] * T, ay = p[1] + v[1] * T - 0.5 * C.g * T * T;
  const U = 0.05, now = p[1] + v[1] * U - 0.5 * C.g * U * U - terrain.height(p[0] + v[0] * U, p[2] + v[2] * U) > 0.03; // and not before the edge itself
  if (ay - terrain.height(ax, az) > C.legs * W.legs && now && sp > 3 && !done) {
    s.popped = false; s.lip[0] = n[0]; s.lip[1] = n[1]; s.lip[2] = n[2]; const hold = s.hold, wind = s.wind; takeoff(s); s.hold = hold; s.wind = wind; s.popLate = C.popLate;
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    n2[0] = n[0]; n2[1] = n[1]; n2[2] = n[2]; orient(s, dt, 14);
    return EV.TAKEOFF;
  }
  p[0] += v[0] * dt; p[2] += v[2] * dt; p[1] = terrain.height(p[0], p[2]);
  terrain.face(p[0], p[2], n);
  const into = onto(v, n[0], n[1], n[2]);
  if (into > 0) { const k = inp.tuck && !braking && sp < 28 && sp > 5 ? 1 + C.pump * into : 1 - Math.min(0.3, C.compress * W.compress * into); /* low through the bottom of a roll pumps it */ v[0] *= k; v[1] *= k; v[2] *= k; }
  terrain.normal(p[0], p[2], n2); orient(s, dt, 14);
  return ev;
}

function air(s, inp, terrain, dt) {
  const { p, v } = s, C = CFG;
  s.airT += dt;
  // popping a moment after the lip still counts
  const pit = terrain.hole && terrain.hole(p[0], p[2]); if (pit && s.hold > 0 && !s.popped && s.airT < 0.6) s.popLate = Math.max(s.popLate, 2 * dt); // over a hole the legs wait longer for late hands
  if (s.popLate > 0) {
    s.popLate -= dt;
    if (s.hold > 0 && !inp.crouch) { n[0] = s.lip[0]; n[1] = s.lip[1]; n[2] = s.lip[2]; pop(s, Math.min(1, s.hold / C.popCharge), 1); s.spinRate = -s.windDir * C.spinMax * s.wind; s.hold = 0; s.wind = 0; s.popLate = 0; }
    else if (s.hold > 0) { s.hold += dt; windUp(s, inp.steer, dt, inp.spin);
      if (s.popLate <= 0) { n[0] = s.lip[0]; n[1] = s.lip[1]; n[2] = s.lip[2]; pop(s, CFG.popOver * Math.min(1, s.hold / C.popCharge), 1); s.spinRate = -s.windDir * C.spinMax * s.wind; s.hold = 0; s.wind = 0; s.popLate = 0; s.overdue = 1; } } // held right through: the legs go by themselves, late and weaker
    else if (inp.crouch && s.airT <= 0.15 && !s.popped) { s.hold = dt; s.popLate = 0.25; } // pressed just after the lip still jumps
  } else if (s.hold > 0) { s.hold = 0; s.wind = 0; }
  if (s.popLate <= 0) { if (inp.crouch) s.airHold += dt; else if (s.airHold > 0) { if (s.airHold < 0.4 && s.airT > 0.3) { s.buf = 0.2; s.bufHold = s.airHold; } s.airHold = 0; } } if (s.buf > 0) s.buf -= dt;
  s.crouch += ((s.grab ? 0.9 : 0.35) - s.crouch) * Math.min(1, 9 * dt);
  s.edge *= Math.exp(-6 * dt);

  const sp = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), k = C.airDrag * s.snow.air * sp * dt;
  v[0] -= v[0] * k; v[1] -= v[1] * k + C.g * dt; v[2] -= v[2] * k;
  if (pit && s.popped) v[1] += CARRY * dt; // a jump over a hole hangs a little
  else if (pit && !s.hold) v[1] -= 13 * clamp((ROLL - Math.sqrt(v[0] * v[0] + v[2] * v[2])) / 3, 0, 1) * dt; // rolled off the lip with no jump: only real speed carries across
  if (inp.steer && !s.sig && s.airT > 0.1) { const h = Math.hypot(v[0], v[2]) || 1, a = clamp(inp.steer, -1, 1) * C.airSteer * dt, x = v[0]; v[0] -= v[2] / h * a; v[2] += x / h * a; } // a little say in where it comes down
  p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
  if (terrain.rails?.length && s.airT > 0.04) { const got = reachRail(s, inp, terrain, dt); if (got) return got; }

  if (s.ttl < 0.16 && inp.spin && Math.sign(inp.spin) !== s.spinWas) s.revBuf = Math.sign(inp.spin); // pressed just before the snow: a revert as he lands
  if (inp.pump && !s.pumpKey && s.ttl < 0.2) s.pumpBuf = 1;
  s.pump = Math.max(0, s.pump - 8 * dt);
  // spin
  const velYaw = Math.atan2(v[0], v[2]);
  if (((s.t * 120 + 0.5) | 0) % 4 === 0) s.ttl = timeToLand(s, terrain);
  const sig = flips(s, inp, terrain, dt, velYaw);
  const key = clamp(inp.steer, -1, 1), steer = C.spot > 0 && s.ttl < 0.6 ? 0 : key; // the last moment belongs to the landing, key or no key
  if (!key || key * s.spinLock < 0) s.spinLock = 0;
  const turn = s.ttl < 0.5 || s.airT + s.ttl < 0.7 ? 0 : inp.spin || 0; // Q and E: hold to spin, let go to line up
  if (sig) { /* the signature trick drives itself */
  } else if (s.out && (!turn || s.out === 1 && s.airT < 0.1 && !s.popped)) { // off a rail: with the spin let go the board comes round to point down the hill
    if (s.out === 2) { const d = Math.sign(s.spinRate) || 1, lead = s.spunTotal + s.spinRate * 0.14; s.outGoal += d * PI * Math.max(0, Math.ceil(((lead - s.outGoal) * d) / PI - 0.12)); s.out = 1; }
    const left = s.outGoal - s.spunTotal; s.spinRate += (clamp(left * Math.max(9, 2.4 / Math.max(0.08, s.ttl)), -11, 11) - s.spinRate) * (1 - Math.exp(-22 * dt)); if (Math.abs(left) < 0.02) { s.out = 0; s.spinRate = 0; }
  } else if (turn) { if (s.out) s.out = 2; s.spinHeld = turn === s.keyed ? s.spinHeld + dt : 0; s.spinRate += (turn * (C.spinKey + (C.spinFast - C.spinKey) * clamp((s.spinHeld - C.spinWait) / C.spinRamp, 0, 1)) - s.spinRate) * (1 - Math.exp(-7 * dt)); s.spinLock = 0; s.keyed = turn; s.goal = null;
  } else if (s.keyed && !steer && s.ttl > C.spotTime) { // let go: carry on to the next half turn that points down the line, and hold it there
    if (s.goal === null) { const room = 0.10 * Math.abs(s.spinRate); let left = wrap(velYaw - s.yaw - s.keyed * room) ; if (Math.abs(left) > PI / 2) left -= Math.sign(left) * PI; const far = Math.abs(s.spunTotal + s.keyed * room) < PI && Math.abs(left) >= C.magnet; // a tap is a half turn: the first one always comes round, or goes back if there is no time for it
      if (far) { const on = ((left * s.keyed) % PI + PI) % PI; left = s.keyed * (on / C.spinKey + 0.3 < s.ttl ? on : on - PI); } s.magnet = far || Math.abs(left) < C.magnet; s.goal = s.spunTotal + s.keyed * room + (s.magnet ? left : 0); } // past the first half turn it stops where you let go; close to straight, it finishes the job
    s.spinRate += (clamp((s.goal - s.spunTotal) * 9, -C.spinKey, C.spinKey) - s.spinRate) * (1 - Math.exp(-22 * dt));
  } else if (steer) {
    const want = -steer, against = want * s.spinRate < 0;
    if (against) { // opening up slows a spin to nothing, it does not reverse it in one go
      const r = Math.abs(s.spinRate) - C.spinBrake * Math.abs(steer) * dt; s.spinRate = r > 0 ? Math.sign(s.spinRate) * r : 0; if (r <= 0) s.spinLock = steer;
    } else if (!s.spinLock) s.spinRate = clamp(s.spinRate + want * C.spinAdd * (s.popped ? 1 : 0.15) * dt, -C.spinCap, C.spinCap);
  } else if (C.spot > 0 && s.ttl < C.spotTime) {
    let err = wrap(velYaw - s.yaw); if (Math.abs(err) > PI / 2) err -= Math.sign(err) * PI;
    const going = s.spinRate * err >= 0 || Math.abs(s.spinRate) < 1 || Math.abs(s.spunTotal) > 2;
    if (Math.abs(err) < 1.6 && going) s.spinRate += (err * C.spot - s.spinRate) * (1 - Math.exp(-16 * dt));
  } else if (C.spot > 0 && s.ttl < C.planTime && Math.abs(s.spinRate) > 0.15) { // sees the landing coming and tucks or opens to suit
    const left = Math.max(0.2, s.ttl - 0.12); let err = wrap(velYaw - (s.yaw + s.spinRate * left));
    if (Math.abs(err) > PI / 2) err -= Math.sign(err) * PI;
    s.spinRate += clamp(err / left, -5, 5) * (1 - Math.exp(-0.9 * C.spot * dt));
  }
  if (!s.popped && Math.abs(s.spinRate) < 1) { // just riding off a bump: the board stays pointed where it is going
    let err = wrap(velYaw - s.yaw); if (Math.abs(err) > PI / 2) err -= Math.sign(err) * PI;
    s.yaw += err * (1 - Math.exp(-3 * dt));
  }
  s.yaw = wrap(s.yaw + s.spinRate * dt); s.spunTotal += s.spinRate * dt;

  // cork: W tips a spin off its axis; the rider stands back up in time for the snow
  const tip = !s.flipDir && !sig && inp.tuck && s.ttl > 0.62 && Math.abs(s.spinRate) > 2.5 ? Math.sign(s.spinRate) * C.corkMax : 0;
  s.cork += clamp(tip - s.cork, -(tip ? 3.2 : 3.6) * dt, (tip ? 3.2 : 3.6) * dt); if (Math.abs(s.cork) > 0.6) s.corkT += dt;

  // the same grab tapped twice asks for its cousin; the tweak button on its own, pressed in the air, is a shifty
  if (inp.grab && inp.grab !== s.handWas) { s.twin = inp.grab === s.tapKey && s.t - s.tapT < C.twinTap && COUSIN[inp.grab] ? inp.grab : 0; s.tapKey = inp.grab; s.tapT = s.t; }
  if (!inp.tweak || inp.grab) s.shift = 0; else if (!s.tweakWas && s.ttl > 0.5 && s.airT > 0.05) s.shift = 1;
  // grab: the first one that sticks counts until it is let go
  // hands come back by themselves just before the snow
  const early = s.airT < 0.3 && s.popped && s.grabWasT > s.t - s.airT - 0.12 && s.grabWasT < s.t - s.airT + 0.02 ? s.grabWas : 0, hand = sig ? (s.ttl > 0.3 ? 1 : 0) : inp.grab ? (s.twin === inp.grab ? COUSIN[inp.grab] : inp.grab) : early || (s.shift && s.ttl > 0.3 ? SHIFTY : 0); // a grab tapped just before the lip is taken once the feet are off the snow
  if (s.grab && s.ttl < 0.12) { s.grab = 0; s.reach = -9; } else if (hand && hand === s.grabKey) {
    s.reach += dt; if (s.reach >= C.grabReach) s.grab = hand;
  } else { s.grabKey = hand; s.reach = 0; s.grab = 0; }
  if (s.grab) s.grabT += dt;
  if (!sig && s.ttl < 0.2) { if (inp.spin && !s.revBuf || inp.flip && s.flipDir) s.late += dt; else if (inp.grab) s.held += dt; } // still busy with the snow coming up. W held for speed through a plain jump, or S pressed to brake as he lands, is no flip
  s.tweak = clamp(s.tweak + (s.grab && (sig || inp.tweak) ? 1 : -1) * dt / C.tweakTime, 0, 1);

  // nose follows the flight path; close to the snow it matches the landing
  const hs = Math.sqrt(v[0] * v[0] + v[2] * v[2]) || 1e-6, pitch = clamp(v[1] / hs, -1.2, 0.5), L = 1 / Math.sqrt(1 + pitch * pitch);
  if (s.ttl < 0.25) terrain.normal(p[0] + v[0] * 0.1, p[2] + v[2] * 0.1, n2);
  else { n2[0] = -v[0] / hs * pitch * L; n2[1] = L; n2[2] = -v[2] / hs * pitch * L; }
  orient(s, dt, s.ttl < 0.25 ? 10 : C.pitchFollow);

  if (s.airT > 0.05) { const q = treed(s, terrain); if (q) return q; }
  const gy = terrain.height(p[0], p[2]);
  if (p[1] > gy) return EV.NONE;

  // touch-down
  p[1] = gy; terrain.face(p[0], p[2], n);
  const into = -(v[0] * n[0] + v[1] * n[1] + v[2] * n[2]), impact = Math.max(0, into);
  let err = Math.abs(wrap(velYaw - s.yaw)); const tail = err > PI / 2; if (tail) err = PI - err;
  err /= DEG;
  const R = s.land; R.headErr = err; R.impact = impact; R.air = s.airT; R.spin = s.spunTotal;
  const drop = Math.max(0, s.lipY - gy), room = err <= 15 ? Math.min(7, 0.5 * Math.max(0, drop - 4)) + (s.popped ? Math.max(0, s.own - 3) * 0.7 : 0) : 0; R.drop = drop; // a long way down, set down straight: the legs were ready for it
  const soft = C.cleanImpact * s.snow.clean + room, hard = C.sketchImpact * s.snow.hard + room, small = s.airT < 0.3 && impact < soft, holding = s.grab > 0;
  const tilt = Math.abs(wrap(s.flip)) / DEG; R.flips = Math.round(Math.abs(s.flip) / TAU); R.flipDir = Math.sign(s.flip); R.sig = !!s.sig && R.flips > 0;
  R.result = small || (err <= C.cleanErrDeg && impact <= soft && !holding) ? 'clean'
    : err <= C.sketchErrDeg && impact <= hard ? 'sketchy' : 'bail';
  R.late = s.late > 0.1 && s.airT > 0.7; if (R.late && s.airT > 1.6 && impact > 5.5) R.result = 'bail'; // a big one with the hands still busy goes down
  { const much = Math.abs(s.spunTotal) / DEG; if (!R.late && R.result === 'clean' && s.airT > 0.7 && s.late > (much > 850 ? 0.04 : much > 490 || R.flips ? 0.07 : 9)) R.late = true; } // the more there is in it, the sooner it must be let go
  if (R.late && R.result === 'clean') R.result = 'sketchy'; R.held = s.held > 0.07 && s.airT > 0.7; if (R.held) R.late = true; // a hand on the board to the end is noted and costs a little, no more
  if (tilt > 55) R.result = 'bail'; else if (tilt > 25 && R.result === 'clean') R.result = 'sketchy';
  v[0] += n[0] * into; v[1] += n[1] * into; v[2] += n[2] * into;
  const skip = s.airT < 0.3 && !s.popped && small, hold = skip ? s.hold : 0, wind = skip ? s.wind : 0; // brushing the ramp does not unload the legs
  s.grab = 0; s.tweak = 0; s.cork = 0; s.flip = 0; s.flipRate = 0; s.flipDir = 0; s.sig = null; s.popLate = 0; s.wind = wind; s.hold = hold;
  if (R.result === 'bail') { s.spinRate = 0; return bail(s, 'landing'); }
  if (!skip) { s.landAgo = 0; s.landAir = s.airT; } if (R.result !== 'clean') s.revBuf = 0;
  s.mode = 'ground'; s.rest = skip ? 0 : C.popRest; s.switch = tail; s.align = 0.2; s.spinRate = 0; s.crouch = Math.min(1, 0.4 + impact / 9);
  const slopeSp = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1, down = clamp(-v[1] / slopeSp / 0.45, 0, 1), good = R.result === 'clean' && s.airT > 0.5 ? clamp(1 - err / C.cleanErrDeg, 0, 1) * down * clamp((30 - slopeSp) / 8, 0, 1) : 0; // set down on the way down, board straight: the drop turns into speed
  const keep = R.result === 'sketchy' ? C.sketchKeep : 1 - C.landLoss * s.snow.wash * impact * (1 - good) + good * Math.min(C.landGain, 0.28 * impact) / slopeSp;
  v[0] *= keep; v[1] *= keep; v[2] *= keep;
  if (R.result === 'sketchy') s.stun = 0.3;
  return EV.LAND;
}

const QUICK = 4 / 3; // a fall plays through a third faster than its 1.6 s of film: up again in 1.2 s
function tumble(s, terrain, dt) {
  const { p, v } = s; if (s.bailWhy === 'slab') return carried(s, terrain, dt); s.bailT += dt * QUICK;
  s.yaw = wrap(s.yaw + 5 * (1 - s.bailT / CFG.bailTime) * dt); s.edge = 0; s.skid = 1;
  const gy = terrain.height(p[0] + v[0] * dt, p[2] + v[2] * dt);
  p[0] += v[0] * dt; p[2] += v[2] * dt;
  if (p[1] - gy > 0.15) { v[1] -= CFG.g * dt; p[1] = Math.max(gy, p[1] + v[1] * dt); }
  else {
    p[1] = gy; terrain.normal(p[0], p[2], n2); onto(v, n2[0], n2[1], n2[2]);
    const sp = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    if (sp > CFG.bailSpeed) { const k = Math.max(CFG.bailSpeed, sp - CFG.bailSlow * dt) / sp; v[0] *= k; v[1] *= k; v[2] *= k; }
  }
  terrain.normal(p[0], p[2], n2); orient(s, dt, 14);
  if (s.bailT < CFG.bailTime) return EV.NONE;
  return stand(s, terrain) ? EV.RESET : EV.NONE;
}

// Under the avalanche: rolled along with it, slower and slower, and held.
function carried(s, terrain, dt) {
  const { p, v } = s; s.bailT = Math.min(1.2, s.bailT + dt * 0.62); s.yaw = wrap(s.yaw + 3.2 * Math.max(0, 1 - s.bailT) * dt); s.edge = 0; s.skid = 1; const h = Math.hypot(v[0], v[2]), k = Math.max(0, h - 7.5 * dt) / Math.max(h, 1e-6); v[0] *= k; v[2] *= k;
  p[0] += v[0] * dt; p[2] += v[2] * dt; const g = terrain.height(p[0], p[2]); if (p[1] > g + 0.05) { v[1] -= CFG.g * dt; p[1] = Math.max(g, p[1] + v[1] * dt); } else { p[1] = g; terrain.normal(p[0], p[2], n2); v[1] = -(v[0] * n2[0] + v[2] * n2[2]) / n2[1]; }
  terrain.normal(p[0], p[2], n2); orient(s, dt, 8); return EV.NONE;
}

// ---- back on your feet ----
// Is this a place to ride on from: open ahead, downhill, nothing to fall into? Heads for the line if there is one near, else straight down the slope.
const H = { x: 0, z: 1 };
function open(terrain, x, z, far) {
  const b = terrain.bounds; if (x < b.x0 + 14 || x > b.x1 - 14 || z > b.z1 - 6) return false;
  const l = terrain.lineX ? terrain.lineX(z + 20) : null; terrain.normal(x, z, n); let hx = n[0], hz = n[2]; if (l !== null) { hx = clamp((l - x) / 20, -1.1, 1.1); hz = 1; } let m = Math.sqrt(hx * hx + hz * hz); if (m < 1e-6) { hx = 0; hz = 1; m = 1; } H.x = hx / m; H.z = hz / m;
  const y = terrain.height(x, z); let low = y; for (let d = 0; d <= far; d += 1.2) { const X = x + H.x * d, Z = z + H.z * d; if (terrain.hole?.(X, Z) || terrain.hitTree(X, -1e6, Z, d < 2 ? 1.3 : 0.7)) return false; if (d > 0 && d < 15) { const q = terrain.height(X, Z); if (q > low + 0.35) return false; low = Math.min(low, q); } }
  return y - low > 0.5;
}
function put(s, terrain, x, z, speed) { // standing at (x, z), already sliding the way open() found
  const { p, v } = s, far = Math.abs(x - p[0]) + Math.abs(z - p[2]) > 2.6; p[0] = x; p[2] = z; p[1] = terrain.height(x, z); terrain.normal(x, z, n); v[0] = H.x * speed; v[1] = 0; v[2] = H.z * speed; onto(v, n[0], n[1], n[2]);
  s.but = 0; s.butter = 0; s.press = 0; s.pump = 0; s.pumpLeft = 0; s.drag = 0; s.mode = 'ground'; s.bailWhy = ''; s.switch = false; s.skid = 0; s.stun = 0; s.edge = 0; s.slide = 0; s.hold = 0; s.wind = 0; s.align = 0.2; s.yaw = Math.atan2(H.x, H.z); s.crouch = 0.4; s.safe = 2.4; s.speed = speed; n2[0] = n[0]; n2[1] = n[1]; n2[2] = n[2]; if (far) { s.up[0] = n[0]; s.up[1] = n[1]; s.up[2] = n[2]; } orient(s, 1 / 120, far ? 999 : 14); return far;
}
// After a fall: the nearest clear place between here and the line. True when that is more than a step away.
function stand(s, terrain) {
  const { p } = s, x = p[0], z = p[2], l = terrain.lineX ? terrain.lineX(z) : x, dx = Math.abs(l - x) < 60 ? l - x : Math.sign(l - x) * 60, k = Math.ceil(Math.abs(dx) / 1.5); s.resetWhy = 'fall';
  for (let i = 0; i <= k; i++) for (const d of [0, 2, 5]) { const X = x + (k ? dx * i / k : 0); if (open(terrain, X, z + d, terrain.inTrees(X, z) ? 22 : 16)) return put(s, terrain, X, z + d, CFG.upSpeed); }
  return setBack(s, terrain, 'fall', z);
}
// Set down on the line at or below z, moving. For holes, dead ends and the edge of the map.
export function setBack(s, terrain, why, z = s.p[2], speed = 8) {
  s.resetWhy = why; const line = terrain.lineX, top = terrain.finishZ - 12; let Z = Math.min(z, top);
  for (let i = 0; i < 90; i++) { for (const d of [0, 2.5, -2.5, 5, -5]) { const X = (line ? line(Z) : s.p[0]) + d; if (open(terrain, X, Z, i < 60 ? 18 : 8)) { put(s, terrain, X, Z, speed); return true; } } if ((Z += 2) > top) break; }
  Z = Math.min(z + 6, top); H.x = 0; H.z = 1; put(s, terrain, line ? line(Z) : s.p[0], Z, speed); return true;
}

// ---- rails, boxes, logs, walls ----
const Q = { u: 0, lat: 0, y: 0, g: null }, O = { x: 0, y: 0, z: 0, g: null };

function lock(s, G, inp) { // the board meets the line: settle the angle, keep the speed
  const { p, v } = s, g = Q.g, along = v[0] * g.dx + v[1] * g.dy + v[2] * g.dz, sp = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  unbutter(s); s.pump = 0; s.pumpLeft = 0;
  const was = s.mode, dh = p[1] - Q.y, vlat = v[0] * g.hz - v[2] * g.hx, vy = v[1] - (v[0] * g.hx + v[2] * g.hz) * g.dy / g.h;
  s.railId = G.id; s.railType = G.type; s.railU = Q.u; s.railV = along + (sp - along) * 0.5; s.railT = 0; s.mode = 'rail'; s.kink = 0; s.wall = 0; s.offT = 0;
  s.offLat = Q.lat; s.offLatV = vlat; s.offY = dh; s.offYV = vy; s.railSide = was === 'air' ? s.railSide : 0;
  // which way is the board lying: along the line, across it, or along it backwards
  let a = wrap(s.yaw - g.yaw - (s.switch ? PI : 0)), k = Math.round(wrap(a + (was === 'air' && !inp.spin ? s.spinRate : 0) * 0.1) / (PI / 2)); const off = Math.abs(wrap(a - k * PI / 2));
  if (Math.abs(k) === 1 && Math.abs(s.spinRate) < 3) { if (Math.abs(a) < 0.95) k = 0; else if (Math.abs(a) > PI - 0.95) k = 2; } if (k === -2) k = 2; // nearly straight is straight
  s.railOn = was === 'air' ? Math.round(Math.abs(s.spunTotal + wrap(k * PI / 2 - a)) / (PI / 2)) * 90 : 0; s.onDir = Math.sign(s.spunTotal);
  s.railFlips = was === 'air' ? Math.round(Math.abs(s.flip) / TAU) : 0; s.railFlipDir = Math.sign(s.flip);
  const tilt = was === 'air' ? Math.abs(wrap(s.flip)) / DEG : 0, wild = was === 'air' && !inp.spin && Math.abs(s.spinRate) > 5.8 && off > 0.62 && G.len > 6;
  if (k === 2) { s.switch = !s.switch; a = wrap(a - PI); k = 0; }
  s.stay = k; s.turn = a; s.turnV = was === 'air' ? clamp(s.spinRate, -8, 8) : 0; s.yaw = wrap(g.yaw + (s.switch ? PI : 0)); s.press = 0; s.pressOk = inp.tuck || inp.brake ? 0 : 1; s.keyWas = clamp(inp.spin || 0, -1, 1); s.mute = 0;
  s.slide = Math.abs(a); s.slideSide = a < 0 ? -1 : 1; s.grab = 0; s.grabKey = 0; s.reach = 0; s.tweak = 0; s.cork = 0; s.flip = 0; s.flipRate = 0; s.flipDir = 0; s.sig = null; s.spinRate = 0; s.skid = 0; s.popLate = 0; s.ttl = 9; s.out = 0;
  s.railHit = Math.max(0, -vy); s.crouch = Math.min(1, 0.35 + s.railHit / 9);
  if (tilt > 60 || wild) { bail(s, wild ? 'edge' : 'landing'); return EV.BAIL; }
  return EV.RAIL;
}

function lockWall(s, G, side, up) { // up the face of a wall
  const hold = s.hold; lock(s, G, { }); if (s.mode !== 'rail') return EV.BAIL; s.hold = hold; s.wall = side; s.wallV = up; s.stay = 0; s.offLat = Q.lat - side * (G.half + 0.08); return EV.RAIL;
}

// A rail right in front or beside: he jumps to land on it, not over it.
function railAhead(s, terrain) {
  if (!terrain.rails?.length) return false; const { p, v } = s;
  for (const r of terrain.rails) { const G = shape(r); if (p[0] < G.x0 - 8 || p[0] > G.x1 + 8 || p[2] < G.z0 - 20 || p[2] > G.z1 || !G.segs.length) continue; beside(G, p[0], p[2], Q); const g = Q.g, along = v[0] * g.hx + v[2] * g.hz, vlat = v[0] * g.hz - v[2] * g.hx; if (along < 2.5 || Q.u > G.len - 1 || Q.u < -along * 0.85 || p[1] - Q.y > 1.6) continue; const T = clamp(-Q.u / along, 0.3, 0.8); if (Math.abs(Q.lat + vlat * T) < G.half + CFG.railPull) return true; }
  return false;
}

function reachRail(s, inp, terrain, dt) { // in the air: draw the rider toward a rail they are about to meet, and lock on when they do
  const { p, v } = s; let pick = null, miss = 9, pull = 0, sink = 0;
  for (const r of terrain.rails) {
    const G = shape(r); if (p[0] < G.x0 - 14 || p[0] > G.x1 + 14 || p[2] < G.z0 - 32 || p[2] > G.z1 + 3 || !G.segs.length || (G.id === s.railId && s.t - s.railOffT < 0.3)) continue;
    beside(G, p[0], p[2], Q); const g = Q.g, along = v[0] * g.hx + v[2] * g.hz, vlat = v[0] * g.hz - v[2] * g.hx; if (along < 2.5 || Math.abs(vlat) > along * 0.85 || Q.u > G.len - 0.25) continue;
    const dh = p[1] - Q.y, rel = v[1] - along * g.dy / g.h, reach = Math.abs(Q.lat) - G.half;
    if (G.type === 'wall' && dh < -0.25 && dh > -G.high && Q.u > 0 && reach < 0.35 && (reach < 0 || vlat * Q.lat < 0)) return lockWall(s, G, Q.lat < 0 ? -1 : 1, clamp(v[1] - along * g.dy / g.h, -1, 4));
    if (Q.u > -0.35 && dh < 0.05 && dh > -0.45 && rel < (dh > -0.3 && Q.u + along * (rel / 4.9) > G.len * 0.7 ? 3 : 0.6) && reach < CFG.railCatch) { s.railSide = Math.abs(s.fromLat) > 0.45 && s.fromRail === G.id ? Math.sign(s.fromLat) : 0; return lock(s, G, inp); }
    // where will the board be when it comes down to the height of the rail?
    const d = rel * rel + 2 * CFG.g * dh, T = d >= 0 ? (rel + Math.sqrt(d)) / CFG.g : rel > 0 && dh + rel * rel / (2 * CFG.g) > -0.42 ? rel / CFG.g : -1; if (T < 0.04 || T > 1.3) continue;
    const ua = Q.u + along * T, la = Q.lat + vlat * T, near = Math.abs(la) - G.half; if (ua < -0.9 || ua > G.len + (Q.u < 1 && dh < 1.7 ? 9 : -0.6) || near > CFG.railPull) continue;
    if (s.fromRail !== G.id) { s.fromRail = G.id; s.fromLat = Q.lat; } if (Math.abs(la) < miss) { miss = Math.abs(la); pick = g; pull = clamp(-2 * la / (T * T) * 1.15, -15, 15); sink = near < 0.5 && Q.u > -4 && dh < 1.7 && dh + Math.max(0, rel) * rel / 19.6 > 0.2 && ua > Math.min(G.len * 0.4, 6) ? (G.len < 8 ? 15 : 9) : 0; } // popped too hard for a short one: come down onto it
  }
  if (pick) { v[0] += pick.hz * pull * dt; v[2] -= pick.hx * pull * dt; v[1] -= sink * dt; } return EV.NONE;
}

function rollOn(s, inp, terrain, dt) { // on the snow: ride straight onto the end of a low one, or up the side of a wall
  const { p, v } = s;
  for (const r of terrain.rails) {
    const G = shape(r); if (p[0] < G.x0 - 5 || p[0] > G.x1 + 5 || p[2] < G.z0 - 12 || p[2] > G.z1 + 1 || !G.segs.length || (G.id === s.railId && s.t - s.railOffT < 0.5)) continue;
    beside(G, p[0], p[2], Q); const g = Q.g, along = v[0] * g.hx + v[2] * g.hz, vlat = v[0] * g.hz - v[2] * g.hx; if (along < 2.5 || Math.abs(vlat) > along || Q.u > G.len - 0.8) continue;
    const reach = Math.abs(Q.lat) - G.half, dh = p[1] - Q.y, step = v[0] * v[0] + v[2] * v[2];
    if (G.type === 'wall' && dh < -0.5) { if (Q.u > -0.3 && reach < 0.4 && vlat * Q.lat <= 0 && (Math.abs(vlat) > 0.6 || reach < 0)) { lockWall(s, G, Q.lat < 0 ? -1 : 1, Math.min(7, 2.4 + Math.abs(vlat) * 0.9)); return true; } continue; }
    if (dh < -0.62 || dh > 0.4) continue; // too high to roll onto: jump
    if (Math.abs(vlat) < along * 0.7 && reach < CFG.railCatch - 0.1 && Q.u > -0.35 && (Q.u < 1.6 || (dh > -0.2 && reach < 0.05))) { lock(s, G, inp); return s.mode === 'rail'; }
    if (Q.u < 0 && Q.u > -11 && reach < 0.95 && Math.abs(inp.steer) < 0.6) { // ease the last metres of the run-in onto the line
      const want = Math.atan2(-Q.lat, 1.5 - Q.u), now = Math.atan2(vlat, along), k = clamp(want - now, -0.75 * dt, 0.75 * dt), c = Math.cos(k), q = Math.sin(k), x = v[0]; if (Math.abs(want - now) < 0.45 && step > 9) { v[0] = x * c + v[2] * q; v[2] = v[2] * c - x * q; s.yaw = wrap(s.yaw + k); }
    }
  }
  return false;
}

function leave(s, G, popped, side) { // back into the air, with whatever spin the rider asked for
  const g = segAt(G, s.railU), wind = s.wind, dir = s.windDir, hold = s.hold, a = s.turn, V = s.v, w = Math.max(1.5, s.railV);
  V[0] = g.dx * w + g.hz * side; V[1] = g.dy * w; V[2] = g.dz * w - g.hx * side; s.lip[0] = -g.dy * g.hx; s.lip[1] = g.h; s.lip[2] = -g.dy * g.hz;
  if (popped) { n[0] = s.lip[0]; n[1] = s.lip[1]; n[2] = s.lip[2]; pop(s, Math.min(1, hold / CFG.popCharge) * 0.85 + 0.15, 1); }
  s.railOffT = s.t; s.wind = popped ? wind : 0; s.windDir = dir; takeoff(s); s.popped = popped; s.hold = popped ? 0 : hold; if (!popped) { s.wind = wind; s.popLate = hold > 0 ? CFG.popLate : 0; }
  s.yaw = wrap(s.yaw + a); s.slide = 0; if (popped && Math.abs(s.spinRate) > 0.5) s.keyed = Math.sign(s.spinRate); else s.spinRate = 0; s.outGoal = -a; s.out = s.keyed ? 2 : 1; s.wall = 0; s.press = 0; s.tweak = 0; s.ttl = 0.6; return EV.RAILOFF;
}

function rail(s, inp, terrain, dt) {
  const { p, v } = s, G = shape(railById(terrain, s.railId)), g0 = segAt(G, s.railU), C = CFG;
  s.railT += dt; s.edge += (clamp(inp.steer, -1, 1) * 0.22 - s.edge) * Math.min(1, 7 * dt);
  s.railV += (-C.g * g0.dy - Math.sign(s.railV) * (G.mu * C.g * g0.h + 0.004 * s.railV * s.railV)) * dt; s.railU += s.railV * dt;
  const g = segAt(G, s.railU);
  if (g !== g0) { const bend = wrap(g.yaw - g0.yaw), k = Math.abs(bend) + Math.abs(g.dy - g0.dy); s.yaw = wrap(s.yaw + bend); s.turn = wrap(s.turn - bend); s.kink = k; s.railV *= 1 - Math.min(0.14, k * 0.22); s.crouch = Math.min(1, s.crouch + k * 1.6); } else s.kink = 0;
  if (G.type !== 'wall' && s.railU >= G.len) { s.railU = G.len; settle(s, G, dt); return leave(s, G, false, 0); }
  if (s.railU >= G.len || s.railV < 1.2) { settle(s, G, dt); return leave(s, G, false, (s.wall || (inp.steer > 0 ? -1 : inp.steer < 0 ? 1 : s.offLat < 0 ? -1 : 1)) * 1.7); } // ran out of speed or wall: step off to the side

  // turn the board: hold a spin key to lie across it, let go to come back. A slide landed out of a spin stays until a key says otherwise
  const key = clamp(inp.spin || 0, -1, 1); if (key && !s.keyWas && s.stay && !s.wall) { if (key === s.stay) { s.switch = !s.switch; s.yaw = wrap(s.yaw + PI); s.turn = wrap(s.turn - PI); } s.stay = 0; s.mute = 1; } if (!key) s.mute = 0; s.keyWas = key;
  const want = s.wall ? 0 : (key && !s.mute && !s.stay ? key : s.stay) * PI / 2; s.turnV += (150 * (want - s.turn) - 24.5 * s.turnV) * dt; s.turn += s.turnV * dt;
  if (!inp.tuck && !inp.brake) s.pressOk = 1; const press = s.pressOk && !inp.crouch && !s.wall ? (inp.tuck ? 1 : 0) - (inp.brake ? 1 : 0) : 0; s.press += (press - s.press) * Math.min(1, 8 * dt); s.tweak = s.press; // weight on the nose or the tail

  // pop off, straight up or to the side being steered
  if (inp.crouch) { s.hold += dt; windUp(s, clamp(inp.steer, -1, 1), dt, key); } else if (s.hold > 0) { settle(s, G, dt); return leave(s, G, true, s.wall ? s.wall * 2.4 : -clamp(inp.steer, -1, 1) * 1.8); } else { s.wind = 0; s.windT = 0; }
  s.crouch += ((inp.crouch ? Math.min(1, 0.3 + s.hold / C.popCharge) : 0.32) - s.crouch) * Math.min(1, 7 * dt);
  if (s.wall) {
    s.wallV -= 0.62 * C.g * dt; s.offY += s.wallV * dt;
    if (s.offY > -0.12) { s.offLat = s.wall * (G.half + 0.08); s.offLatV = 0; s.offYV = Math.max(0, s.wallV); s.railSide = s.wall; s.wall = 0; s.offT = s.railT; }
    else { settle(s, G, dt); if (p[1] < terrain.height(p[0], p[2]) + 0.04 && s.wallV < 0) return leave(s, G, false, s.wall * 1.4); return EV.NONE; }
  }
  settle(s, G, dt); return EV.NONE;
}

function settle(s, G, dt) { // where the board is: on the line, plus what is left of the way it arrived, which fades with no jump in place or speed
  const { p, v } = s, T = s.railT - (s.offT || 0), E = CFG.railEase, x = Math.min(1, T / E), a = (1 + 2 * x) * (1 - x) * (1 - x), b = x * (1 - x) * (1 - x) * E; pointAt(G, s.railU, O); const g = O.g;
  let lat, y; const cs = Math.cos(s.turn), sn = Math.sin(s.turn);
  if (s.wall) { lat = s.wall * (G.half + 0.08) + s.offLat * a; y = s.offY; } else { lat = s.offLat * a + s.offLatV * b - 0.42 * s.press * sn; y = Math.max(Math.min(0, s.offY) * a, s.offY * a + s.offYV * b) + 0.07 * Math.abs(s.press); }
  p[0] = O.x + g.hz * lat; p[1] = O.y + y; p[2] = O.z - g.hx * lat; v[0] = g.dx * s.railV; v[1] = g.dy * s.railV; v[2] = g.dz * s.railV;
  // up: square to the rail, tipped by a press, or leaning out from a wall
  n2[0] = -g.dy * g.hx; n2[1] = g.h; n2[2] = -g.dy * g.hz; const f = 0.17 * s.press; n2[0] += f * (g.hx * cs + g.hz * sn); n2[2] += f * (g.hz * cs - g.hx * sn);
  if (s.wall) { n2[0] = n2[0] * 0.55 + g.hz * s.wall * 0.85; n2[1] *= 0.55; n2[2] = n2[2] * 0.55 - g.hx * s.wall * 0.85; }
  s.slide = Math.abs(s.turn); s.slideSide = s.turn < 0 ? -1 : 1; orient(s, dt, 16);
}

// ---- crevasses ----
function belowRim(terrain, p) { // deeper than the lip and the far edge allow?
  if (!terrain.hole(p[0], p[2])) return false; let a = 1, b = 1; while (a < 24 && terrain.hole(p[0], p[2] - a)) a++; while (b < 24 && terrain.hole(p[0], p[2] + b)) b++;
  const up = terrain.height(p[0], p[2] - a), dn = terrain.height(p[0], p[2] + b); return p[1] < dn + (up - dn) * b / (a + b) - 0.9;
}
function swallowed(s, terrain, dt) { // down into the dark, then back on the snow below it
  const { p, v } = s; s.bailT += dt * QUICK; s.edge = 0; s.skid = 0; s.yaw = wrap(s.yaw + 2.4 * dt);
  const k = Math.exp(-2.2 * dt); v[0] *= k; v[2] *= k; v[1] = Math.max(-16, v[1] - CFG.g * dt);
  const x = p[0] + v[0] * dt, z = p[2] + v[2] * dt; if (terrain.hole(x, z) && terrain.height(x, z) < p[1] + 0.4) { p[0] = x; p[2] = z; } else { v[0] *= -0.2; v[2] *= -0.2; } // the walls stop you
  const y = terrain.height(p[0], p[2]); p[1] += v[1] * dt; if (p[1] <= y) { p[1] = y; v[0] = 0; v[1] = 0; v[2] = 0; } n2[0] = 0; n2[1] = 1; n2[2] = 0; orient(s, dt, 4);
  if (s.bailT < CFG.bailTime) return EV.NONE;
  let Z = p[2] + 6; while (terrain.hole(p[0], Z)) Z++; if (terrain.lineX) while (terrain.hole(terrain.lineX(Z), Z)) Z++;
  setBack(s, terrain, 'crevasse', Z + 2, 9); return EV.RESET;
}
