// The proof of a ride: what was pressed at every step, small enough to send with the score. The ride is plain sums (exact.js), so whoever rides it again from this gets the same points to the last one.
// The game writes it, the server and the tests read it. No page, no clock, nothing random.
// Text: 'w1.<rules>.<steps>.<bytes in base64url>'. The bytes are changes only, each: how many steps since the last one and what kind (steps * 4 + kind, 7 bits to a byte), then
// kind 0: the stick moved by this much (in 2047ths, zigzag); 1: these buttons are down now (two bytes); 2: both; 3: something else happened: 1 rewound, 2 back from a pause with the jump let go, 3 stopped by the rider.
export const RULES = 1; // goes up by one whenever the same presses would give another ride or other points. tests/v15-fair.test.mjs knows when that has happened
export const FULL = 2047, MOST = 42000, LONGEST = 260000; // steps in the longest ride and a little; letters in the longest proof
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', BACK = Object.fromEntries([...B64].map((c, i) => [c, i]));
const toText = (b) => { const out = []; for (let i = 0; i < b.length; i += 3) { const n = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); out.push(B64[n >> 18], B64[n >> 12 & 63]); if (i + 1 < b.length) out.push(B64[n >> 6 & 63]); if (i + 2 < b.length) out.push(B64[n & 63]); } return out.join(''); };
const toBytes = (t) => { const out = new Uint8Array(Math.floor(t.length * 3 / 4)); let o = 0; for (let i = 0; i < t.length; i += 4) { const q = [0, 1, 2, 3].map((k) => (i + k < t.length ? BACK[t[i + k]] : 0)); if (q.some((v) => v === undefined)) throw new Error('letters'); const n = q[0] << 18 | q[1] << 12 | q[2] << 6 | q[3]; if (o < out.length) out[o++] = n >> 16; if (o < out.length) out[o++] = n >> 8 & 255; if (o < out.length) out[o++] = n & 255; } return out; };
const on = (v) => (v ? 1 : 0), way = (v) => (v > 0 ? 1 : v < 0 ? 2 : 0), turn = (v) => (v === 1 ? 1 : v === 2 ? -1 : 0);
// The buttons as one number: 0 tuck, 1 brake, 2 crouch, 3 tweak, 4 pump, 5 special, 6-7 spin, 8-9 flip, 10-13 which grab, 14-15 whether the player did it himself (0 not said, 1 no, 2 yes)
export const keysOf = (i) => on(i.tuck) | on(i.brake) << 1 | on(i.crouch) << 2 | on(i.tweak) << 3 | on(i.pump) << 4 | on(i.special) << 5 | way(i.spin) << 6 | way(i.flip) << 8 | (i.grab & 15) << 10 | (i.own === undefined ? 0 : i.own ? 2 : 1) << 14;
export const steerOf = (v) => Math.max(-FULL, Math.min(FULL, Math.round((v || 0) * FULL))) || 0;
export function inputOf(steer, k, o = {}) { o.steer = steer / FULL; o.tuck = k & 1; o.brake = k >> 1 & 1; o.crouch = k >> 2 & 1; o.tweak = k >> 3 & 1; o.pump = k >> 4 & 1; o.special = k >> 5 & 1; o.spin = turn(k >> 6 & 3); o.flip = turn(k >> 8 & 3); o.grab = k >> 10 & 15; o.own = [undefined, 0, 1][k >> 14 & 3]; return o; }

export function makeTape() {
  let b = new Uint8Array(4096), n = 0, steps = 0, last = 0, steer = 0, keys = 0; const byte = (v) => { if (n === b.length) { const c = new Uint8Array(n * 2); c.set(b); b = c; } b[n++] = v; }, num = (v) => { while (v > 127) { byte(v & 127 | 128); v = Math.floor(v / 128); } byte(v); }, head = (kind) => { num((steps - last) * 4 + kind); last = steps; };
  return {
    get steps() { return steps; }, get size() { return n; },
    step(st, k) { const s = st !== steer, q = k !== keys; if (s || q) { head(s && q ? 2 : s ? 0 : 1); if (s) { const d = st - steer; num(d < 0 ? -d * 2 - 1 : d * 2); steer = st; } if (q) { byte(k & 255); byte(k >> 8); keys = k; } } steps++; },
    mark(code) { head(3); byte(code); },
    text: () => `w1.${RULES}.${steps}.${toText(b.subarray(0, n))}`,
  };
}
// Reads one back: { rules, steps, list: [[at, steer, keys]] every change, marks: [[at, code]] } or an error when it is not one.
export function readTape(text) {
  const m = typeof text === 'string' && text.length <= LONGEST && /^w1\.(\d{1,5})\.(\d{1,6})\.([\w-]*)$/.exec(text); if (!m) throw new Error('not a recording'); const steps = +m[2]; if (steps > MOST) throw new Error('too long'); const b = toBytes(m[3]), list = [], marks = []; let i = 0, at = 0, steer = 0, keys = 0;
  const byte = () => { if (i >= b.length) throw new Error('cut short'); return b[i++]; }, num = () => { let v = 0, k = 1; for (;;) { const q = byte(); v += (q & 127) * k; if (q < 128) return v; k *= 128; if (k > 1e9) throw new Error('number'); } };
  while (i < b.length) { const h = num(), kind = h & 3; at += Math.floor(h / 4); if (at > steps) throw new Error('past the end'); if (kind === 3) { const c = byte(); if (c < 1 || c > 3 || marks.length > 300) throw new Error('mark'); marks.push([at, c]); continue; } if (kind !== 1) { const z = num(); steer += z & 1 ? -(z + 1) / 2 : z / 2; if (Math.abs(steer) > FULL) throw new Error('stick'); } if (kind) keys = byte() | byte() << 8; list.push([at, steer, keys]); }
  return { rules: +m[1], steps, list, marks };
}

// What a ride is made with, as it goes in the proof: { g goofy, s the slide may come, n snow, k first slide of a life, y which try, m family, f reels found before, l how long it goes on past the line, d which draw of the day's mountain }
export const optionsOf = (o, linger, draw = 0) => ({ g: on(o.goofy), s: on(o.slab), n: String(o.snow), k: +o.kind || 0, y: o.tryNo | 0, m: on(o.family), f: [...(o.found || [])], l: linger, ...(draw && { d: draw }) });
const SNOW = new Set(['powder', 'packed', 'spring', 'ice']), whole = (v, top) => Number.isInteger(v) && v >= 0 && v <= top;
export function optionsFrom(o) { // made safe, or null
  if (!o || typeof o !== 'object' || !SNOW.has(o.n) || !whole(o.g, 1) || !whole(o.s, 1) || !whole(o.k, 1) || !whole(o.y, 1e6) || !whole(o.m, 1) || !Array.isArray(o.f) || o.f.length > 12 || !o.f.every((v) => whole(v, 99)) || !(o.l >= 0 && o.l <= 60) || (o.d !== undefined && !whole(o.d, 5))) return null;
  return { goofy: !!o.g, slab: !!o.s, snow: o.n, kind: o.k, tryNo: o.y, family: !!o.m, found: o.f, linger: o.l, draw: o.d || 0 };
}
// Puts a tape in a ride: from now on every step goes through it, and the ride gets exactly what the tape says it got.
export function record(run) {
  const tape = makeTape(), q = {}, step = run.step, rewind = run.rewind, finish = run.finish; let inside = false;
  run.step = (inp) => { if (run.over) return; const st = steerOf(inp.steer), k = keysOf(inp); tape.step(st, k); inside = true; try { step(inputOf(st, k, q)); } finally { inside = false; } };
  run.rewind = () => { const r = rewind(); if (r) tape.mark(1); return r; };
  run.finish = () => { if (!run.over && !inside) tape.mark(3); finish(); };
  run.loose = () => { if (run.s.hold) { run.s.hold = 0; tape.mark(2); } }; // back from a pause without the jump key
  run.tape = tape; return run;
}
// Rides it again. watch(run, input, step): sees each step before it is taken.
export function rideAgain(run, tape, watch = null) {
  let i = 0, m = 0, st = 0, k = 0; const q = {}, { list, marks, steps } = tape, own = () => { const c = marks[m++][1]; if (c === 1) { if (!run.rewind()) throw new Error('no rewind there'); } else if (c === 2) run.s.hold = 0; else run.finish(); };
  for (let n = 0; n < steps; n++) { while (m < marks.length && marks[m][0] === n) own(); if (run.over) throw new Error('goes on after the end'); while (i < list.length && list[i][0] === n) { st = list[i][1]; k = list[i][2]; i++; } const inp = inputOf(st, k, q); watch?.(run, inp, n); run.step(inp); }
  while (m < marks.length) own(); return run;
}
