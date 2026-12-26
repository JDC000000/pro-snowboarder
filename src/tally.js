// Where the points of a ride came from, and the one thing that cost the most. Reads the tape of a finished ride; it scores nothing itself. No page, no three.js.
import { key, shape } from './hype.js';
import { PAY } from './beers.js';
import { trickName } from './tricks.js';
import { SHIFTY } from './config.js';

const PARTS = ['tricks', 'multi', 'named', 'drinks', 'mushrooms', 'crew', 'rest'], WHERE = { crew: 'crew', yeti: 'crew', dodge: 'crew', escaped: 'crew', surf: 'crew' };
// { total, parts: { tricks, multi, named, drinks, mushrooms, crew, rest } }: whole numbers that add up to the total. multi: what the multiplier put on top. drinks: everything picked up, joints and bikinis too. rest: reels, speed, near misses, big air, stomps and slashes.
// 'rest' takes whatever the tape has no line for (a slash pays 50 and does not say so), so the sum is always right.
export function split(run) {
  const zero = () => Object.fromEntries(PARTS.map((k) => [k, 0])); let p = zero(), kept = null; const E = run.rec?.events || [];
  for (const e of E) { const d = e.data || {}, n = d.points || 0;
    if (e.type === 'safe') p.tricks += n; else if (e.type === 'bank') p.multi += n; else if (e.type === 'named') p.named += n; else if (/^(beer|joint|bikini|gloryBeer)$/.test(e.type)) p.drinks += n; else if (e.type === 'mushroom') p.mushrooms += n; else if (e.type === 'bonus') p[WHERE[d.kind] || 'rest'] += n;
    else if (e.type === 'slab' || e.type === 'chaser') kept = { ...p }; // what a slide or the yeti cannot take
    else if (e.type === 'bail' && d.why === 'slab' || e.type === 'caught' && d.by === 'yeti') { if (kept) p = { ...kept }; } else if (e.type === 'bail') p.multi += d.kept || 0; }
  const total = run.hype.points, sum = () => PARTS.reduce((n, k) => n + p[k], 0); p.rest += total - sum(); for (const k of ['tricks', 'multi', 'crew', 'drinks', 'named', 'mushrooms']) if (p.rest < 0) { const cut = Math.min(p[k], -p.rest); p[k] -= cut; p.rest += cut; }
  return { total, parts: p };
}
const round = (n) => Math.round(n / 10) * 10, many = (n) => ['no times', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'][n] || `${n} times`, say = (n) => n.toLocaleString('en-CA');
// What was left lying about, biggest first: { kind, points, n, what }. Each is worked out from what this ride really did, on the low side.
export function losses(run) {
  const E = run.rec?.events || [], out = [], add = (kind, points, n, what = '') => { if (round(points) > 0) out.push({ kind, points: round(points), n, what }); }, of = (t) => E.filter((e) => e.type === t);
  const falls = of('bail').filter((e) => e.data?.why !== 'slab'); add('falls', falls.reduce((n, e) => n + (e.data?.lost || 0), 0), falls.length);
  // each landing with what it paid beside what a fresh one, or a clean one, would have paid
  const paid = of('safe').filter((e) => !e.data.revert), seen = {}, kinds = {}, again = {}; let rep = 0, reps = 0, sketch = 0, sketchy = 0, short = 0, shorts = 0;
  for (const t of run.tricks || []) { if (t.landing === 'bail' || !(t.grab || t.spin || t.flips || t.rail || t.snow)) continue; const e = paid.find((q) => Math.abs(q.t - t.t1) < 1e-6 && !q.used); if (!e) continue; e.used = true; const id = key(t), sh = shape(t), got = e.data.points, big = e.data.big;
    const old = seen[id] || 0, was = kinds[sh] || 0, k = Math.pow(0.6, old) * (t.rail ? Math.pow(0.9, was) : t.snow ? Math.pow(0.6, was) : was > 1 ? Math.pow(0.6, was - 1) : 1); seen[id] = old + 1; if (big) kinds[sh] = was + 1; if (!big) continue; // a hop is worth next to nothing either way
    if (old) { const g = again[id] ||= { n: 1, t, lost: 0 }; g.n++; g.lost += got / k - got; } if (k < 1) { rep += got / k - got; reps++; }
    if (t.landing === 'sketchy') { sketch += got; sketchy++; } const hold = t.combo ? t.comboHold : t.grabHold, full = 0.6 * t.airTime; if (!t.rail && !t.snow && t.grab && t.grab !== SHIFTY && hold < full * 0.8 && t.parts) { const more = 0.45 * t.parts.grab * (full / Math.max(0.05, hold) - 1); short += got * Math.min(1, more); shorts++; } }
  for (const e of paid) delete e.used; const worst = Object.values(again).sort((a, b) => b.n - a.n || b.lost - a.lost)[0]; add('repeats', rep, worst ? worst.n : reps, worst ? trickName(worst.t).replace(/^SWITCH /, '').toLowerCase() : ''); add('sketchy', sketch, sketchy); add('short', short, shorts);
  const far = run.s?.p?.[2] ?? 0, got = new Set(of('named').map((e) => e.data?.name)), missed = (run.terrain?.named || []).filter((q) => !got.has(q.name) && q.z < far); add('named', missed.length * PAY.named, missed.length, missed[0]?.name || ''); const gone = of('gloryGone').length; add('glory', gone * PAY.glory, gone);
  const caps = (run.terrain?.scenes || []).filter((q) => q.type === 'mushrooms' && q.z < far).length - of('mushroom').length; if (!((run.tryNo | 0) % 2)) add('mushrooms', caps * PAY.mushroom, caps); // said on every second ride, so the other advice is heard too
  return out.sort((a, b) => b.points - a.points);
}
// One line: the biggest of them, and what to do about it. '' when there is nothing worth saying. nameOf: how a jump's name is written here.
export function advice(run, { family = false, nameOf = (n) => n } = {}) {
  const q = losses(run)[0]; if (!q || q.points < 100) return ''; const a = `You left ${say(q.points)} on the table: `, beer = family ? 'glory root beer' : 'glory beer', s = q.n > 1 ? 's' : '';
  return { falls: () => `${a}${q.n > 1 ? `${q.n} falls` : 'one fall'} with points still in the chain. Let go of everything before you land`, repeats: () => (q.what ? `${a}the ${q.what} ${many(q.n)}. Try a new grab each jump` : `${a}the same kind of spin again and again. Mix in a flip or a rail`), sketchy: () => `${a}${q.n} sketchy landing${s}, and those pay half. Let go sooner`, short: () => `${a}grabs let go too soon. Hold each one for most of the air`,
    named: () => `${a}${q.n > 1 ? `${q.n} named jumps, ${nameOf(q.what)} first` : nameOf(q.what)}. Follow the arrows and jump`, glory: () => `${a}${q.n} ${beer}${s} passed by. One stands ahead every 1,000 points`, mushrooms: () => `${a}the giant mushrooms. Turn off the line and ride through them` }[q.kind]();
}
export function tally(run, opt) { return { ...split(run), losses: losses(run), next: advice(run, opt) }; }
