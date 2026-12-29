// Who comes after you: the crew on their boards, and up in the backcountry the yeti, as plain sums. No three.js here, so the ride, the tests and the picture (crew.js, beasts.js) agree.
// Like the avalanche, each hunt writes its own tape into the event that starts it: everything drawn later is read back from there.
import { EXACT as Math } from './exact.js';
import { hash01 } from './rng.js';
import { c01, smooth, paceOf } from './slabpath.js';

export const TAPE = 0.05, WIND = 0.7, FLY = 0.72, REACH = 1.15; // seconds between two marks on the tape, crouching for a leap, in the leap, and from the hand going out to the tag
// Only the backcountry has a yeti. Older books and days still say goblins: those are the crew now.
export const chaserOf = (m) => { const c = m?.chaser ?? null; if (!c) return null; if (c === 'yeti') return m.daily && m.kind !== 'alaska' ? 'crew' : 'yeti'; return 'crew'; };

// Who comes where. slabZ: the earliest place the avalanche may let go; all of this is over before it. yeti: this is where it lives; about one ride in three it is out.
export function planHunts(who, { slabZ = Infinity, finishZ = 1400, dice = 0, yeti = false } = {}) {
  if (!who) return []; const r = (k) => hash01(Math.round(dice * 53 + k * 977 + 5)), end = Math.min(slabZ - 65, finishZ - 220), z = 165 + 80 * r(1);
  if (who === 'yeti') return [{ kind: 'yeti', z, life: 25, zEnd: end }];
  const half = z + (end - z) * 0.46; if (yeti && r(2) < 0.34) return [{ kind: 'crew', z: 120 + 20 * r(1), life: 15, zEnd: half - 40 }, { kind: 'yeti', z: half, life: 17, zEnd: end }];
  return end - z > 640 ? [{ kind: 'crew', z, life: 22, zEnd: z + 420 }, { kind: 'crew', z: Math.min(z + 610 + 50 * r(3), end - 190), life: 20, zEnd: end }] : [{ kind: 'crew', z, life: 24, zEnd: end }]; // on a hill with no slide they come back for more
}
export const huntEvents = (rec, t = Infinity) => (rec?.events || []).filter((e) => e.type === 'chaser' && e.data?.kind && e.t <= t);
export function huntAt(rec, t) { const E = rec?.events; if (E) for (let i = E.length - 1; i >= 0; i--) if (E[i].type === 'chaser' && E[i].data?.kind && E[i].t <= t) return E[i]; return null; }

// ---- reading the tape ----
// Past the last mark, while the tape is still being written, everyone goes on the way they were going.
const at = (T, w, age, k, o) => { const n = T.length / w; if (!n) return 0; const u = age / TAPE; if (u > n - 1 && n > 1) { const z = (n - 1) * w + k + (o || 0), b = T[z]; return b + (b - T[z - w]) * Math.min(1, u - n + 1); } const q = Math.max(0, Math.min(n - 1, u)), i = Math.min(n - 1, Math.floor(q)), j = Math.min(n - 1, i + 1); return T[i * w + k + (o || 0)] * (1 - q + i) + T[j * w + k + (o || 0)] * (q - i); };
export const Y = 5; // x, y, z, speed, stride
export function yetiAt(D, age, o) {
  const T = D.tape; o.age = age; o.x = at(T, Y, age, 0); o.y = at(T, Y, age, 1); o.z = at(T, Y, age, 2); o.speed = at(T, Y, age, 3); o.stride = at(T, Y, age, 4);
  const a = age - 0.12, b = Math.min(age + 0.12, (T.length / Y - 1) * TAPE), dx = at(T, Y, b, 0) - at(T, Y, a, 0), dz = at(T, Y, b, 2) - at(T, Y, a, 2), dy = at(T, Y, b, 1) - at(T, Y, a, 1), h = Math.hypot(dx, dz); o.head = h > 0.25 ? Math.atan2(dx, dz) : D.face || 0; o.climb = h > 0.25 ? dy / h : 0;
  o.act = null; for (const q of D.acts) if (q.t <= age) o.act = q; return o; // the last thing it began to do
}
export const G = 5; // x, y, z, speed, lean, for each of the crew in turn
export function mateAt(D, i, age, o) {
  const T = D.tape, w = G * D.n, k = i * G, last = Math.max(0, (T.length / w - 1) * TAPE); o.x = at(T, w, age, 0, k); o.y = at(T, w, age, 1, k); o.z = at(T, w, age, 2, k); o.speed = at(T, w, age, 3, k); o.lean = at(T, w, age, 4, k);
  let a = Math.min(age, last) - 0.12, b = Math.min(age + 0.12, last), dx = 0, dz = 0, dy = 0, h = 0; for (let n = 0; n < 40; n++, a -= 0.1) { dx = at(T, w, b, 0, k) - at(T, w, a, 0, k); dz = at(T, w, b, 2, k) - at(T, w, a, 2, k); dy = at(T, w, b, 1, k) - at(T, w, a, 1, k); h = Math.hypot(dx, dz); if (h > 0.12 || a <= 0) break; } o.head = h > 0.02 ? Math.atan2(dx, dz) : 0; o.climb = h > 0.12 ? dy / h : 0; // standing still she faces the way she came
  o.out = null; for (const q of D.falls) if (q.i === i && q.t <= age) o.out = q; o.reach = null; for (const q of D.reaches) if (q.i === i && age >= q.t && age < q.t + REACH + 0.5) o.reach = q; o.laugh = 0; for (const q of D.laughs) if (q.i === i && age > q.t && age < q.t + 1.6) o.laugh = Math.sin(Math.PI * (age - q.t) / 1.6); return o;
}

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
  w.ease = () => { w.leap = null; w.touch = 0; w.rest = Math.max(w.rest, w.age + 4.5); R.angry = R.doze = 0; };
  w.scare = () => 0; const K = keep(w, ['data', 'leap']);
  w.save = () => { const o = { n: data.tape.length, m: data.acts.length, end: data.end, leap: w.leap && { ...w.leap }, q: data.acts.map((q) => ({ ...q })), R: {} }; for (const k of K) o[k] = w[k]; for (const k of H0) o.R[k] = R[k]; return o; };
  w.load = (o) => { for (const k of K) w[k] = o[k]; for (const k of H0) R[k] = o.R[k]; data.tape.length = o.n; data.acts.length = 0; for (const q of o.q) data.acts.push({ ...q }); w.leap = o.leap && { ...o.leap }; if (w.leap) w.leap.q = data.acts.findLast((q) => q.what === 'leap'); if (o.end === undefined) delete data.end; };
  return w;
}

// ---- the crew ----
// Two to four riders out for fun. Each has a habit of her own, and one at a time draws level, reaches out and tries to tag. Ride well and she comes up short; dawdle, brake or fall and she does not.
export const HABITS = ['cut', 'jump', 'draft', 'weave']; // cuts the corner; jumps when you jump; sits in your track; swings wide and throws snow
export function makeMates(terrain, s, C, { seed = 0, life = 24, zEnd = Infinity, gentle = false } = {}) { // gentle: for new riders. Two of them, a longer warning, and a tag costs speed, not a fall
  const r = (k) => hash01(Math.round(seed * 89 + k * 1123 + 41)), R = rider(terrain, s, C), H = terrain.rim || terrain.height, line = terrain.lineX || (() => s.p[0]), n = gentle ? 2 : 2 + Math.floor(r(1) * 2.99), deal = (k0) => [0, 1, 2, 3].map((v, i) => [r(k0 + i), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
  const quick = !!terrain.mountain?.quick, wild = quick && !terrain.mountain.park; // on a fast hill a small slip is already many metres: they forgive a little more of it
  const data = { kind: 'crew', n, seed: Math.floor(r(2) * 9999), who: deal(110).slice(0, n), habit: deal(120).slice(0, n).map((v) => HABITS[v]), x: s.p[0], z: s.p[2] - 16, tape: [], falls: [], reaches: [], laughs: [] }, first = r(3) > 0.5 ? 1 : -1;
  const pack = Array.from({ length: n }, (_, i) => { const side = i % 2 ? -first : first; let x = s.p[0] + side * (8 + 2.2 * i), z = Math.max(3, s.p[2] - 11 - 2.4 * i - 2 * r(10 + i)); for (let k = 0; k < 9 && (terrain.hitTree(x, -1e6, z, 1.2) || terrain.hole?.(x, z)); k++) x += side * 1.5; return { x, z, y: H(x, z), vx: -side * 1.5, vy: 0, v: Math.max(7, s.v[2] * 1.05), air: false, lean: 0, out: false, how: '', side, back: 3.4 + 1.7 * i + r(50 + i), w: 0.9 + 0.5 * r(60 + i), ph: 6.3 * r(70 + i), quit: 0, hopAt: 0, jumped: false }; });
  const w = { data, kind: 'crew', age: 0, gap: 16, near: 0, close: 99, state: 'on', far: 0, left: n, knocked: 0, laughAt: 1.2, dodged: 0, shook: -9, quitAt: 0, x: s.p[0], turn: -1, turnAt: gentle ? 5.5 : 3.2, tries: 0, gentle, reach: null, level: 0, slow: 0, was: s.mode, how: 'tag' }, H0 = Object.keys(R).filter((k) => typeof R[k] !== 'function'), trail = []; // trail: where he has been, one place a metre
  const sofas = (terrain.scenes || []).filter((q) => /sofa|cheer|mushrooms/.test(q.type)), gates = (terrain.scenes || []).filter((q) => q.type === 'champagne'), bars = terrain.rails || [], laugh = (i, emit, px, pz) => { data.laughs.push({ i, t: w.age }); emit('cackle', { gap: pz - pack[i].z, side: Math.sign(pack[i].x - px), n: w.left }); };
  w.note = (what) => { R.angry = Math.min(1, R.angry + ({ sketchy: 0.45, bail: 1 }[what] || 0)); };
  const drop = (g, i, how) => { g.out = true; g.how = how; w.left--; if (how !== 'trick') { if (!g.air) { g.vy = 2.2; g.air = true; } g.v *= 0.7; } if (w.reach?.i === i) w.reach = null; if (w.turn === i) w.turn = -1; data.falls.push({ i, t: w.age, how }); };
  const end = (state) => { w.state = state; w.quitAt = w.age; w.reach = null; pack.forEach((g, i) => { g.quit = w.age + (state === 'caught' ? 0.05 : 0.3) * i; }); };
  w.quit = () => { if (w.state === 'on') end('out'); };
  // A big clean trick and she has to stop and cheer; a wall of snow and she goes over in it. The nearest first. Returns how many.
  w.scare = (most, reach, px, pz, how = 'trick') => { if (w.state !== 'on' || w.age < (how === 'slash' ? 3 : 5) || w.age < w.shook + 2.6) return 0; const near = pack.map((g, i) => [Math.hypot(g.x - px, g.z - pz), g, i]).filter((q) => !q[1].out && q[0] < reach).sort((a, b) => a[0] - b[0]).slice(0, most); for (const [, g, i] of near) drop(g, i, how); w.knocked += near.length; if (near.length) w.shook = w.age; return near.length; };
  w.step = (dt, s, inp, emit, idle = 0) => {
    w.age += dt; const a = w.age, going = w.state === 'on', px = s.p[0], pz = s.p[2], up = s.p[1] - terrain.height(px, pz); let got = ''; R.look(dt, s, inp, idle, w.gap); const slow = w.slow = c01(R.angry + 2.6 * (quick ? 0.6 : 1) * R.lost + R.doze), now = Math.min(R.v, s.v[2]); let least = 99;
    { const k = Math.floor(pz); if (trail[k] === undefined) trail[k] = px; } const took = s.mode === 'air' && w.was !== 'air'; w.was = s.mode;
    if (going && a > w.turnAt && w.turn < 0 && s.mode !== 'bail') { const c = pack.map((g, i) => i).filter((i) => !pack[i].out); if (c.length) { w.turn = c[(w.tries + data.seed) % c.length]; w.level = 0; } }
    for (let i = 0; i < n; i++) {
      const g = pack[i], gap = pz - g.z, habit = data.habit[i], mine = w.turn === i, L = mine ? w.reach : null;
      if (g.out) { const k = g.how !== 'trick' ? 2.4 : 0.9; if (!g.air) { g.v = Math.max(0, g.v * Math.exp(-k * dt) - (g.how !== 'trick' ? 2 : 4.2) * dt); g.vx *= Math.exp(-(k + 1) * dt); } g.lean += ((g.how !== 'trick' || g.v < 1 ? 0 : 0.75 * g.side) - g.lean) * Math.min(1, 5 * dt); }
      else if (!going && a > g.quit) { // over: all round him and laughing, or easing off with a wave
        const by = w.state === 'caught', q = 0.9 + i * 6.283 / n + 0.5 * r(130 + i), tx = by ? px + Math.sin(q) * 1.9 : g.x + g.side * 6, tz = by ? pz + Math.cos(q) * 1.7 : 1e9, near = by ? Math.max(0, tz - g.z) : 0, want = by ? Math.min(9, near * 1.9 + Math.max(0, s.v[2]) * 0.8) : 0; g.v = by && near < 0.25 && s.v[2] < 1 ? Math.max(0, g.v - 16 * dt) : g.v + Math.max(-(by ? 13 : 5) * dt, Math.min(6 * dt, want - g.v)); const slide = by ? Math.max(-5, Math.min(5, (tx - g.x) * 2)) * c01(g.v / 2) : g.side * 3.2 * c01(g.v / 7); g.vx += (slide - g.vx) * Math.min(1, 4 * dt); g.lean += ((g.v > 1.5 ? 0.7 * g.side : 0) - g.lean) * Math.min(1, 5 * dt); }
      else {
        const ahead = pz + 14 + R.v * 0.6, corner = line(ahead) - line(pz), old = trail[Math.max(0, Math.floor(g.z + 3))] ?? px; let back = g.back + 1.2 * Math.sin(a * g.w + g.ph), lat = g.side * (3.1 + 0.7 * Math.sin(a * g.w * 1.3 + g.ph)), to = px + R.vx * 0.2 + lat;
        if (habit === 'cut') { const k = c01(Math.abs(corner) / 5); back -= 3.2 * k; to = mix(to, px + corner * 0.55 + Math.sign(corner || 1) * 2.2, 0.8 * k); } else if (habit === 'draft') { to = old + g.side * 1.75; back = 2.5 + 0.7 * Math.sin(a * 0.7 + g.ph); } else if (habit === 'weave') { to = px + R.vx * 0.2 + 5.2 * Math.sin(a * 1.45 + g.ph); back += 0.8; }
        if (mine) { const k = L ? smooth(0, REACH * 0.8, a - L.t) : 0; if (!L) g.side = Math.abs(g.x - px) > 0.8 ? Math.sign(g.x - px) : g.side; back = L ? 0.15 : 0.3; to = px + R.vx * (0.16 + 0.1 * slow) + g.side * mix(2.75, 0.55, k); }
        back = back * (1 - 0.5 * slow); if (!mine && Math.abs(to - px) < 1.7 && back < 2.6) back = 2.8; // nobody sits on his board by accident
        let want = Math.min(Math.max(R.v, R.P * (0.42 + 0.4 * slow)), now + Math.max(0, gap) * 0.9) + Math.max(-6, Math.min(4.2 + 3.5 * slow + Math.max(0, Math.min(6, (gap - 13) * 0.5)), (gap - back) * 1.0)); want = Math.min(want, Math.max(R.P, 11) * 1.16 + 4.2 + 3 * slow); if (gap < 5) want = Math.min(want, Math.max(0, now + (gap - Math.min(back, 0.3)) * 1.7));
        const most = L ? mix(0.85, 5, slow) : 0.5 * Math.abs(g.v) + 4; let vx = Math.max(-most, Math.min(most, (to - g.x) * 1.9)) + R.vx * (mine ? 0.9 : 0.55); vx += 9 * dodge(terrain, g.x, g.z, g.v, 0.9);
        for (const o of pack) if (o !== g && Math.abs(o.z - g.z) < 2.4 && Math.abs(o.x - g.x) < 1.9) vx += (g.x > o.x || g.x === o.x && g.ph > o.ph ? 3.6 : -3.6) * (mine ? 0.3 : 1);
        for (const q of sofas) { const d = q.z - g.z; if (d > -4 && d < 16 && Math.abs(g.x - q.x) < 4.5) vx += (g.x >= q.x ? 1 : -1) * 6; }
        for (const q of gates) { const d = q.z - g.z, e = g.x - q.x; if (d > -5 && d < 34) vx += Math.abs(e) < 4.6 || Math.abs(e) < 9 && Math.abs(px - q.x) < 3 && d > 16 ? -Math.sign(e) * Math.max(0, Math.abs(e) - 2) * 3 : Math.abs(e) < 10 ? Math.sign(e) * 7 : 0; } // between the towers or well outside them
        for (const q of bars) { const A = q.pts[0], B = q.pts[q.pts.length - 1], d = A[2] - g.z; if (d > 12 || B[2] < g.z - 1.5) continue; const e = g.x - A[0] - (B[0] - A[0]) * c01((g.z - A[2]) / Math.max(1, B[2] - A[2])); if (Math.abs(e) < 2) { vx += (e < 0 ? -1 : 1) * (2.4 - Math.abs(e)) * 4; if (d < 0 && Math.abs(e) < 0.8) g.x += (e < 0 ? -1 : 1) * 3 * dt; } }
        vx = Math.max(-0.55 * Math.abs(g.v) - 4, Math.min(0.55 * Math.abs(g.v) + 4, vx)); if (!g.air || gap < 3) g.v += Math.max(-(gap < 6 ? 22 : 10) * dt, Math.min(12 * dt, want - g.v)); const ax = Math.max(-15, Math.min(15, (vx - g.vx) * 5.5)); if (!g.air) g.vx += ax * dt; else g.vx += ax * 0.15 * dt; g.lean += (Math.max(-1, Math.min(1, ax / 9)) - g.lean) * Math.min(1, 6 * dt);
        least = Math.min(least, Math.max(0, gap));
        if (took && habit === 'jump' && gap < 14) g.hopAt = a + Math.max(0.08, Math.min(0.5, gap / Math.max(8, g.v))); // over the same lip, a beat later
        const hole = terrain.hole && (terrain.hole(g.x, g.z + g.v * 0.16) || terrain.hole(g.x, g.z)); if (!g.air && a > 0.3 && (hole && g.v > 4 || g.hopAt && a >= g.hopAt)) { g.vy = Math.max(-3, (H(g.x, g.z) - H(g.x - g.vx * 0.06, g.z - g.v * 0.06)) / 0.06) + (hole ? 5.2 : 3.6); g.air = true; g.y += 0.02; g.hopAt = 0; }
        const q = a > 1 && terrain.hitTree(g.x, g.y, g.z, 0.15); if (q) { const e = g.x >= q.x ? 1 : -1; g.x += e * 4 * dt; g.vx = Math.max(Math.abs(g.vx), 2.5) * e; }
        if (mine && going) {
          if (!L) { const ready = Math.abs(gap - 0.3) < 1.7 && Math.abs(g.x - px) < 3.9 && s.mode !== 'bail'; w.level = ready ? w.level + dt : Math.max(0, w.level - dt); if (w.level > (gentle ? 1 : slow > 0.5 ? 0.12 : 0.45) && s.mode === 'ground') { w.reach = { i, t: a }; data.reaches.push({ i, t: a, hit: false }); w.tries++; laugh(i, emit, px, pz); emit('reach', { i, side: Math.sign(g.x - px), in: REACH }); } else if (a > w.turnAt + 7) { w.turn = -1; w.turnAt = a + 0.5; w.tries++; } }
          else { const u = (a - L.t) / REACH, on = Math.abs(gap) < 1.7 && Math.abs(g.x - px) < mix(wild ? 0.4 : quick ? 0.72 : 0.95, wild ? 1.4 + 0.8 * R.doze : 1.4, slow) && up < 1.1 && Math.abs(g.y - s.p[1]) < 1.6; if (u > (gentle ? 0.8 : wild ? 0.7 - 0.4 * R.doze : 0.55) && on && s.mode !== 'done') { data.reaches.at(-1).hit = true; got = 'caught'; }
            else if (u >= 1) { w.reach = null; w.turn = -1; w.turnAt = a + 2.2 + 1.8 * r(200 + w.tries) - 1.2 * slow - (wild ? 1 * R.doze : 0) + (gentle ? 2.5 : 0); w.dodged++; if (s.mode !== 'bail') emit('dodged', { by: 'crew', jumped: up > 0.4 }); } }
        }
      }
      g.x += g.vx * dt; g.z += g.v * dt; const hard = fallTo(g, H(g.x, g.z), dt, 9.81); if (hard > 3 && g.out && g.how !== 'trick') { g.vy += hard * 0.25; g.y += 0.02; g.air = true; }
    }
    { const T = Math.floor(a / TAPE + 1e-6) + 1; if (data.end === undefined) while (data.tape.length < T * n * G) for (const g of pack) data.tape.push(g.x, g.y, g.z, g.v, g.lean); }
    if (!going) { if (data.end === undefined && a > w.quitAt + 7) data.end = a; return ''; }
    w.gap = Math.min(60, least); if (a > 3) w.close = Math.min(w.close, w.gap); w.near = w.left ? c01(1 - (w.gap - 2) / 18) * smooth(1, 3, a) : 0; w.x = w.reach ? pack[w.reach.i].x : pack.reduce((b, g) => (!g.out && Math.abs(pz - g.z) < Math.abs(pz - b.z) || b.out ? g : b), pack[0]).x;
    if (got) { const i = data.reaches.at(-1).i; if (gentle) { drop(pack[i], i, 'trick'); end('out'); w.how = 'steal'; w.near = 0; return got; } drop(pack[i], i, 'heap'); end('caught'); w.near = 1; return got; } /* the one who got him goes over with him */ if (!w.left) { end('out'); return 'scattered'; }
    if (a > w.laughAt) { const c = pack.map((g, i) => i).filter((i) => !pack[i].out); w.laughAt = a + 2.6 + 2.4 * r(400 + data.laughs.length); laugh(c[Math.floor(r(500 + data.laughs.length) * c.length)], emit, px, pz); }
    if (s.mode === 'bail' && w.gap < 2 && a > 3) { w.tries++; end('caught'); w.how = 'heap'; w.near = 1; return 'caught'; } // he went down by himself: they are on him in no time
    if (s.mode === 'bail' || s.mode === 'done') return ''; w.far = w.gap > 28 && a > 5 ? w.far + dt : 0; if (w.far > 1.2) { end('out'); return 'speed'; } if (!w.reach && (a >= life || pz > zEnd)) { end('out'); return 'time'; } return '';
  };
  w.ease = () => { w.turn = -1; w.level = 0; w.reach = null; w.turnAt = Math.max(w.turnAt, w.age + 4.5); R.angry = R.doze = 0; }; // after a rewind: they are back where they were, and nobody reaches out for a while
  w.landed = () => ''; const K = keep(w, ['data', 'reach']);
  w.save = () => { const o = { n: data.tape.length, end: data.end, pack: pack.map((g) => ({ ...g })), falls: data.falls.length, reaches: data.reaches.map((b) => ({ ...b })), laughs: data.laughs.length, trail: trail.slice(), reach: w.reach && { ...w.reach }, R: {} }; for (const k of K) o[k] = w[k]; for (const k of H0) o.R[k] = R[k]; return o; };
  w.load = (o) => { for (const k of K) w[k] = o[k]; for (const k of H0) R[k] = o.R[k]; w.reach = o.reach && { ...o.reach }; pack.forEach((g, i) => Object.assign(g, o.pack[i])); data.tape.length = o.n; data.falls.length = o.falls; data.laughs.length = o.laughs; data.reaches.splice(0, 1e9, ...o.reaches.map((b) => ({ ...b }))); trail.length = 0; trail.push(...o.trail); if (o.end === undefined) delete data.end; else data.end = o.end; };
  return w;
}
export const makeHunt = (terrain, s, C, plan, seed) => (plan.kind === 'yeti' ? makeYeti : makeMates)(terrain, s, C, { ...plan, seed });
