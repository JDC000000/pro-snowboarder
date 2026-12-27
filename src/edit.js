// The cut. Takes a recorded run, returns a list of shots placed on the beat. Data in, data out: no three.js, no clock.
import { CFG } from './config.js';
import { F } from './recorder.js';

export const NEAR = 0.85, RATE_MIN = 0.32, RATE_MAX = 1.3, FILL_MAX = 4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EPS = 1e-9;

export function moments(rec) {
  const out = [], D = rec.duration;
  for (const e of rec.events) {
    const t = e.data?.trick;
    if (e.type === 'land' && t && t.score > 0 && rec.duration - t.t1 >= 0.25) /* a tape that stops as he touches down has nothing left to show of it */ out.push({ type: 'trick', t0: t.t0, t1: t.t1, a: t.t0 - 1.2, b: t.t1 + 0.8, worth: t.score, trick: t });
    else if (e.type === 'slash') out.push({ type: 'slash', at: e.t, a: e.t - 0.6, b: e.t + 0.8, worth: Math.min(60, 30 + 4 * Math.max(0, e.data.speed - 5)) });
    else if (e.type === 'bonus' && /tree|near/.test(e.data?.kind || '')) out.push({ type: 'near', at: e.t, a: e.t - 0.9, b: e.t + 0.4, worth: 45 });
    else if (e.type === 'bail') out.push({ type: 'bail', at: e.t, a: e.t - 0.8, b: e.t + 1.2, worth: 0, trick: t });
  }
  { const e = rec.events.find((q) => q.type === 'slab' && !q.data?.small); let best = null, least = 1e9; // the slope coming down behind the rider: always in, over the least of what else happened then
    if (e) for (const k of [7.5, 6.5, 8.5, 5.5, 9.5, 4.5]) { const at = e.t + k; if (at + 1.4 > rec.duration || rec.events.some((q) => q.type === 'bail' && q.t < at + 1.2 && q.t > at - 3)) continue; const over = out.reduce((n, m) => n + (m.b > at - 1.2 && m.a < at + 1.2 ? m.worth : 0), 0); if (over < least) { least = over; best = at; } }
    if (best !== null) out.push({ type: 'slab', at: best, a: best - 1.2, b: best + 1.2, worth: 97 }); }
  for (const kind of ['yeti', 'crew']) { const e = rec.events.find((q) => q.type === 'chaser' && q.data?.kind === kind); let best = null, least = 1e9; // whoever came after him, a yeti or the crew, at its closest
    if (e) for (let k = 3; k < 15; k += 0.5) { const at = e.t + k, over = rec.events.find((q) => /chasergone|caught/.test(q.type) && q.t > e.t)?.t ?? rec.duration; if (at + 0.6 > over || at + 1.4 > rec.duration || rec.events.some((q) => q.type === 'bail' && Math.abs(q.t - at) < 1.6)) continue; const D = e.data, T = D.tape, w = kind === 'yeti' ? 5 : D.n * 5, i = Math.min(T.length / w - 1, Math.floor(k / 0.05)) * w, row = Math.floor((at - rec.data[0]) * 60) * F; if (i < 0 || row / F >= rec.count) continue; const gap = rec.data[row + 3] - T[i + 2], busy = out.reduce((n, m) => n + (m.b > at - 1.2 && m.a < at + 1.2 ? m.worth : 0), 0), v = Math.abs(gap - 8) * 5 + busy * 0.5 + (rec.data[row + 11] === 0 ? 0 : 30); if (v < least) { least = v; best = at; } }
    if (best !== null) out.push({ type: 'slab', chaser: kind, at: best, a: best - 1.2, b: best + 1.2, worth: 96 }); }
  { let best = null; for (const e of rec.events) if (e.type === 'railoff' && e.data?.len > 5 && !rec.events.some((q) => q.type === 'bail' && Math.abs(q.t - e.t) < 1.2)) { const m = { type: 'rail', at: e.t - e.data.time / 2, a: e.t - e.data.time - 0.35, b: e.t + 0.45, worth: 55 + Math.min(35, e.data.len * 1.5) }; if (!best || m.worth > best.worth) best = m; } if (best) out.push(best); } // the best slide of the run
  // fastest clean stretches, up to three that do not share snow
  const d = rec.data, n = rec.count, W = 240, step = 15, lines = [];
  for (let i = 0; i + W < n; i += step) { let v = 0, ok = true; for (let k = i; k <= i + W; k += 10) { const o = k * F; v += d[o + 17]; if (d[o + 11] !== 0 || d[o + 16] > 0.5) { ok = false; break; } } if (ok) lines.push([v / (W / 10 + 1), d[i * F]]); }
  lines.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  for (const [v, t] of lines) if (out.filter((m) => m.type === 'line').length < 3 && !out.some((m) => m.type === 'line' && Math.abs(m.a - t) < 5)) out.push({ type: 'line', at: t + 2, a: t, b: t + 4, worth: Math.min(50, 25 + Math.max(0, v - 10) * 1.6) });
  // where two moments overlap, the better one stays
  // a grab or a spin that landed always beats a slash or a fast stretch: it is what the film is for
  const real = (m) => (m.type === 'trick' && (m.trick.grab || m.trick.spin || m.trick.flips || m.trick.rail) || m.type === 'slab' ? 1 : m.type === 'rail' ? 2 : 0); out.sort((p, q) => real(q) - real(p) || q.worth - p.worth || p.a - q.a); const keep = [];
  for (const m of out) if (!keep.some((k) => Math.min(k.b, m.b) - Math.max(k.a, m.a) > 0.35)) keep.push({ ...m, a: Math.max(0, m.a), b: Math.min(D, m.b) });
  return keep;
}

// Time map for an air: touch-down lands on `land` (clip seconds).
function trickKeys(m, c0, land, c1, D, want) {
  const before = land - c0, air = m.t1 - m.t0;
  let rate = clamp(want, RATE_MIN, RATE_MAX), airClip = air / rate;
  if (airClip > before) { rate = clamp(air / before, rate, RATE_MAX); airClip = air / rate; }
  const keys = [];
  if (airClip >= before - 0.02) keys.push([c0, m.t1 - before * rate]); // comes in mid-air
  else {
    let lead = before - airClip, r = 1; if (m.t0 - lead * r < 0) { r = RATE_MIN; if (m.t0 - lead * r < 0) { airClip = Math.min(before, air / RATE_MIN); lead = before - airClip; } }
    if (lead > EPS) keys.push([c0, Math.max(0, m.t0 - lead * r)]); keys.push([land - airClip, m.t0]);
  }
  { const [c, r] = keys[keys.length - 1], len = land - c, run = m.t1 - r; const slow = Math.max(0.39, 0.565 * RATE_MIN * len / Math.max(EPS, run)); if (len > 0.7 && run / len < 0.92 && slow < 0.5) keys.push([c + len * 0.24, r + run * (0.72 - slow)], [c + len * 0.80, r + run * 0.72]); } // quick off the lip, slow over the top, quick to the snow
  keys.push([land, m.t1]); return keys;
}
function plainKeys(a, b, c0, c1, rate, D) { // centred on a..b
  let len = (c1 - c0) * rate; if (len > D) len = D; const s = clamp((a + b) / 2 - len / 2, 0, D - len); return [[c0, s], [c1, s + len]];
}
export function runTime(shot, c) { // clip seconds to run seconds
  const k = shot.srcKeys; if (c <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (c <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (c - k[i - 1][0]) / Math.max(EPS, k[i][0] - k[i - 1][0]);
  return k[k.length - 1][1];
}

const same = (p, q) => (p?.trick && q?.trick ? (p.trick.grab === q.trick.grab ? 0.5 : 0) + (p.trick.spin === q.trick.spin ? 0.25 : 0) + (!!p.trick.flips === !!q.trick.flips ? 0.05 : 0) + (!!p.trick.rail === !!q.trick.rail ? 0.2 : 0) : 0); // 1: the same trick again
const flair = (m) => (m.trick.sig ? 0.2 : 0) + (m.trick.flips ? 0.16 : 0) + (m.trick.spin >= 360 ? 0.2 : m.trick.spin ? 0.08 : 0) + (m.over ? 0.06 : 0) + (m.trick.grab ? 0.03 : 0) + Math.min(0.05, m.trick.drop * 0.0015); // what makes one of two near-equals the better ending
// Which cameras suit what happened, best first.
const EYES = {
  gap: ['dive', 'long', 'heli'], cliff: ['long', 'lead', 'heli'], air: [['dive', 'long', 'lead'], ['long', 'dolly', 'heli'], ['lead', 'fish', 'long'], ['heli', 'dive', 'follow'], ['fish', 'long', 'dolly']],
  rail: ['fish', 'dolly', 'lead'], railtrick: ['dolly', 'fish', 'lead'], line: ['follow', 'long', 'tail'], slash: ['tail', 'dolly', 'long'], slab: ['chase'], near: ['follow', 'tail'], bail: ['long', 'heli'], fill: ['heli', 'long', 'drone', 'follow'], breath: ['dolly', 'long', 'tail'],
};

// opts.spot(t0, t1): a long-lens position with a clear view, or null. opts.terrain, when given, tells the cut which airs cross a crevasse or leave a cliff.
// The shape: the rider dropping in under the whole mountain, a quiet start, tricks that grow, one breath in slow motion, the best trick twice, the ride away, and a held picture for the name.
// A cut always sits on an odd beat, one of the two strong ones in the bar. 32 beats when little happened, up to 60 when a lot did.
// How a film ends. Every mountain has its own way, so no two close on the same picture. still: walked round the stopped grab. leave: they ride off and the name comes up over it. ink: the last frame is pulled as a print.
// wide: small in a big place, the lens rising as they go. lens: from far off, the ride going through. high: from above, the track left behind. A ride the slide ends has its own, 'buried'.
export const ENDS = ['still', 'leave', 'ink', 'wide', 'high', 'lens'];
const OWN = ['last-light', 'broken-stairs', 'the-undertaker', 'the-far-teeth', 'second-shift', 'needle-and-thread'];
export const endOf = (m) => { const k = OWN.indexOf(m?.id); if (k >= 0) return ENDS[k]; let h = 7; for (const c of String(m?.date || m?.id || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return m ? ENDS[h % ENDS.length] : 'still'; };
export function buildEdit(rec, { runScore = 0, spot = () => [0, 0, 0], terrain = null, bpm = CFG.bpm, phase = CFG.phase, max = 60, end = endOf(terrain?.mountain) } = {}) {
  const beat = 60 / bpm, D = rec.duration, all = moments(rec), shots = [], c = (b) => b * beat;
  if (D < 4) return null; // not enough on film
  const S = new Float32Array(F); if (terrain) for (const m of all) if (m.type === 'trick') { rec.sample(m.t0, S); const z0 = S[3]; rec.sample(m.t1, S); const x1 = S[1], z1 = S[3]; m.over = (terrain.features || []).find((f) => /crevasse|creek|gap/.test(f.type) && f.z > z0 - 2 && f.z < z1 && Math.abs(f.x - x1) < (f.wide || 10) + 8)?.type; }
  const bails = rec.events.filter((e) => e.type === 'bail').map((e) => e.t), good = all.filter((m) => m.type !== 'bail'), tricks = good.filter((m) => m.type === 'trick').sort((p, q) => q.worth - p.worth || p.t0 - q.t0);
  const real = tricks.filter((m) => m.trick.grab || m.trick.spin || m.trick.flips || m.trick.rail);
  // The ending is the best trick. Among those close behind it, the one with most in it that the rest of the film does not already have.
  const close = real.filter((m) => m.worth >= real[0].worth * NEAR), copies = (m) => real.slice(0, 6).filter((q) => q !== m && same(q, m) >= 0.7).length;
  const ender = close.sort((p, q) => q.worth * (1 + flair(q) - 0.05 * Math.min(3, copies(q))) - p.worth * (1 + flair(p) - 0.05 * Math.min(3, copies(p))) || p.t0 - q.t0)[0] || good.find((m) => m.type !== 'slab' && m.type !== 'rail') || good[0] || { type: 'line', at: D / 2, a: Math.max(0, D / 2 - 2), b: Math.min(D, D / 2 + 2), worth: 0 };
  const isT = ender.type === 'trick', air = isT ? ender.t1 - ender.t0 : 0;

  const gone = rec.events.findLast((e) => e.type === 'buried') || rec.events.findLast((e) => e.type === 'bail' && e.data?.why === 'slab' && D - e.t < 4), lost = !!gone && gone.t > 5; // the slide had the last word
  // how long the last scene is
  let slowL = 4; if (isT) for (slowL of [4, 6, 8]) if (c(slowL) >= air / 0.46 + 0.35) break; // the whole air in slow motion, touch-down on the beat
  const roomAfter = isT ? Math.min(D, ...bails.filter((t) => t > ender.t1)) - ender.t1 : 0, OUT = isT ? 2 : 0, AWAY = roomAfter > c(OUT) * 0.5 + c(4) * 0.8 ? 4 : 0, STILL = 5, SINK = lost ? 4 : 0, close0 = lost ? 'buried' : !isT ? 'plain' : /leave|high|lens/.test(end) && roomAfter < c(OUT) * 0.5 + c(STILL + 2) * 0.55 ? 'still' : end;
  // everything worth a place, a repeat of a trick already in counting for less
  const need = (m) => { if (m.type === 'trick') { const w = (m.t1 - m.t0) / 0.8 + 0.35; return c(1) >= w * 0.8 ? 2 : 4; } return m.type === 'slash' ? 2 : m.type === 'near' ? 2 : 4; };
  const calm = good.filter((m) => m !== ender && (m.type === 'slash' || m.type === 'line')).sort((p, q) => (q.type === 'slash') - (p.type === 'slash') || q.worth - p.worth || p.a - q.a), breathM = calm[0] || null;
  const pool = good.filter((m) => m !== ender && m !== breathM), list = []; { const left = pool.slice(); while (left.length && list.length < 10) { let best = null, top = -1; for (const m of left) { const dull = m.type === 'trick' && !real.includes(m), v = m.type === 'rail' ? 200 : m.worth * (dull && !m.over ? 0.8 : 1) * (1 - 0.35 * Math.max(0, same(m, ender) - 0.3, ...list.map((q) => same(m, q) - 0.3))); if (v > top) { top = v; best = m; } } left.splice(left.indexOf(best), 1); list.push(best); } }
  const strong = list.filter((m) => m.type !== 'trick' || real.includes(m) || m.over || m.trick.drop > 9).slice(0, 8), P = strong.reduce((s, m) => s + need(m), 0) + (breathM ? 4 : 0), long = P >= 20 && isT && D > 30;
  const TITLE = P >= 14 ? 5 : 3, DROPIN = P >= 14 ? 4 : 2, TWICE = long && air > 0.8 ? 4 : 0, tail = TWICE + slowL + OUT + (lost ? 0 : AWAY) + SINK + STILL, fixed = TITLE + DROPIN + (lost && !isT ? SINK + 9 : tail);
  let N = Math.max(32, Math.min(max, fixed + P)); N -= N % 4; if (N - fixed < 10) N = Math.ceil((fixed + 10) / 4) * 4; if (D < 20) N = Math.min(N, Math.max(32, Math.ceil((fixed + 10) / 4) * 4));
  const body = N - fixed, BREATH = breathM && body >= 16 ? 4 : 0;

  // body: pick by worth, then arrange
  const picked = []; let left = body - BREATH; const MOST = 8, rest = BREATH || !breathM ? list : [...list, breathM].sort((p, q) => q.worth - p.worth || p.a - q.a);
  rest.sort((p, q) => /rail|slab/.test(q.type) - /rail|slab/.test(p.type)); for (const m of rest) { if (picked.length >= MOST || left < 2) break; const L = Math.min(need(m), left); if (L < need(m) && m.type === 'trick' && L < 4) continue; picked.push({ m, L }); left -= L; }
  while (picked.length + Math.min(MOST - picked.length, left / 2) < 5) { const big = picked.filter((p) => p.L > 2).sort((p, q) => q.L - p.L || p.m.worth - q.m.worth)[0]; if (!big) break; big.L -= 2; left += 2; }
  const bail = all.filter((m) => m.type === 'bail')[0];
  if (left >= 2 && bail && picked.length < MOST) { picked.push({ m: bail, L: 2 }); left -= 2; }
  let slots = clamp(Math.max(5 - picked.length, Math.ceil(left / 4)), 0, MOST - picked.length), i = 0; const fills = slots;
  while (left > 0 && slots > 0) { const L = Math.min(left, slots * 2 >= left ? 2 : 4); const at = D * (i + 0.5) / fills; picked.push({ m: { type: 'fill', at, a: at, b: at, worth: 1 + i * 0.01 }, L }); left -= L; slots--; i++; }
  for (let k = 0; left > 0; k = (k + 1) % picked.length) if (picked[k].L < 8) { picked[k].L += 2; left -= 2; }
  // it grows toward the end, tricks and other shots taking turns where they can; the avalanche comes late, and no trick follows its twin
  const rank = (p) => (p.m.type === 'slab' ? 86 : p.m.worth + (p.m.over ? 6 : 0)), up = picked.slice().sort((p, q) => rank(p) - rank(q) || p.m.a - q.m.a), T = up.filter((p) => p.m.type === 'trick'), O = up.filter((p) => p.m.type !== 'trick'), order = [];
  for (let k = 1; k + 1 < T.length; k++) if (same(T[k].m, T[k - 1].m) >= 0.7) [T[k], T[k + 1]] = [T[k + 1], T[k]];
  if (T.length > 1 && isT && same(T[T.length - 1].m, ender) >= 0.7) { const k = T.findLastIndex((p) => same(p.m, ender) < 0.7); if (k >= 0) T.push(T.splice(k, 1)[0]); }
  while (T.length || O.length) { const lastTrick = !order.length || order[order.length - 1].m.type === 'trick'; order.push((O.length && ((lastTrick && O.length * 2 >= T.length) || !T.length || O.length > T.length)) ? O.shift() : T.shift()); }
  if (BREATH) order.push({ m: { ...breathM, type: 'breath' }, L: BREATH });

  const used = {}, push = (cams, b0, beats, srcKeys, moment, extra = {}) => { // the first choice that has not been seen too often, and never the same camera twice in a row
    const a = srcKeys[0][1], z = srcKeys[srcKeys.length - 1][1], n = shots.length, was = n ? shots[n - 1].cam : null, all = [...new Set([...cams, 'heli', 'dolly', 'follow'])].map((k, q) => [k, q * 0.75 + (q >= cams.length ? 4 : 0) + (used[k] || 0) * 1.6 + (k === was ? 50 : 0)]).sort((p, q) => p[1] - q[1]); let cam = all[0][0], at = null;
    for (const [k] of all) { if (k === 'long' && !(at = spot(a, z, moment.type === 'breath' ? 6 : 8))) continue; cam = k; break; }
    used[cam] = (used[cam] || 0) + 1; shots.push({ cam, beat0: b0, beats, srcKeys, moment, freezeAt: null, spot: cam === 'long' ? at : null, side: moment.type === 'breath' ? -1 : 1, // the rider's left is where the sun is; the breath looks into it
      t0: a, t1: z, ...extra });
  };
  push(['wide'], 0, TITLE, [[0, 0], [c(TITLE), Math.min(D, c(TITLE) * 0.8)]], { type: 'title' });
  push(['follow', 'dolly'], TITLE, DROPIN, plainKeys(1.2, 1.2 + c(DROPIN), c(TITLE), c(TITLE + DROPIN), 1, D), { type: 'dropin' });
  let b = TITLE + DROPIN, flip = Math.floor(D * 60) % EYES.air.length; const dutch = order.filter((p) => p.m.type === 'trick' && real.includes(p.m))[1];
  order.forEach((o, k) => { const { m, L } = o, last = k === order.length - 1;
    const c0 = c(b), c1 = c(b + L); let cam = EYES[m.type], keys;
    if (m.type === 'trick') { const land = c(b + L - 1); keys = trickKeys(m, c0, land, c1, D, 0.8); keys.push([c1, Math.min(D, m.t1 + (c1 - land))]); if (keys[keys.length - 1][1] - m.t1 < (c1 - land) * RATE_MIN) keys[keys.length - 1][1] = Math.min(D, m.t1 + (c1 - land) * RATE_MIN); cam = m.over ? EYES.gap : m.trick.rail ? EYES.railtrick : m.trick.drop > 40 ? EYES.cliff : EYES.air[flip++ % EYES.air.length]; }
    else if (m.type === 'fill') keys = plainKeys(m.a, m.b, c0, c1, Math.min(FILL_MAX, Math.max(RATE_MIN, D / (c1 - c0) > 1 ? 1 : D / (c1 - c0))), D);
    else if (m.type === 'breath') keys = plainKeys(m.at - 0.15, m.at + 0.35, c0, c1, 0.42, D);
    else keys = plainKeys(m.type === 'slash' ? m.at - 0.2 : m.a, m.type === 'slash' ? m.at + 0.3 : m.b, c0, c1, m.type === 'slash' ? 0.7 : 1, D);
    push(cam, b, L, keys, m, { ...(o === dutch && { dutch: true }), ...(last && { last: true }) }); b += L; });
  function sink() { // it catches up on the beat, and once more from far below, slowly, the rider in the picture to the end
    const c0 = c(b), hit = c(b + SINK - 1), t = gone.t, keys = [[c0, Math.max(0, t - c(SINK - 1))], [hit, t], [c(b + SINK), Math.min(D, t + 0.25)]]; if (keys[2][1] <= t) keys[2][1] = t + 1e-3; push(['chase', 'tail', 'dolly'], b, SINK, keys, { type: 'buried', at: t }); b += SINK; push(['wide'], b, N - b, [[c(b), Math.max(0, t - 1.3)], [c(N), Math.min(D, t)]], { type: 'title', last: true, trick: isT ? ender.trick : null }, { end: 'buried', card: c(b) + 0.8 * beat });
  }
  // the last scene
  if (isT) {
    const at = (keys) => (t) => runTime({ srcKeys: keys }, t);
    if (TWICE) { const c0 = c(b), land = c(b + TWICE - 1), keys = trickKeys(ender, c0, land, c(b + TWICE), D, 1); keys.push([c(b + TWICE), Math.min(D, ender.t1 + c(1) * 0.8)]); push(['dive', 'heli', 'long'], b, TWICE, keys, { type: 'angle', trick: ender.trick }); b += TWICE; } // once as it was
    const c0 = c(b), land = c(b + slowL), end = c(b + slowL + OUT), keys = trickKeys(ender, c0, land, end, D, 0.46), pace = Math.min(0.55, Math.max(0.05, (D - ender.t1 - 0.02) / c(OUT))); keys.push([end, Math.min(D, ender.t1 + c(OUT) * pace)]); // and once slowly, through to the ride-out
    push(['lead', 'long', 'dolly'], b, slowL + OUT, keys, ender, { hero: true, land: b + slowL }); b += slowL + OUT;
    const a = at(keys)(end), g = ender.trick, top = clamp(ender.t0 + (g.grab && g.grabHold ? g.grabStart + g.grabHold * 0.55 : air * 0.5), ender.t0 + air * 0.25, ender.t1 - air * 0.2); // top: the grab at its longest
    if (lost) sink(); else {
      const run = /leave|high|lens/.test(close0) ? N - b : AWAY; // the ones that ride out of the film take the last bars as one shot
      if (run === N - b && run) push([{ leave: 'away', high: 'drone', lens: 'long' }[close0], 'away'], b, run, [[end, a], [c(N), Math.min(D, a + c(run) * 0.55)]], { type: 'away', trick: g }, { end: close0, card: end + c(run - STILL) }), b = N;
      else if (AWAY) { push(['away'], b, AWAY, [[end, a], [c(b + AWAY), Math.min(D, a + c(AWAY) * 0.8)]], { type: 'away', trick: g }); b += AWAY; }
      if (b < N && close0 === 'wide') push(['wide'], b, N - b, [[c(b), Math.min(D, a)], [c(N), Math.min(D, a + c(N - b) * 0.7)]], { type: 'title', last: true, trick: g }, { end: 'wide', card: c(b) + 0.45 * beat });
      else if (b < N) push(['still'], b, N - b, [[c(b), top], [c(N), top]], { type: 'still', trick: g }, { freezeAt: c(b), end: close0 === 'ink' ? 'ink' : 'still', card: c(b) + 0.45 * beat });
    }
  } else if (lost) sink(); else {
    const c0 = c(b), hold = c(N - 3), end = c(N), at = ender.type === 'slash' ? ender.at : null, keys = plainKeys(at ?? ender.a, at ?? ender.b, c0, hold, 0.6, D); keys.push([end, keys[1][1]]);
    push(['long', 'dolly', 'heli'], b, N - b, keys, ender, { freezeAt: hold });
  }
  return { bpm, phase, ending: close0, beatsTotal: N, shots, enderTrick: isT ? ender.trick : null, runScore, seconds: c(N) };
}
export function shotAt(edit, clip) { const b = clip / (60 / edit.bpm); for (let i = edit.shots.length - 1; i > 0; i--) if (b >= edit.shots[i].beat0 - 1e-6) return i; return 0; }
