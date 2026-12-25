// Who comes after you: the yeti and the snow goblins, as plain sums. No three.js here, so the ride, the tests and the picture (beasts.js) agree.
// Like the avalanche, each hunt writes its own tape into the event that starts it: everything drawn later is read back from there.
import { hash01 } from './rng.js';
import { c01, smooth, paceOf } from './slabpath.js';

export const TAPE = 0.05, WIND = 0.7, FLY = 0.72, ARM = 0.4; // seconds between two marks on the tape, crouching for a leap, in the leap, drawing back the arm
const HERE = { 'broken-stairs': 'yeti', 'needle-and-thread': 'goblins', 'the-undertaker': 'both' }; // until every mountain says it itself
export const chaserOf = (m) => (m ? (m.chaser !== undefined ? m.chaser : HERE[m.id] ?? null) : null);

// Who comes where. slabZ: the earliest place the avalanche may let go; all of this is over before it.
export function planHunts(who, { slabZ = Infinity, finishZ = 1400, dice = 0 } = {}) {
  if (!who) return []; const r = (k) => hash01(Math.round(dice * 53 + k * 977 + 5)), end = Math.min(slabZ - 65, finishZ - 220);
  if (who === 'both') { const a = 110 + 25 * r(1), half = a + (end - a) * 0.46; return [{ kind: 'goblins', z: a, life: 15, zEnd: half - 40 }, { kind: 'yeti', z: half, life: 17, zEnd: end }]; }
  return [{ kind: who, z: 165 + 80 * r(1), life: 25, zEnd: end }];
}
export const huntEvents = (rec, t = Infinity) => (rec?.events || []).filter((e) => e.type === 'chaser' && e.data?.kind && e.t <= t);
export function huntAt(rec, t) { const E = rec?.events; if (E) for (let i = E.length - 1; i >= 0; i--) if (E[i].type === 'chaser' && E[i].data?.kind && E[i].t <= t) return E[i]; return null; }

// ---- reading the tape ----
const at = (T, w, age, k, o) => { const n = T.length / w; if (!n) return 0; const q = Math.max(0, Math.min(n - 1, age / TAPE)), i = Math.min(n - 1, Math.floor(q)), j = Math.min(n - 1, i + 1); return T[i * w + k + (o || 0)] * (1 - q + i) + T[j * w + k + (o || 0)] * (q - i); };
export const Y = 5; // x, y, z, speed, stride
export function yetiAt(D, age, o) {
  const T = D.tape; o.age = age; o.x = at(T, Y, age, 0); o.y = at(T, Y, age, 1); o.z = at(T, Y, age, 2); o.speed = at(T, Y, age, 3); o.stride = at(T, Y, age, 4);
  const a = age - 0.12, b = Math.min(age + 0.12, (T.length / Y - 1) * TAPE), dx = at(T, Y, b, 0) - at(T, Y, a, 0), dz = at(T, Y, b, 2) - at(T, Y, a, 2), dy = at(T, Y, b, 1) - at(T, Y, a, 1), h = Math.hypot(dx, dz); o.head = h > 0.25 ? Math.atan2(dx, dz) : D.face || 0; o.climb = h > 0.25 ? dy / h : 0;
  o.act = null; for (const q of D.acts) if (q.t <= age) o.act = q; return o; // the last thing it began to do
}
export const G = 5; // x, y, z, speed, lean, for each goblin in turn
export function goblinAt(D, i, age, o) {
  const T = D.tape, w = G * D.n, k = i * G; o.x = at(T, w, age, 0, k); o.y = at(T, w, age, 1, k); o.z = at(T, w, age, 2, k); o.speed = at(T, w, age, 3, k); o.lean = at(T, w, age, 4, k);
  const last = (T.length / w - 1) * TAPE, a = Math.min(age, last) - 0.12, b = Math.min(age + 0.12, last), dx = at(T, w, b, 0, k) - at(T, w, a, 0, k), dz = at(T, w, b, 2, k) - at(T, w, a, 2, k), dy = at(T, w, b, 1, k) - at(T, w, a, 1, k), h = Math.hypot(dx, dz); o.head = h > 0.12 ? Math.atan2(dx, dz) : 0; o.climb = h > 0.12 ? dy / h : 0;
  o.out = null; for (const q of D.falls) if (q.i === i && q.t <= age) o.out = q; o.ball = null; for (const q of D.balls) if (q.i === i && age > q.t - ARM && age < q.t + 0.5) o.ball = q; o.laugh = 0; for (const q of D.laughs) if (q.i === i && age > q.t && age < q.t + 1.1) o.laugh = Math.sin(Math.PI * (age - q.t) / 1.1); return o;
}
export function ballAt(b, age, p) { const a = age - b.t; if (b.x === undefined || a < 0 || a > b.fly) return false; p[0] = b.x + b.vx * a; p[1] = b.y + b.vy * a - 4.905 * a * a; p[2] = b.z + b.vz * a; return true; }

// ---- what both hunts know about the rider ----
function rider(terrain, s, C) {
  const pace = paceOf(terrain, s.snow, C, Math.max(0, s.p[2] - 60)), o = { P: 15, share: 1, lost: 0, angry: 0, doze: 0, v: Math.max(6, s.v[2]), vx: s.v[0], push: 0, wasV: s.v[2] };
  o.look = (dt, s, inp, idle, gap) => {
    const down = s.mode === 'bail', brakes = s.mode === 'ground' && (inp.brake || s.skid > 0.5); o.v += (s.v[2] - o.v) * Math.min(1, dt / 0.3); o.vx += (s.v[0] - o.vx) * Math.min(1, dt / 0.3); o.push += ((s.v[2] - o.wasV) / dt - o.push) * Math.min(1, dt / 0.4); o.wasV = s.v[2];
    o.P = pace(s.p[2]); const par = Math.min(o.P * 1.03, Math.pow(o.P, 0.25) * Math.pow(17.2, 0.75)); o.share = o.v / par; o.doze = c01((idle - 3.5) / 2.5);
    o.lost = Math.max(0, 0.62 + 0.10 * c01(18.4 - o.P) - o.share) * (o.push > 1 && !brakes ? 0.4 : 1); o.angry = c01(o.angry + (down ? 1.5 : brakes ? (gap < 8 ? 0.8 : 0.35) : o.share < 0.42 && o.push < 1 ? 0.6 : -0.4) * dt); o.down = down;
  }; return o;
}
// Something heavy over the ground: it stays on it, or drops when the hill falls away faster than it can fall. Returns how hard it came down, or 0.
function fallTo(q, ground, dt, g = 9.81) {
  const lean = Math.max(-26, Math.min(8, (ground - (q.g ?? ground)) / dt)), was = q.air; q.g = ground; // lean: how fast the ground itself goes down under it
  if (!was) { if (lean < q.vy - g * dt - 3) q.air = true; else { q.vy = lean; q.y = ground; return 0; } }
  q.vy -= g * dt; q.y += q.vy * dt; if (q.y > ground) return 0; const hit = lean - q.vy; q.y = ground; q.air = false; q.vy = lean; return was ? Math.max(0, hit) : 0;
}
const dodge = (terrain, x, z, v, r) => { for (const d of [0.25, 0.5, 0.8]) { const q = terrain.hitTree(x, -1e6, z + 1 + v * d, r); if (q) return (x >= q.x ? 1 : -1) * (1.3 - d); } return 0; };
const mix = (a, b, k) => a + (b - a) * k, keep = (w, skip) => Object.keys(w).filter((k) => typeof w[k] !== 'function' && !skip.includes(k));

// ---- the yeti ----
export function makeYeti(terrain, s, C, { seed = 0, life = 25, zEnd = Infinity } = {}) {
  const r = (k) => hash01(Math.round(seed * 97 + k * 1319 + 23)), R = rider(terrain, s, C), H = terrain.rim || terrain.height, back = 19, z0 = Math.max(3, s.p[2] - back); let best = null; // where it has been lying: a drift beside the track, clear of trunks
  for (let k = 0; k < 14; k++) { const side = (k + (r(1) > 0.5 ? 1 : 0)) % 2 ? 1 : -1, x = s.p[0] + side * (4.5 + 0.6 * k + 3 * r(30 + k)), z = z0 + 5 * r(60 + k), v = (terrain.hitTree(x, -1e6, z, 2.6) ? -9 : 0) - (terrain.hole?.(x, z) ? 9 : 0) - k * 0.1; if (!best || v > best.v) best = { x, z, v }; }
  const data = { kind: 'yeti', x: best.x, z: best.z, y: H(best.x, best.z), face: Math.atan2(s.p[0] - best.x, s.p[2] - best.z), tape: [], acts: [{ t: 0, what: 'burst' }] };
  const w = { data, kind: 'yeti', age: 0, x: best.x, z: best.z, y: data.y, vx: 0, vy: 0, v: 0, air: false, stride: 0, gap: back, near: 0, close: 99, state: 'on', side: r(2) > 0.5 ? 1 : -1, leap: null, leaps: 0, rest: 5.2 + 1.5 * r(3), far: 0, touch: 0, dodged: 0, roars: 0, quitAt: 0, how: 'leap' };
  const H0 = Object.keys(R).filter((k) => typeof R[k] !== 'function');
  w.note = (what) => { R.angry = Math.min(1, R.angry + ({ sketchy: 0.7, bail: 1, slash: 0.1 }[what] || 0)); };
  const act = (what, more) => { const q = { t: w.age, what, ...more }; data.acts.push(q); return q; };
  const stop = (state, what) => { w.state = state; w.leap = null; w.quitAt = w.age; act(what); };
  w.quit = () => { if (w.state === 'on') stop('out', 'quit'); };
  w.step = (dt, s, inp, emit, idle = 0) => { // returns 'caught', a way of getting out of it, or ''
    w.age += dt; const a = w.age, going = w.state === 'on', px = s.p[0], pz = s.p[2]; let got = ''; R.look(dt, s, inp, idle, w.gap);
    if (!going) { w.v = Math.max(0, w.v - (w.state === 'caught' ? 15 : 10) * dt); w.vx *= Math.exp(-3 * dt); }
    const L = w.leap, asleep = R.doze >= 1;
    if (going && L?.fly) { // in the leap: nothing changes its mind any more
      const u = Math.min(1, (a - L.t1) / FLY); w.x = L.x0 + (L.x1 - L.x0) * u; w.z = L.z0 + (L.z1 - L.z0) * u; w.v = (L.z1 - L.z0) / FLY; const g = H(w.x, w.z); w.y = Math.max(g, L.y0 + (L.y1 - L.y0) * u + 4 * L.high * u * (1 - u)); w.air = u < 1;
      const up = s.p[1] - terrain.height(px, pz); if (u > 0.55 && Math.abs(px - w.x) < 1.3 && pz - w.z < 3.5 && pz - w.z > -0.6 && up < 0.2) { L.q.hit = true; got = 'caught'; }
      else if (u >= 1) { L.q.miss = a; w.leap = null; w.dodged++; w.rest = a + 4.2 + 2.4 * r(40 + w.leaps); w.v *= 0.5; w.vy = 0; w.air = false; w.side = -w.side; emit('stomp', { gap: w.gap, power: 1, side: Math.sign(w.x - px) }); emit('dodged', { by: 'yeti', jumped: up > 0.2 }); }
    } else {
      if (going) {
        if (L && a >= L.t0 + WIND) { // off the ground, at where he will be
          const vz = Math.min((pz + R.v * FLY - 2 - w.z) / FLY, Math.max(R.P * 0.98, R.v) + 2.6 + 4.6 * R.angry), z1 = w.z + vz * FLY, x1 = w.x + Math.max(-7, Math.min(7, px + L.vx * FLY - w.x)); L.fly = true; L.t1 = a; L.x0 = w.x; L.y0 = w.y; L.z0 = w.z; L.x1 = x1; L.z1 = z1; L.y1 = H(x1, z1); L.high = 1.25 + Math.max(0, H((w.x + x1) / 2, (w.z + z1) / 2) - (w.y + L.y1) / 2); L.q.fly = a;
        }
        const now = Math.min(R.v, s.v[2]), soon = a > w.rest, wish = 12.5 + 2.2 * Math.sin(a * 0.9 + 6.3 * r(4)) + 1.0 * Math.sin(a * 2.3 + 6.3 * r(5)); // how far behind it likes to be, until it is time
        let aim = soon ? 5.0 : wish; aim -= 26 * R.lost + 12 * R.angry; aim += (-6 - aim) * R.doze;
        let want = Math.max(R.v, R.P * (R.down || asleep ? 0.9 : 0.5 + 0.3 * R.angry)) + Math.max(-7, Math.min(5 + 3 * R.angry + (asleep ? 2 : 0) + Math.max(0, Math.min(6, (w.gap - 15) * 0.6)), (w.gap - aim) * 0.75)); want = Math.min(want, Math.max(R.P, 12) * 1.2 + 5.5 + 3 * R.angry); // a rider who is really flying leaves it behind
        const riding = !R.down && !asleep && R.angry < 0.5 && R.lost < 0.2; if (riding && w.gap < 6.5) want = Math.min(want, now + (w.gap - 4.6) * 1.6); if (w.gap < 6) want = Math.min(want, Math.max(-7, now + (w.gap - 2.2) * 1.8)); // never runs past: it turns round
        if (a < 0.45) want = 0; w.v += Math.max(-(w.gap < 5 ? 24 : 14) * dt, Math.min((a < 4 ? 27 : 13) * dt, want - w.v)); 
        const beside = w.side * 3.3 * smooth(15, 7, w.gap) * (L || R.down || R.angry > 0.5 ? 0 : 1), to = px + R.vx * 0.25 + beside - w.x, vx = Math.max(-0.5 * Math.abs(w.v) - 5, Math.min(0.5 * Math.abs(w.v) + 5, to * 1.9 + R.vx * 0.6)) + 9 * dodge(terrain, w.x, w.z, w.v, 1.5); w.vx += Math.max(-26 * dt, Math.min(26 * dt, vx - w.vx));
        if (!L && a > 4.2 && s.mode === 'ground' && w.gap < 8 && w.gap > 1.5 && Math.abs(px - w.x) < 6 && (soon || R.angry > 0.35 && a > w.rest - 2)) { w.leap = { t0: a, vx: R.vx, q: act('leap') }; w.leaps++; emit('roar', { gap: w.gap, side: Math.sign(w.x - px), leap: true, in: WIND }); }
      }
      w.x += w.vx * dt; w.z += w.v * dt; const hit = fallTo(w, H(w.x, w.z), dt, 15); if (hit > 5.5 && going) { act('land', { hard: hit }); if (w.gap < 40) emit('stomp', { gap: w.gap, power: Math.min(1, hit / 14), side: Math.sign(w.x - px) }); }
      const was = Math.floor(w.stride); if (!w.air) w.stride += Math.hypot(w.v, w.vx) * dt / (2.4 + 0.30 * Math.hypot(w.v, w.vx)); if (going && Math.floor(w.stride) > was && w.gap < 24 && w.v > 3) emit('stomp', { gap: w.gap, power: 0.35 + 0.4 * c01(1 - w.gap / 24), side: Math.sign(w.x - px) });
    }
    w.gap = pz - w.z; if (going) {
      if (a > 3) w.close = Math.min(w.close, Math.max(0, w.gap)); w.near = c01(1 - (w.gap - 3) / 22) * smooth(1, 3.5, a);
      if (a > 1.5 && w.roars === 0) { w.roars = 1; emit('roar', { gap: w.gap, side: Math.sign(w.x - px) }); } if (w.roars < 9 && a > 9 * w.roars + 2 && !w.leap) { w.roars++; emit('roar', { gap: w.gap, side: Math.sign(w.x - px) }); }
      if (!got && w.gap < 3.2 && w.gap > -3 && Math.abs(px - w.x) < 2.6 && a > 3 && s.p[1] - terrain.height(px, pz) < 2 && (!w.leap?.fly)) { w.touch += dt * (R.down || asleep ? 1 : c01(0.15 + R.angry + 4 * R.lost)); if (w.touch > 0.5) { got = 'caught'; w.how = 'touch'; } } else if (!w.leap?.fly) w.touch = 0;
      if (got === 'caught') { if (!w.leap) act('leap', { hit: true, fly: a, short: true }); stop('caught', 'swat'); w.near = 1; }
      else if (s.mode !== 'bail' && s.mode !== 'done') { w.far = w.gap > 34 && a > 6 ? w.far + dt : 0; if (w.far > 1.2) got = 'speed'; else if (a >= life || pz > zEnd) got = w.leap ? '' : 'time'; if (got) stop('out', 'quit'); }
    }
    mark(a); return got;
  };
  const mark = (a) => { const n = Math.floor(a / TAPE + 1e-6) + 1; if (data.end !== undefined) return; while (data.tape.length < n * Y) data.tape.push(w.x, w.y, w.z, w.v, w.stride); if (w.state !== 'on' && w.v <= 0 && a > w.quitAt + 6) data.end = a; };
  w.landed = (air, clean) => { if (w.state === 'on' && clean && air > 1.9 && w.age > 11 && w.gap > 4 && !w.leap?.fly) { stop('out', 'quit'); return 'air'; } return ''; };
  w.scare = () => 0; const K = keep(w, ['data', 'leap']);
  w.save = () => { const o = { n: data.tape.length, m: data.acts.length, end: data.end, leap: w.leap && { ...w.leap }, q: data.acts.map((q) => ({ ...q })), R: {} }; for (const k of K) o[k] = w[k]; for (const k of H0) o.R[k] = R[k]; return o; };
  w.load = (o) => { for (const k of K) w[k] = o[k]; for (const k of H0) R[k] = o.R[k]; data.tape.length = o.n; data.acts.length = 0; for (const q of o.q) data.acts.push({ ...q }); w.leap = o.leap && { ...o.leap }; if (w.leap) w.leap.q = data.acts.findLast((q) => q.what === 'leap'); if (o.end === undefined) delete data.end; };
  return w;
}

// ---- the goblins ----
export function makeGoblins(terrain, s, C, { seed = 0, life = 25, zEnd = Infinity } = {}) {
  const r = (k) => hash01(Math.round(seed * 89 + k * 1123 + 41)), R = rider(terrain, s, C), H = terrain.rim || terrain.height, n = 6 + Math.floor(r(1) * 3.99), data = { kind: 'goblins', n, seed: Math.floor(r(2) * 9999), x: s.p[0], z: s.p[2] - 22, tape: [], falls: [], balls: [], laughs: [] };
  const pack = Array.from({ length: n }, (_, i) => { const side = i % 2 ? 1 : -1; let x = s.p[0] + side * (5 + 1.7 * i), z = Math.max(3, s.p[2] - 13 - 1.7 * i - 3 * r(10 + i)); for (let k = 0; k < 6 && terrain.hitTree(x, -1e6, z, 1); k++) x += side * 1.3; return { x, z, y: H(x, z) - 0.9, vx: -side * (3 + 1.0 * i), vy: 4 + 2 * r(20 + i), v: Math.max(8, s.v[2] * 1.02), air: true, lean: 0, out: false, wait: 0.12 * i, clumsy: r(30 + i) < 0.42, lat: side * (1.4 + 0.95 * Math.floor(i / 2) + 0.5 * r(40 + i)), back: 4.6 + 1.55 * i + 1.2 * r(50 + i), w: 0.9 + 0.8 * r(60 + i), ph: 6.3 * r(70 + i), aim: 0, throwAt: 3.5 + 1.5 * i + 2 * r(80 + i), quit: 0 }; });
  const w = { data, kind: 'goblins', age: 0, gap: 22, near: 0, close: 99, state: 'on', far: 0, hold: 0, left: n, knocked: 0, laughAt: 1.4, crashAt: 0, throws: 0, dodged: 0, quitAt: 0, x: s.p[0] }, H0 = Object.keys(R).filter((k) => typeof R[k] !== 'function');
  w.note = (what) => { R.angry = Math.min(1, R.angry + ({ sketchy: 0.6, bail: 1 }[what] || 0)); };
  const drop = (g, i, how) => { g.out = true; w.left--; if (!g.air) { g.vy = 2.5 + 0.12 * g.v; g.air = true; } g.vx += (r(90 + i) - 0.5) * 7; g.v *= how === 'tree' ? 0.15 : 0.75; data.falls.push({ i, t: w.age, how }); };
  const end = (state) => { w.state = state; w.quitAt = w.age; pack.forEach((g, i) => { g.quit = w.age + 0.25 * i * r(100 + i); }); };
  w.quit = () => { if (w.state === 'on') end('out'); };
  // A big landing or a wall of snow in their faces: the nearest go down. Returns how many.
  w.scare = (most, reach, px, pz, how = 'trick') => { if (w.state !== 'on') return 0; const near = pack.map((g, i) => [Math.hypot(g.x - px, g.z - pz), g, i]).filter((q) => !q[1].out && q[0] < reach).sort((a, b) => a[0] - b[0]).slice(0, most); for (const [, g, i] of near) drop(g, i, how); w.knocked += near.length; return near.length; };
  w.step = (dt, s, inp, emit, idle = 0) => {
    w.age += dt; const a = w.age, going = w.state === 'on', px = s.p[0], pz = s.p[2]; let got = ''; R.look(dt, s, inp, idle, w.gap); const slow = c01(R.angry + 2.6 * R.lost + R.doze), up = s.p[1] - terrain.height(px, pz); let least = 99, close = 0;
    for (let i = 0; i < n; i++) {
      const g = pack[i]; if (a < g.wait) continue; const gap = pz - g.z, may = a > 4 && a - w.crashAt > 5 && w.left > 3; // only one in a while comes to grief by itself
      if (g.out) { if (g.air) { const k = Math.exp(-0.5 * dt); g.v *= k; g.vx *= k; } else { const k = Math.exp(-2.2 * dt); g.v = Math.max(0, g.v * k - 1.5 * dt); g.vx *= k; } g.lean *= Math.exp(-4 * dt); }
      else if (!going && a > g.quit) { const near = w.state === 'caught' && gap > 1.6; g.v = Math.max(near ? Math.min(6, gap * 1.4) : 0, g.v - (w.state === 'caught' ? 11 : 6) * dt); const tx = w.state === 'caught' ? (px + Math.sin(i * 2.4) * 1.7 - g.x) * 1.5 : (i % 2 ? 4 : -4) * c01(g.v / 6); g.vx += (Math.max(-5, Math.min(5, tx)) - g.vx) * Math.min(1, 4 * dt); }
      else {
        const bold = i < 3 && a > 4 ? smooth(0.25, 0.85, Math.sin(a * 0.75 + i * 2.1)) : 0; // now and then one of the first three comes right up beside him to pull a face
        const back = (mix(g.back + 1.3 * Math.sin(a * g.w + g.ph), -0.6, bold)) * (1 - slow) + (0.4 * (i % 3) - 0.4) * slow, lat = mix(g.lat + 1.9 * Math.sin(a * g.w * 1.35 + g.ph * 2), Math.sign(g.lat) * 3.5, bold) * (1 - slow) + (i % 2 ? 1 : -1) * (0.9 + 0.25 * (i >> 1)) * slow;
        const now = Math.min(R.v, s.v[2]); let want = Math.min(Math.max(R.v, R.P * (0.45 + 0.35 * slow)), now + Math.max(0, gap) * 0.9) + Math.max(-6, Math.min(4.5 + 3.5 * slow + Math.max(0, Math.min(6, (gap - 13) * 0.5)), (gap - back) * 0.9)); want = Math.min(want, Math.max(R.P, 11) * 1.18 + 4.5 + 3 * slow); if (slow < 0.35 && gap < 4 && !bold) want = Math.min(want, Math.min(R.v, s.v[2]) + (gap - 3.4) * 1.5); 
        let tree = dodge(terrain, g.x, g.z, g.v, g.clumsy ? 0.1 : 0.85), vx = (px + R.vx * 0.2 + lat - g.x) * 1.8 + R.vx * 0.5 + tree * 8; for (const o of pack) if (o !== g && !o.out && Math.abs(o.z - g.z) < 1.7 && Math.abs(o.x - g.x) < 1.15) vx += (g.x > o.x || g.x === o.x && g.ph > o.ph ? 3 : -3);
        vx = Math.max(-0.5 * Math.abs(g.v) - 4.5, Math.min(0.5 * Math.abs(g.v) + 4.5, vx)); if (gap < 5) want = Math.min(want, Math.max(-4, now + (gap + 0.6) * 1.6)); if (!g.air || gap < 3) g.v += Math.max(-(gap < 6 ? 24 : 10) * dt, Math.min(13 * dt, want - g.v)); const ax = Math.max(-17, Math.min(17, (vx - g.vx) * 6)); if (!g.air) g.vx += ax * dt; g.lean += (Math.max(-1, Math.min(1, ax / 13)) - g.lean) * Math.min(1, 7 * dt);
        least = Math.min(least, Math.max(0, gap)); if (Math.abs(gap) < 2.6 && Math.abs(px - g.x) < 2.3) close++;
        const q = a > 2.5 && terrain.hitTree(g.x, g.y, g.z, 0); if (q && !may) { const e = g.x >= q.x ? 1 : -1; g.x += e * 3 * dt; g.vx = Math.max(Math.abs(g.vx), 2) * e; } else if (q) { drop(g, i, 'tree'); w.crashAt = a; if (gap < 26 && going) { w.knocked++; emit('knocked', { i, how: 'tree', gap, side: Math.sign(g.x - px) }); } }
        // a snowball: the arm goes back, and it leaves for where the rider will be if he does nothing
        if (going && a > g.throwAt && gap > 3.5 && gap < 22 && !s.sig && s.mode !== 'bail' && !data.balls.some((b) => a - b.t < 0.9)) { data.balls.push({ i, t: a + ARM }); g.throwAt = a + 5.5 + 4.5 * r(200 + w.throws); w.throws++; }
      }
      g.x += g.vx * dt; g.z += g.v * dt; const hard = fallTo(g, H(g.x, g.z), dt, 9.81); if (hard > 6 && may && !g.out && going && g.clumsy) { drop(g, i, 'jump'); w.crashAt = a; if (gap < 26) { w.knocked++; emit('knocked', { i, how: 'jump', gap, side: Math.sign(g.x - px) }); } } else if (hard > 3.5 && g.out) { g.vy += hard * 0.35; g.y += 0.02; g.air = true; }
    }
    for (const b of data.balls) {
      if (b.x === undefined && a >= b.t) { const g = pack[b.i], T = Math.max(0.42, Math.min(0.9, 0.24 + (pz - g.z) / 26)); if (g.out || !going) { b.x = 0; b.fly = -1; b.done = true; continue; } const k = 300 + b.i * 7 + Math.round(b.t * 10), tx = px + R.vx * T + (r(k) - 0.5) * 1.5, tz = pz + R.v * T + (r(k + 1) - 0.5) * 1.2, ty = s.p[1] + s.v[1] * T * (s.mode === 'air' ? 1 : 0.9) + 0.9; b.x = g.x; b.y = g.y + 1.15; b.z = g.z; b.fly = T; b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; b.vy = (ty - b.y) / T + 4.905 * T; }
      else if (!b.done && b.fly && a >= b.t + b.fly) { b.done = true; const p = [0, 0, 0]; ballAt(b, b.t + b.fly, p); const d = Math.hypot(p[0] - px, p[2] - pz), hit = d < 0.95 && Math.abs(p[1] - s.p[1] - 0.8) < 1.5 && s.mode !== 'bail' && s.mode !== 'done'; b.hit = hit; if (hit) { const k = s.mode === 'ground' ? 0.84 : 0.94; s.v[0] *= k; s.v[1] *= k; s.v[2] *= k; w.hitAt = a; } if (hit || d < 4) emit('snowball', { hit, side: Math.sign(p[0] - px), d }); if (!hit) w.dodged++; }
    }
    { const T = Math.floor(a / TAPE + 1e-6) + 1; if (data.end === undefined) while (data.tape.length < T * n * G) for (const g of pack) data.tape.push(g.x, g.y, g.z, a < g.wait ? 0 : g.v, g.lean); }
    if (!going) { if (data.end === undefined && a > w.quitAt + 5) data.end = a; return ''; }
    w.gap = Math.min(60, least); if (a > 3) w.close = Math.min(w.close, w.gap); w.near = w.left ? c01(1 - (w.gap - 2) / 18) * smooth(1, 3, a) : 0;
    if (a > w.laughAt) { const c = pack.map((g, i) => i).filter((i) => !pack[i].out); w.laughAt = a + 2.2 + 2.3 * r(400 + data.laughs.length); if (c.length) { const i = c[Math.floor(r(500 + data.laughs.length) * c.length)]; data.laughs.push({ i, t: a }); emit('cackle', { gap: pz - pack[i].z, side: Math.sign(pack[i].x - px), n: c.length }); } }
    // two of them on you while you are slow, and they pull you down
    if (close && slow > 0.3 && up < 1.2 && s.mode === 'ground') { const k = Math.exp(-0.22 * Math.min(4, close) * dt); s.v[0] *= k; s.v[1] *= k; s.v[2] *= k; } w.hold = Math.max(0, w.hold + (close >= 2 && up < 1.2 && a > 3 && (slow > 0.22 || R.down) ? close * 0.5 * Math.min(1, 0.4 + slow) : -0.9) * dt);
    if (w.hold > (R.down ? 0.45 : 0.7)) { end('caught'); w.near = 1; return 'caught'; } if (!w.left) { end('out'); return 'scattered'; }
    if (s.mode === 'bail' || s.mode === 'done') return ''; w.far = w.gap > 32 && a > 6 ? w.far + dt : 0; if (w.far > 1.2) { end('out'); return 'speed'; } if (a >= life || pz > zEnd) { end('out'); return 'time'; } return '';
  };
  w.landed = () => ''; const K = keep(w, ['data']);
  w.save = () => { const o = { n: data.tape.length, end: data.end, pack: pack.map((g) => ({ ...g })), falls: data.falls.length, balls: data.balls.map((b) => ({ ...b })), laughs: data.laughs.length, R: {} }; for (const k of K) o[k] = w[k]; for (const k of H0) o.R[k] = R[k]; return o; };
  w.load = (o) => { for (const k of K) w[k] = o[k]; for (const k of H0) R[k] = o.R[k]; pack.forEach((g, i) => Object.assign(g, o.pack[i])); data.tape.length = o.n; data.falls.length = o.falls; data.laughs.length = o.laughs; data.balls.splice(0, 1e9, ...o.balls.map((b) => ({ ...b }))); if (o.end === undefined) delete data.end; };
  return w;
}
export const makeHunt = (terrain, s, C, plan, seed) => (plan.kind === 'yeti' ? makeYeti : makeGoblins)(terrain, s, C, { ...plan, seed });
