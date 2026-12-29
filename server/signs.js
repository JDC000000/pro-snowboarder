// Was a person playing? What a finished recording gives away by itself, and what the page said about the browser it ran in. Plain sums, tried on scripted riders in tests/v15-fair.test.mjs.
// Nothing here is certain. strong: things no player does (a driven browser, the game's own scripted rider, the same ride played back). odd: worth a look, and the score counts all the same.
import { heroBot, fallLineBot } from '../src/bot.js'; import { inputOf } from '../src/proof.js';
const STEPS = 120, mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), spread = (l) => { const m = mean(l); return Math.sqrt(mean(l.map((v) => (v - m) ** 2))); }, middle = (l) => (l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : 0);

// Every press as [button, from, to], in steps. The stick counts as pushed left or right past a third, and only where the player says he did it himself.
export function pressesOf(tape) {
  const out = [], down = {}, q = {}, set = (name, on, at) => { if (on && down[name] === undefined) down[name] = at; else if (!on && down[name] !== undefined) { if (at > down[name]) out.push([name, down[name], at]); delete down[name]; } };
  for (const [at, st, k] of tape.list) { inputOf(st, k, q); const own = q.own !== 0; set('left', own && q.steer < -0.33, at); set('right', own && q.steer > 0.33, at); for (const n of ['tuck', 'brake', 'crouch', 'special']) set(n, q[n], at); set('pump', q.pump || q.tweak, at); set('spin', q.spin, at); for (let g = 1; g < 11; g++) set(`g${g}`, q.grab === g, at); }
  for (const n in down) out.push([n, down[n], tape.steps]); return out.sort((a, b) => a[1] - b[1]);
}
// Watches a ride being ridden again: .see goes in as rideAgain's third argument.
export function makeWatch(terrain) {
  const bots = [['line', heroBot()], ['fall', fallLineBot()]].map(([name, go]) => ({ name, go, n: 0, near: 0, a: [], b: [] })), lets = [], lips = terrain.features.filter((f) => /lip|cliff|hip|table|kick|jump|step|gap|quarter|crevasse|creek/.test(f.type) && !f.side); let was = 0, never = 0, said = 0;
  return {
    see(run, inp, n) {
      const s = run.s; if (inp.own === undefined) never++; else said++; if (s.mode === 'ground' && was && !inp.crouch) { const f = lips.find((q) => q.z > s.p[2] - 3 && q.z < s.p[2] + 12 && Math.abs(s.p[0] - (q.lipX ?? q.x)) < (q.wide || 10) + 4); if (f && s.v[2] > 4) lets.push((f.z - s.p[2]) / s.v[2]); } was = inp.crouch;
      if (n % 6 || s.mode !== 'ground' || s.speed < 5 || run.finished) return; for (const b of bots) { if (b.name === 'fall' && n % 24) continue; const q = b.go(s, terrain); if (inp.brake || q.brake || Math.abs(q.steer) + Math.abs(inp.steer) < 0.04) continue; b.n++; if (Math.abs(q.steer - inp.steer) < 0.025) b.near++; b.a.push(q.steer); b.b.push(inp.steer); }
    },
    get lets() { return lets; }, get unsaid() { return never > said; },
    get likeBot() { return Math.max(...bots.map((b) => (b.n < 60 ? 0 : b.near / b.n))); },
    get tracks() { return Math.max(...bots.map(({ a, b }) => { if (a.length < 60) return 0; const x = mean(a), y = mean(b), sx = spread(a), sy = spread(b); return sx && sy ? mean(a.map((v, i) => (v - x) * (b[i] - y))) / sx / sy : 0; })); }, // how closely the stick follows what the scripted rider would do, 0 to 1
  };
}
// The numbers of one ride, as the judge below and the tests read them.
export function measure(tape, watch) {
  const l = pressesOf(tape), holds = l.map((q) => (q[2] - q[1]) / STEPS), gaps = l.slice(1).map((q, i) => (q[1] - l[i][1]) / STEPS).filter((v) => v > 0.02), secs = Math.max(1, tape.steps / STEPS), same = (v) => { if (v.length < 14) return 0; const u = {}; for (const x of v) { const k = Math.round(x * STEPS / 2); u[k] = (u[k] || 0) + 1; } return Math.max(...Object.values(u)) / v.length; };
  return { presses: l.length, perMin: l.length * 60 / secs, hold: middle(holds), gap: middle(gaps), even: gaps.length > 6 ? spread(gaps) / mean(gaps) : 9, sameHold: same(holds), sameGap: same(gaps), lets: watch.lets.length, letSpread: watch.lets.length > 4 ? spread(watch.lets) : 9, likeBot: watch.likeBot, tracks: watch.tracks, unsaid: watch.unsaid, slides: tape.list.filter((q, i, a) => i && q[1] !== a[i - 1][1] && Math.abs(q[1]) < 2047 && q[1] && q[2] === 2 << 14).length * 60 / secs };
}
export const firstPresses = (tape) => pressesOf(tape).slice(0, 24).map((q) => q[1]); // when each of the first presses came: enough to know a ride that is played back
export function playedBack(a, b) { const n = Math.min(a?.length || 0, b?.length || 0); if (n < 16) return false; let sum = 0, most = 0; for (let i = 0; i < n; i++) { const d = Math.abs(a[i] - b[i]); sum += d; most = Math.max(most, d); } return sum / n < 4 && most < 14; } // a thirtieth of a second on average over sixteen presses and more

// q: what the page said: { wd driven browser, au marks of automation, un presses a script made, tr presses a hand made, dev keys touch pad, hid steps while hidden, pz pauses, wall seconds of playing }. m: measure().
export function judge(m, q = {}, { pressed = m.presses } = {}) {
  const strong = [], odd = [], n = (v) => (Number.isFinite(v) ? v : 0);
  if (q.wd) strong.push('The browser said it is being driven by a program'); if (q.au) strong.push('The browser carries the marks of an automation tool');
  if (n(q.un) > 3 && n(q.un) > n(q.tr) * 0.1) strong.push(`${n(q.un)} of the presses were made by a script, not by a hand`); if (pressed > 5 && q.dev !== 'pad' && q.tr !== undefined && !n(q.tr) && !n(q.un) && !n(q.mv)) /* one held thumb is a whole ride for some, and a controller rider may touch a single key */ strong.push('Buttons were down, and nobody touched a key or the glass');
  if (m.unsaid && pressed > 0) strong.push('The presses did not come from the game\'s own controls'); if (m.likeBot > 0.6) strong.push(`Steers like the game's own scripted rider, ${Math.round(m.likeBot * 100)}% of the way down`);
  else { // by itself each of these two happens to a person once in a few hundred rides; both in one ride do not
    const line = m.tracks > 0.93, lip = m.letSpread < (m.lets > 6 ? 0.011 : 0.007), l = []; if (line) l.push('Steers almost exactly along the line a scripted rider takes'); if (lip) l.push(`Let go of ${m.lets} jumps at the same split second before the lip`); (line && lip ? strong : odd).push(...l); }
  if (m.sameHold > 0.5 || m.sameGap > 0.5) odd.push('Presses are the same length, again and again'); else if (m.even < 0.16) odd.push('Presses come as evenly as a clock');
  if (pressed > 4 && !(m.slides > 8) && m.perMin < 24 && m.hold > 0.7 && m.gap > 1.4) /* a thumb that slides on the glass makes few presses too, but it never lies still */ odd.push(`Few and long presses, ${m.gap.toFixed(1)} seconds apart, the way a program plays that looks at pictures`); if (n(q.pz) > 5) odd.push(`Stopped the game ${n(q.pz)} times in one ride`);
  if (n(q.hid) > 240) odd.push('Rode on while the page was out of sight'); if (q.wall > 5 && n(q.secs) > q.wall * 1.08 + 2) strong.push('The ride went faster than time'); return { strong, odd };
}
