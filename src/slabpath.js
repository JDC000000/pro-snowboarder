// Where the avalanche is, as plain sums: no three.js, so the ride, the tests and the picture all agree.
import { EXACT as Math } from './exact.js';
import { hash01 } from './rng.js';

export const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), smooth = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const END = 16, SLOW = 13, REST = 1380, SOFT = 70; // seconds it lives, when it starts to tire, where the slope runs out

// ---- the front, as plain sums ----
export function ran(a) { // metres run after a seconds: 0 to 19 m/s in 3 s, then up to 22, then it tires
  const go = (q) => (q <= 3 ? 19 * (q * q / 3 - q * q * q / 27) : 38 + 22 * (q - 3) - 6 * (1 - Math.exp((3 - q) / 2)));
  if (a <= SLOW) return go(Math.max(0, a)); const u = Math.min(1, (a - SLOW) / (END - SLOW)); return go(SLOW) + 22 * (1 - Math.pow((1 - u), 3));
}
export function slabEvent(rec, t = Infinity) { const E = rec?.events; if (!E) return null; for (let i = E.length - 1; i >= 0; i--) if (E[i].type === 'slab' && E[i].data) return E[i].t <= t ? E[i] : null; return null; }
// A slide that hunted a rider carries its own tape in the event: where the front was every twentieth of a second. Without one (tests, the menu) the old even run is used.
export const TAPE = 0.05, LIFE = 27;
export const lifeOf = (e) => (e.data.tape ? e.data.end ?? 90 : END); // when the front stood still
export function frontAt(e, age, o) {
  const D = e.data; o.age = age; if (D.tape) return fromTape(D, age, o);
  const x0 = D.x, z0 = D.z, pace = D.k || 1, s = ran(age) * pace, room = Math.max(0, REST - SOFT - z0), run = s <= room ? s : room + SOFT * (1 - Math.exp((room - s) / SOFT)), k = hash01(Math.round(x0 * 7 + z0 * 13));
  o.z = z0 + run; o.x = x0 * (0.45 + 0.55 * Math.exp(-run / 260)) + Math.sin(run / 70 + k * 6.3) * Math.min(6, run * 0.05); o.sx = 0; o.wide = 30 * Math.min(1, 0.4 + age * 0.8) + (46 + 32 * k) * (1 - Math.exp(-age / 4)); // pulled toward the middle of the face as it runs
  const ds = pace * (ran(age + 0.05) - ran(Math.max(0, age - 0.05))) / (age < 0.05 ? age + 0.05 : 0.1); o.speed = ds * (s <= room ? 1 : Math.exp((room - s) / SOFT)); o.power = (1 - smooth(SLOW, END + 0.5, age)) * smooth(2, 9, o.speed); return o;
}
export const widthAt = (D, age) => (D.size || 1) * (26 * Math.min(1, 0.4 + age * 0.8) + (44 + 22 * hash01(Math.round(D.x * 7 + D.z * 13))) * (1 - Math.exp(-age / 4)));
function fromTape(D, age, o) {
  const T = D.tape, n = T.length / 3; o.wide = widthAt(D, age); if (!n) { o.z = D.z; o.x = D.x; o.sx = 0; o.speed = 0; o.power = 0; return o; }
  const q = Math.max(0, age / TAPE), i = Math.min(n - 1, Math.floor(q)), j = Math.min(n - 1, i + 1), k = Math.min(1, q - i), a = i * 3, b = j * 3, late = Math.max(0, age - (n - 1) * TAPE), done = D.end !== undefined && age >= D.end;
  const v = T[a + 2] + (T[b + 2] - T[a + 2]) * k, on = Math.min(late, 0.3) * v; o.speed = done ? 0 : v; o.z = T[a] + (T[b] - T[a]) * k + on; // the picture may run a hair ahead of the ride
  const back = Math.max(0, i - 12) * 3; o.sx = Math.abs(T[b] - T[back]) > 1 ? Math.max(-1.2, Math.min(1.2, (T[b + 1] - T[back + 1]) / (T[b] - T[back]))) : D.sx || 0; o.x = T[a + 1] + (T[b + 1] - T[a + 1]) * k + on * o.sx;
  o.power = smooth(1.5, 8, o.speed); return o;
}
export function slabFront(rec, t) { const e = slabEvent(rec, t); return e ? frontAt(e, t - e.t, {}) : null; }
// How far the edge of the snow is ahead of (z) at a place across it: u runs from -1 to 1. Tongues in the middle, held back at the sides.
export const tongue = (u, age, wide) => -0.26 * wide * u * u + Math.min(1, age / 3) * (4.2 * Math.sin(u * 6.1 + age * 0.35 + 1) + 2.6 * Math.sin(u * 13.7 - age * 0.6) + 1.4 * Math.sin(u * 27 + age * 0.9));
// Fast fingers of snow that run ahead down one side. Each is { t: age it leaves the front, lat: metres across from the middle, half, far: how far ahead it gets }.
export const FINGER = 5.4;
export const reachOf = (g, age) => { const a = age - g.t; return a <= 0 || a >= FINGER ? 0 : g.far * smooth(0, 2.3, a) * (1 - smooth(3.6, FINGER, a)); };
export function fingers(D, age, lat) { let m = 0; if (D.fingers) for (const g of D.fingers) { const r = reachOf(g, age); if (r > 0) m = Math.max(m, r * (1 - smooth(g.half * 0.72, g.half * 1.12, Math.abs(lat - g.lat)))); } return m; }
export const latOf = (f, x, z) => x - f.x - (f.sx || 0) * (z - f.z);
export function slabReach(rec, t, p) { // 1 = swallowed, 0 = more than 60 m from the moving snow
  const e = slabEvent(rec, t); if (!e) return 0; const f = frontAt(e, t - e.t, {}), px = p.x ?? p[0], pz = p.z ?? p[2], half = f.wide / 2, lat = latOf(f, px, pz), dx = Math.abs(lat), u = Math.max(-1, Math.min(1, lat / half)), ahead = pz - f.z - tongue(u, f.age, f.wide), past = Math.max(0, Math.min(-ahead - 45, 1e3), e.data.z - 2 - pz);
  return c01(1 - Math.hypot(Math.max(0, ahead), Math.max(0, dx - half), past) / 60) * (e.data.tape ? smooth(0, 3, f.speed) : 1 - smooth(END - 1, END + 2, f.age));
}
// The last seconds of a buried rider, for the picture, the sound and the film: close 0..1 snow shuts out the view, blue 0..1 light through snow, light 1..0. Null when nobody is buried at t.
export const BURY = 2.6;
export function burialAt(rec, t) { const E = rec?.events; if (!E) return null; const e = E.findLast((q) => q.type === 'buried'); if (!e || t < e.t) return null; const a = t - e.t; return { a, u: c01(a / BURY), close: smooth(0.05, 0.85, a), blue: smooth(0.6, 1.35, a), light: 1 - 0.25 * smooth(0.5, 1.2, a) - 0.75 * smooth(1.2, 2.45, a) }; }

// ---- the hunt ----
// The front knows how fast a good rider would be going here (the pace) and works to a distance: how far behind this rider it wants to be. Ride well and that is 8 to 18 m,
// with a few lunges that come right up to the tail and fall back. Brake, skid, fall or dawdle and the distance it wants shrinks to nothing. Hands off, and it simply comes.
export const SURF = 11; // closer than this is surfing
// How much a trick is worth with the slide this close: 1 from 15 m on, 1.5 inside it, 2 with the snow at your heels.
export const nearPay = (gap) => (gap >= 15 ? 1 : Math.round((1.5 + 0.5 * c01((14 - gap) / 9)) * 10) / 10);
export function paceOf(terrain, snow, C, z0) { // a rider who points it down the line, one number a metre
  const top = Math.ceil(terrain.finishZ), out = new Float32Array(Math.max(2, top + 2)), H = terrain.rim || terrain.height, L = terrain.lineX || (() => 0), y = (z) => { let q = 0; for (const d of [-12, -4, 4, 12]) q += H(L(z + d), z + d); return q / 4; };
  let v = 15; for (let z = Math.max(0, Math.floor(z0)); z <= top; z++) { const dx = L(z + 1) - L(z), dy = (y(z + 6) - y(z - 6)) / 12, ds = Math.sqrt(1 + dx * dx + dy * dy), a = -C.g * dy / ds - snow.mu * C.mu * C.g / ds - snow.drag * C.drag * v * v; v = Math.sqrt(Math.max(64, v * v + 2 * a * ds)); out[z] = v / ds; }
  return (z) => out[Math.max(Math.floor(z0), Math.min(top, Math.floor(z)))];
}
const HABIT = { steady: { base: 14, wave: 2.5, lunges: 3, tongues: 1 }, lunger: { base: 16.5, wave: 2.5, lunges: 3, tongues: 1 }, sweeper: { base: 15, wave: 2.5, lunges: 3, tongues: 3 } }; // steady sits close, a lunger hangs back and leaps, a sweeper sends fingers down the sides
const HEELS = 6.5; // metres behind a slow rider it keeps in the last stretch
const LUNGE = 3.6, bump = (a) => smooth(0, 1.3, a) * (1 - smooth(2.1, LUNGE, a)); // how long a leap lasts
// seed: the mountain and the number of the try, so a retry meets another slide and the same try the same one. kind 1: the first slide of a player's life, gentler.
export function makeSlide(terrain, s, C, { kind = 0, small = false, seed = 0 } = {}) {
  const back = small ? 30 : 30 + 8 * kind, z0 = Math.max(2, s.p[2] - back), line = terrain.lineX || (() => s.p[0]), off0 = s.p[0] * 0.75 + line(s.p[2]) * 0.25 - line(z0), mid = (z) => line(z) + off0 * Math.exp(-Math.max(0, z - z0) / 110), pace = paceOf(terrain, s.snow, C, s.p[2] - 60), life = small ? 12 : LIFE, r = (k) => hash01(Math.round(seed * 97 + k * 1319 + 7));
  const habit = small || kind > 0.5 ? 'steady' : Object.keys(HABIT)[Math.min(2, Math.floor(r(1) * 3))], H = HABIT[habit], wild = !!terrain.mountain?.quick && !terrain.mountain.park && !small, base = H.base + 2.5 * kind + (small ? 3 : 0) - (wild ? 3 * (1 - kind) : 0), leaps = small ? [] : kind > 0.5 ? [11.5] : Array.from({ length: H.lunges }, (_, i) => 6.2 + (14.5 / H.lunges) * (i + 0.15 + 0.6 * r(10 + i))); // when it leaps
  const data = { x: mid(z0), z: z0, sx: (mid(z0 + 4) - mid(z0)) / 4, k: 1, size: small ? 0.5 : 1, small, habit, life, tape: [], fingers: [] };
  const plan = small ? [] : kind > 0.5 ? [15.5] : H.tongues > 1 ? [6 + 1.5 * r(20), 11.5 + 1.5 * r(21), 16 + 1.2 * r(22)] : [12 + 3.5 * r(20)]; // when a finger breaks out
  const w = { data, life, age: 0, z: z0, v: 0, gap: back, near: 0, lat: 0, half: 20, angry: 0, ease: 0, idle: 0, rider: Math.max(6, s.v[2]), push: 0, wasV: s.v[2], aim: base, surf: 0, risk: 0, close: 99, level: 0, levelAt: -9, planned: 0, state: 'on', grabbed: 0, inFinger: false, closing: 0, side: 0, mercy: false, fell: 0, wasDown: false };
  w.note = (what) => { if (what === 'clean') w.ease = Math.min(1, w.ease + 0.5); else w.angry = Math.min(1, w.angry + ({ slash: 0.2, sketchy: 1, bail: 1 }[what] || 0)); };
  w.edge = () => { const u = Math.max(-1, Math.min(1, w.lat / w.half)); return w.z + tongue(u, w.age, w.half * 2); };
  w.step = (dt, s, inp, emit, idle = 0) => { // idle: seconds since the rider last did anything. Returns 'caught', 'out', 'side' or ''
    w.age += dt; w.idle = idle; const a = w.age, going = w.state === 'on', pz = s.p[2], down = s.mode === 'bail'; w.half = widthAt(data, a) / 2; w.lat = s.p[0] - mid(pz); w.gap = pz - w.edge(); w.rider += (s.v[2] - w.rider) * Math.min(1, dt / 0.35); w.push += ((s.v[2] - w.wasV) / dt - w.push) * Math.min(1, dt / 0.4); w.wasV = s.v[2];
    let want, home = false; const P = pace(pz) * (small ? 0.9 : 1), g = w.gap, sky = s.mode === 'air' || s.mode === 'rail', doze = c01((idle - 3.5) / 2.5), asleep = doze >= 1; // hands off for six seconds: no more mercy
    if (going) {
      let leap = 0; for (const t of leaps) leap = Math.max(leap, bump(a - t));
      const brakes = s.mode === 'ground' && (inp.brake || s.skid > 0.5), par = Math.min(P * 1.03, Math.pow(P, 0.25) * Math.pow(17.2, 0.75)), share = w.rider / par, calm = 0.70 + 0.13 * c01(18.4 - P) - 0.05 * kind + 0.04 * leap * (1 - kind), lost = Math.max(0, calm - share) * (w.push > 1 && !brakes ? 0.4 : 1); // getting going again counts for something
      w.angry = c01(w.angry + (down ? 1.5 : brakes ? (g < 7 ? 0.85 : g < 13 ? 0.3 : 0.2) : share < 0.42 && w.push < 1 ? 0.6 : -0.45) * dt); w.ease = c01(w.ease + (inp.tuck && s.mode === 'ground' ? 0.4 : -0.3) * dt);
      const calmly = base + H.wave * Math.sin(a * 0.85 + r(2) * 6.3) + 1.2 * Math.sin(a * 2.1 + r(3) * 6.3); w.aim = calmly + (4.6 + 1.5 * kind - calmly) * leap + 2.5 * w.ease * (1 - leap) - (28 - 6 * kind) * lost - (15 - 3 * kind) * w.angry; w.aim += (-12 - w.aim) * doze;
      const ref = Math.max(w.rider, P * (down || asleep ? 0.85 : 0.52 + 0.3 * w.angry)); want = ref + Math.max(-7, Math.min(6.5 - 1.5 * kind + (3.5 - 2 * kind) * w.angry + (asleep ? 2.5 : 0) + Math.max(0, Math.min(6, (g - 22) * 0.5)), (g - w.aim) * (0.6 + 0.3 * leap))) + (wild && down ? 7 : 0); // on a fast hill a fallen rider slides a long way: it keeps up
      const riding = !down && !asleep && w.angry < 0.55 && lost < 0.2; if (riding && g < 8) want = Math.min(want, w.rider + (g - 3 - 1.6 * kind) * 0.9); // never swallows someone who is riding it well
      if (sky && g < 6 && !asleep) want = Math.min(want, w.rider); // nor anyone it cannot reach
      want = a < 1.1 ? 0 : Math.min(want, 18 * (a - 1.1)); if (a < 4.6) want = Math.min(want, Math.max(0, w.rider + (g - 11) * 1.5));
      if (down && !w.wasDown && pz > terrain.finishZ * 0.78) w.fell++; w.wasDown = down; const near = small || asleep || w.fell > 1 || brakes && s.speed < 5 ? 0 : smooth(0.78, 0.82, pz / terrain.finishZ); w.mercy = near > 0 && !riding; home = near > 0.5; if (near) want = Math.min(want, want + (Math.max(0, w.rider + (g - HEELS) * 1.2) - want) * near); // the last stretch: it stays at the heels of whoever is slow or down, and lets them reach the party. One fall there is forgiven, a second is not, nor standing still, nor letting go of the keys
    } else want = 0;
    w.v += Math.max(-(home && g < HEELS ? 38 : going ? 11 : w.state === 'caught' ? 8 : 6.5) * dt, Math.min((a < 4 ? 18 : 12) * dt, want - w.v)); if (w.v < 0) w.v = 0; w.z += w.v * dt; if (w.z > terrain.finishZ + 5) w.v *= 0.9;
    const n = Math.floor(a / TAPE + 1e-6) + 1; while (data.tape.length < n * 3) data.tape.push(w.z, mid(w.z), w.v); if (!going) { if (w.v <= 0 && data.end === undefined) data.end = a; return ''; }
    // the fingers: told a second ahead, always on the side away from the line
    if (w.planned < plan.length && a > plan[w.planned] && a < life - 5 && g < 45 && !down) { const drift = s.v[0] - (mid(pz + 4) - mid(pz)) / 4 * s.v[2], at = w.lat + drift * 3.2, from = Math.abs(at) > 4 ? Math.sign(at) : terrain.height(mid(pz + 25) + 17, pz + 25) < terrain.height(mid(pz + 25) - 17, pz + 25) ? 1 : -1, half = 9, lat = from * (Math.max(6.5, Math.min(28, Math.max(at * from, w.lat * from) + 5.5)) + half); data.fingers.push({ t: a + 1.2, lat, half, far: Math.max(24, g) + 30 }); w.planned++; emit('tongue', { side: from, lat, in: 1.2 }); }
    const f = fingers(data, a, w.lat), g1 = data.fingers.at(-1), sunk = f > 1 && Math.abs(w.lat - g1.lat) < g1.half * 0.85 && g < f - 2 && g > -4 && s.p[1] - terrain.height(s.p[0], pz) < 1.2; if (sunk && !w.inFinger) { emit('grabbed', { side: Math.sign(w.lat) }); w.angry = 1; } w.inFinger = sunk; if (sunk && s.mode === 'ground') { const k = Math.exp(-0.75 * dt); s.v[0] *= k; s.v[1] *= k; s.v[2] *= k; }
    if (a > 3) w.close = Math.min(w.close, Math.max(0, g)); w.near = c01(1 - (g - 4) / 30) * smooth(1, 4, a); if (g < SURF && g > -3 && a > 4 && !down && !asleep && !w.mercy && Math.abs(w.lat) < w.half + 4) { w.surf += dt; w.risk += dt * (60 + 440 * c01((SURF - g) / (SURF - 3))); } if (down) { w.surf = 0; w.risk = 0; } // risk: what those seconds are worth, more the closer
    const lv = down ? 0 : g < 8 ? 3 : g < 15 ? 2 : g < 33 ? 1 : 0; if (lv > w.level && a > 3) { w.level = lv; w.levelAt = a; emit('chase', { level: lv }); } else if (lv < w.level && a > w.levelAt + 3) w.level = lv;
    const out = !asleep && Math.abs(w.lat) > w.half + 3; if (out && g < -8) { w.state = 'side'; return 'side'; } // it goes past
    if (g <= 0 && !out && a > 4 && (s.p[1] - terrain.height(s.p[0], pz) < 2.4 || g < -14)) { w.closing += dt; if (w.closing > (home ? 1.5 : 0.12)) { w.state = 'caught'; w.v = Math.max(w.v, 14); return 'caught'; } } else w.closing = 0;
    if (g > 0 && s.mode !== 'bail' && (a >= life || pz > terrain.finishZ - 40)) { w.state = 'out'; return 'line'; }
    return '';
  };
  w.landed = (air, clean) => { if (w.state === 'on' && clean && air > 0.9 && w.age > life - 5 && w.gap > 0) { w.state = 'out'; return 'jump'; } return ''; };
  const KEEP = Object.keys(w).filter((k) => typeof w[k] !== 'function' && k !== 'data'); w.save = () => { const o = { n: data.tape.length, m: data.fingers.length, end: data.end }; for (const k of KEEP) o[k] = w[k]; return o; }; w.load = (o) => { for (const k of KEEP) w[k] = o[k]; data.tape.length = o.n; data.fingers.length = o.m; if (o.end === undefined) delete data.end; };
  return w;
}
