// Things to try on each mountain, three at a time, and the medals for points. Plain sums on a finished ride: no page, no clock.
import { F } from './recorder.js';
import { SHIFTY } from './config.js';
import { keepReels, caught } from './picks.js';
import { HEIR } from './terrain.js';
let root = ''; export const tame = (on) => { root = on ? 'root ' : ''; }; // the family switch: what the goals call a beer
export const MEDALS = [['gold', 25000], ['silver', 12000], ['bronze', 5000]]; // the old table, for a mountain nobody has measured
// What each zone is good for, measured with riders of four kinds: platinum, gold, silver, bronze
const PAR = { 'x-games': [44000, 29000, 16500, 6000], seymour: [42000, 27000, 16000, 6000], grouse: [42000, 28000, 16000, 6000], callahan: [44000, 27000, 16000, 5000], 'peak-chair': [46000, 28000, 16500, 5000], backcountry: [46000, 28000, 16000, 5000] };
// what the first two stars and the third cost before round 1 of version 5: a save from then keeps what it won
const WAS = { 'last-light': [20000, 12000, 5000], 'broken-stairs': [18000, 11000, 5000], 'the-far-teeth': [26000, 15000, 6000], 'second-shift': [14000, 8000, 2500], 'needle-and-thread': [17000, 11000, 3000] };
const wonThen = (k, best) => 3 - (WAS[k].findIndex((n) => best >= n) + 4) % 4;
const KINDPAR = { freeride: 'callahan', alaska: 'backcountry', park: 'x-games', trees: 'seymour' };
export function medalsOf(m) { if (!m || !m.id) return MEDALS; const p = PAR[m.id] || PAR[KINDPAR[m.kind]] || PAR.grouse; return ['platinum', 'gold', 'silver', 'bronze'].map((k, i) => [k, p[i]]); }
export const nextMedal = (p, mountain) => { const m = medalsOf(mountain).findLast((q) => p < q[1]); return m ? [m[0][0].toUpperCase() + m[0].slice(1), m[1]] : null; }; // the one still to win
// Stars: three for everyone to see, counted up from one, and a fourth nobody is told about until they have three. Same sums as the medals they replace.
export const STARS = { bronze: 1, silver: 2, gold: 3, platinum: 4 };
export const starMarks = (m) => ['bronze', 'silver', 'gold', 'platinum'].map((k) => (medalsOf(m).find((q) => q[0] === k) || [k, 45000])[1]); // points for the first, second, third and hidden star
export const starsOf = (points, m) => Math.min(3, starMarks(m).filter((n) => points >= n).length); // 0..3
export const fourthOf = (points, m) => points >= starMarks(m)[3];
export const nextStar = (points, m) => { const i = starsOf(points, m), at = starMarks(m)[i]; return i < 3 ? { n: i + 1, at, left: at - points } : null; };
export const starsIn = (book, m) => { const p = book?.[m.id]; return p ? Math.max(Math.min(3, p.stars | 0), starsOf(+p.best || 0, m)) : 0; };
export const fourthIn = (book, m) => !!book?.[m.id] && (!!book[m.id].fourth || fourthOf(+book[m.id].best || 0, m));
export const medalFor = (p, mountain) => medalsOf(mountain).find((m) => p >= m[1])?.[0] || '';

// The beers, the named jumps, the crew and the champagne.
const FALL = 4.2; // how far to either side the champagne still wets you
function pub(r, ev, at) {
  const of = (t) => ev.filter((e) => e.type === t), named = [...new Set(of('named').map((e) => e.data?.name).filter(Boolean))]; let champagne = 0;
  for (const q of (r.terrain?.scenes || []).filter((o) => o.type === 'champagne')) for (const e of ev) { if (e.type !== 'land') continue; const up = ev.findLast((o) => o.type === 'takeoff' && o.t < e.t); if (!up) continue; const [x0, z0] = at(up.t), [x1, z1] = at(e.t); if (z0 < q.z && z1 > q.z && Math.abs(x0 + (x1 - x0) * (q.z - z0) / (z1 - z0) - q.x) < FALL) { champagne++; break; } }
  return { beers: of('beer').length, joints: of('joint').length, glory: of('gloryBeer').length, named, champagne, shaken: of('chasergone').filter((e) => /crew/.test(e.data?.kind || '')).length };
}
// What happened on a ride, counted once per question asked. Works on a ride that is still going.
const buf = new Float32Array(F);
export const handsOf = (tricks) => new Set(tricks.flatMap((t) => t.combo || [t.grab]).filter((g) => g && g !== SHIFTY)); // every different grab, the ones inside a combination too
export function facts(r) {
  const ev = r.rec?.events || [], rode = (e) => { if (e.data?.len < 1) return false; const q = ev.slice(ev.indexOf(e) + 1).find((o) => /^(land|bail|rail)$/.test(o.type)); return q ? q.type !== 'bail' && !(q.data?.trick && q.data.trick.score <= 0) : r.finished; }, // a slide counts once it is ridden away from
    tricks = r.tricks.filter((t) => t.landing !== 'bail'), slid = ev.filter((e) => e.type === 'railoff' && rode(e)), holes = (r.terrain?.features || []).filter((f) => f.type === 'crevasse');
  const at = (t) => { r.rec.sample(Math.max(0, Math.min(r.rec.duration, t)), buf); return [buf[1], buf[3]]; }; let gaps = 0;
  if (holes.length) for (const e of ev) { if (e.type !== 'land') continue; const up = ev.findLast((q) => q.type === 'takeoff' && q.t < e.t); if (!up) continue; const [x0, z0] = at(up.t), [x1, z1] = at(e.t); gaps += holes.filter((f) => z0 < f.z + 1 && z1 > f.z + f.gap * 0.7 && Math.abs((x0 + x1) / 2 - f.x) < f.wide + 2).length; }
  const said = (e) => `${e.data?.why || ''} ${e.data?.kind || ''} ${e.data?.name || ''} ${e.data?.what || ''}`;
  gaps = Math.max(gaps, ev.filter((e) => e.type === 'bonus' && e.data?.kind === 'gap').length); return { tricks, slid, gaps, ...pub(r, ev, at), rails: slid.length, metres: slid.reduce((s, e) => s + (e.data?.len || 0), 0), board: slid.filter((e) => /slide/i.test(`${e.data?.trick?.name || e.data?.trick || ''}`)).length, near: ev.filter((e) => e.type === 'bonus' && /near|tree|close/i.test(said(e))).length, stomps: ev.filter((e) => e.type === 'stomped' || (e.type === 'bonus' && e.data?.kind === 'stomped')).length };
}
const GRAB = ['', 'method', 'indy', 'tail grab', 'nose grab', 'mute', 'stalefish', 'japan', 'melon', 'rocket', 'crail', 'chicken salad', 'roast beef', 'seatbelt', 'truck driver', 'bloody dracula', 'nuclear', 'shifty'], MANY = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], n = (v) => MANY[v] || v, a = (w) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w, many = (v, one, more = `${one}s`) => (v === 1 ? a(one) : `${n(v)} ${more}`), big = (v) => Number(v).toLocaleString('en-CA');
const SNOW = { powder: 'deep powder', packed: 'packed snow', spring: 'spring slush', ice: 'hard, fast snow' }, SKY = { sunset: 'in the last sun', bluebird: 'on a bluebird morning', storm: 'in a storm', night: 'by the full moon', dawn: 'at first light', overcast: 'under flat cloud' };
export const ridden = (r) => (r.worked ?? 9) > 3; // somebody was at the controls: a board left to run downhill wins nothing
const home = (r) => r.finished && (r.worked ?? 9) > 3; // reached the bottom by riding, not by standing on the board
// every kind of goal: what it says and how to tell. A goal is written 'kind:number:number'
const KINDS = {
  grab: [(k, s) => `Hold ${a(GRAB[k])} for ${s > 1 ? `${n(+s)} seconds` : 'a second'}`, (r, f, k, s) => f.tricks.some((t) => (t.holds?.[k] ?? (t.grab === +k ? t.grabHold : 0)) >= +s)],
  grabs: [(k) => `Land ${n(+k)} different grabs`, (r, f, k) => handsOf(f.tricks).size >= +k],
  spin: [(d) => `Land ${/^8|^18/.test(d) ? 'an' : 'a'} ${d} or bigger`, (r, f, d) => f.tricks.some((t) => t.spin >= +d)],
  both: [() => 'Spin both ways in one ride', (r, f) => ['fs', 'bs'].every((d) => f.tricks.some((t) => t.dir === d))],
  front: [() => 'Land a front flip', (r, f) => f.tricks.some((t) => t.flips && t.flipDir > 0)],
  flips: [(k) => `Land ${many(+k, 'flip')} in one ride`, (r, f, k) => f.tricks.filter((t) => t.flips).length >= +k],
  stomp: [(k) => `Stomp ${many(+k, 'landing')}`, (r, f, k) => Math.max(f.stomps, f.tricks.filter((t) => t.landing === 'clean' && t.airTime > 1 && t.headErr < 8).length) >= +k],
  air: [(s) => `Stay in the air for ${n(+s)} seconds`, (r, f, s) => f.tricks.some((t) => t.airTime >= +s)],
  drop: [(m) => `Drop ${m} metres and ride away`, (r, f, m) => f.tricks.some((t) => t.drop >= +m)],
  slash: [(k) => `Slash the snow ${k > 1 ? `${n(+k)} times` : 'once'}`, (r, f, k) => r.stats.slashes >= +k],
  rail: [(k) => `Slide ${many(+k, 'rail or box', 'rails or boxes')}`, (r, f, k) => f.rails >= +k], log: [(k) => `Slide ${many(+k, 'log')}`, (r, f, k) => f.rails >= +k],
  metres: [(m) => `Slide ${m} metres of rail in one ride`, (r, f, m) => f.metres >= +m],
  board: [(k) => `Land ${many(+k, 'boardslide')}`, (r, f, k) => f.board >= +k],
  gap: [(k) => `Clear ${many(+k, 'crevasse')}`, (r, f, k) => f.gaps >= +k],
  near: [(k) => `Pass close to a tree at speed${k > 1 ? `, ${n(+k)} times` : ''}`, (r, f, k) => f.near >= +k],
  linked: [(k) => `Link ${n(+k)} tricks in one chain`, (r, f, k) => r.hype.longest >= +k],
  bank: [(p) => `Bank ${big(p)} in one chain`, (r, f, p) => r.hype.best >= +p],
  reels: [(k) => (k > 4 ? 'Find all five film reels' : `Find ${many(+k, 'film reel')}`), (r, f, k) => new Set([...(r.found || []), ...caught(r)]).size >= +k],
  beers: [(k) => `Pick up ${n(+k)} ${root}beers in one ride`, (r, f, k) => f.beers >= +k],
  glory: [(k) => `Drink ${n(+k)} glory ${root}beers in one ride`, (r, f, k) => f.glory >= +k],
  named: [(k) => (k > 1 ? `Land ${n(+k)} named jumps in one ride` : 'Land a named jump'), (r, f, k) => f.named.length >= +k],
  crew: [() => 'Shake off the beach crew', (r, f) => f.shaken > 0],
  champagne: [() => (root ? 'Jump through the waterfall' : 'Jump through the champagne'), (r, f) => f.champagne > 0],
  score: [(p) => `Score ${big(p)} points`, (r, f, p) => r.hype.points >= +p],
  speed: [(k) => `Go faster than ${k} km/h`, (r, f, k) => r.topSpeed * 3.6 > +k],
  bottom: [() => 'Ride to the bottom', home],
  upright: [() => 'Top to bottom, no falls, no rewinds', (r) => home(r) && !r.stats.bails && !r.rewinds],
  onsnow: [(s) => `Ride to the bottom on ${SNOW[s]}`, (r, f, s) => home(r) && r.snowId === s],
  sky: [(m) => `Ride to the bottom ${SKY[m] || m}`, (r, f, m) => home(r) && r.moodId === m],
};
// version 3's nine, under the names they were saved with
const OLD = { method: 'grab:1:1', chain: 'linked:3', escape: ['Outrun the avalanche', (r) => r.escaped && (r.worked ?? 9) > 3], flip: ['Land a backflip', (r, f) => f.tricks.some((t) => t.flips && t.flipDir < 0)], spin: 'spin:540', clean: ['Top to bottom, no falls, no rewinds', (r) => home(r) && !r.stats.bails && !r.rewinds], sig: ['Land your signature trick', (r, f) => f.tricks.some((t) => t.sig)], fast: 'speed:100', points: 'bank:5000' };
export function goal(id) {
  const old = OLD[id]; if (Array.isArray(old)) return { id, text: old[0], met: (r) => !!old[1](r, facts(r)) };
  const [k, ...p] = (old || id).split(':'), K = KINDS[k]; if (!K) throw new Error(`no goal called ${id}`); return { id, get text() { return K[0](...p); }, met: (r) => !!K[1](r, facts(r), ...p) };
}
// Each row is one set: an easy one, one that teaches something, a hard one. Finish the set and the next opens.
export const SETS = {
  'x-games': [['rail:1', 'grabs:2', 'beers:3'], ['stomp:2', 'reels:2', 'board:1'], ['champagne:1', 'both', 'metres:60'], ['rail:6', 'grab:5:1', 'spin:720'], ['reels:5', 'named:7', 'score:15000']],
  seymour: [['bottom', 'beers:3', 'log:1'], ['named:2', 'reels:2', 'spin:360'], ['champagne:1', 'grabs:3', 'flip'], ['sky:storm', 'glory:3', 'linked:4'], ['reels:5', 'named:5', 'clean']],
  grouse: [['bottom', 'slash:1', 'grabs:2'], ['method', 'reels:2', 'spin:360'], ['champagne:1', 'beers:6', 'flip'], ['sky:storm', 'both', 'score:12000'], ['reels:5', 'named:4', 'clean']],
  callahan: [['drop:6', 'grabs:2', 'chain'], ['named:2', 'reels:2', 'spin:540'], ['onsnow:ice', 'escape', 'flips:2'], ['sky:night', 'crew:1', 'bank:9000'], ['reels:5', 'named:4', 'clean']],
  'peak-chair': [['bottom', 'beers:3', 'grabs:2'], ['named:3', 'reels:2', 'speed:90'], ['escape', 'drop:15', 'spin:540'], ['sky:night', 'flips:2', 'upright'], ['reels:5', 'named:8', 'score:26000']],
  backcountry: [['bottom', 'slash:1', 'named:1'], ['escape', 'reels:2', 'speed:80'], ['air:2', 'glory:4', 'flip'], ['sky:dawn', 'crew:1', 'upright'], ['reels:5', 'named:6', 'score:24000']],
};
const KINDSET = { alaska: 'backcountry', park: 'x-games', trees: 'seymour' }, setsOf = (m) => SETS[m?.id] || SETS[KINDSET[m?.kind]] || SETS.grouse;
const DAY = { easy: ['bottom', 'slash:2', 'grab:2:1', 'grab:1:1', 'grabs:2', 'speed:80'], learn: ['chain', 'flip', 'spin:360', 'grab:5:1', 'grab:6:1', 'both', 'stomp:2', 'sig'], hard: ['upright', 'score:12000', 'bank:6000', 'flips:3', 'spin:720', 'linked:5'], alaska: ['beers:5'], park: ['rail:3', 'board:1'], trees: ['near:1', 'log:1'] };
export function dayGoals(m, date) { let h = 2166136261; for (const c of `${date}goals`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const pick = (l, k) => l[(h >>> k) % l.length]; return [pick(DAY.easy, 3), pick(DAY[m.kind] ? [...DAY[m.kind], ...DAY.learn.slice(0, 3)] : DAY.learn, 9), pick(DAY.hard, 15)]; }
export const setAt = (m, page) => { const all = setsOf(m), i = all.findIndex((s) => !s.every((id) => page?.goals?.[id])); return { i: i < 0 ? all.length - 1 : i, of: all.length, all: i < 0 }; };
export const idsOf = (m, page) => (m?.daily ? dayGoals(m, m.date || '') : setsOf(m)[setAt(m, page).i]);
export const goalsOf = (m, page) => idsOf(m, page).map((id) => ({ ...goal(id), done: !!page?.goals?.[id] }));
const KEY = 'video-part-book';
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
// Takes any save from versions 2 to 6, or half a one, and hands back something the game can stand on. Nothing earned is dropped.
export function mend(b) {
  if (!plain(b)) return {}; for (const k of Object.keys(b)) { const p = b[k]; if (k === '__proto__' || !plain(p)) { if (Number.isFinite(p) && p > 0 && k !== '_') b[k] = { best: Math.round(p), goals: {}, ...(WAS[k] && { stars: wonThen(k, p) }) }; else delete b[k]; continue; } if (k === '_') { if (!plain(p.rode)) p.rode = {}; if (!plain(p.badges)) p.badges = {}; if (typeof p.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(p.day)) p.day = null; continue; }
    p.best = Number.isFinite(+p.best) && +p.best > 0 ? Math.round(+p.best) : 0; if (Array.isArray(p.goals)) p.goals = Object.fromEntries(p.goals.filter((g) => typeof g === 'string').map((g) => [g, 1])); else if (!plain(p.goals)) p.goals = {}; if ('reels' in p) p.reels = Array.isArray(p.reels) ? [...new Set(p.reels.filter((n) => Number.isInteger(n) && n >= 0 && n < 5))] : []; if (!('stars' in p) && WAS[k] && p.best) p.stars = wonThen(k, p.best); if ('stars' in p) p.stars = Math.max(0, Math.min(3, p.stars | 0)); } return heirs(b);
}
// The six zones took the places of older mountains: each takes over the page of the one before it. Done once, nothing is lost.
function heirs(b) {
  for (const [old, now] of Object.entries(HEIR)) { if (plain(b[old])) { join(b, { [now]: b[old] }); delete b[old]; } if (b._?.rode?.[old]) { b._.rode[now] = 1; delete b._.rode[old]; } }
  return b;
}
export function loadBook() { let raw = null; try { raw = localStorage.getItem(KEY); return mend(JSON.parse(raw)); } catch { if (raw) try { localStorage.setItem(`${KEY}-broken`, raw); } catch { /* storage may be blocked */ } return {}; } } // a save that cannot be read is put aside, not thrown away
// Another tab may have saved since this one looked: the better of the two is kept, never less than either.
export function join(b, o) {
  for (const k of Object.keys(o)) { const p = o[k], q = b[k]; if (k === '__proto__' || !plain(p)) continue; if (!plain(q)) { b[k] = p; continue; } if (k === 'daily' && p.date !== q.date) { if (String(p.date) > String(q.date)) b[k] = p; continue; } // another day's page is not this one's
    const newer = k === '_' && p.day !== q.day ? ((p.day || '') > (q.day || '') ? p : q).streak : null; if (Number.isFinite(newer)) q.streak = p.streak = newer; // a streak belongs to the last day ridden
    for (const f of Object.keys(p)) { const v = p[f], w = q[f]; if (f === '__proto__') continue; if (w === undefined || w === null) q[f] = v; else if (f === 'day') { if (v > w) q[f] = v; } else if (Number.isFinite(v) && Number.isFinite(w)) q[f] = Math.max(v, w); else if (Array.isArray(v) && Array.isArray(w)) q[f] = [...new Set([...w, ...v])]; else if (plain(v) && plain(w)) for (const n of Object.keys(v)) if (n !== '__proto__' && (w[n] === undefined || (Number.isFinite(v[n]) && v[n] > w[n]))) w[n] = v[n]; } } return b;
}
export function saveBook(b) { try { const now = localStorage.getItem(KEY); if (now) join(b, mend(JSON.parse(now))); } catch { /* nothing to join */ } try { localStorage.setItem(KEY, JSON.stringify(b)); return true; } catch { return false; } } // storage may be blocked: the ride goes on
// Marks what this ride added. Returns { stars, hadStars, fourth, had4, goals: [{text, done, fresh}], best, was, record, medal, before, setDone }.
export function settle(book, mountain, run) {
  const page = book[mountain.id] ||= { best: 0, goals: {} }; page.goals ||= {}; const was = page.best || 0, before = setAt(mountain, page);
  const reels = keepReels(book, mountain, run), seen = Object.create(run, { found: { value: page.reels || [] } }); // reels found on other days count too
  const goals = goalsOf(mountain, page).map((g) => { const now = ridden(run) && !!g.met(seen); if (now) page.goals[g.id] = 1; return { id: g.id, text: g.text, done: g.done || now, fresh: now && !g.done }; });
  const record = run.hype.points > was && was > 0; const stars = starsOf(run.hype.points, mountain), hadStars = starsIn(book, mountain), had4 = fourthIn(book, mountain); { const l = [...new Set([...(page.named || []), ...facts(run).named])]; if (l.length) page.named = l; } page.best = Math.max(was, run.hype.points); page.stars = Math.max(hadStars, stars); const fourth = fourthOf(run.hype.points, mountain); if (fourth || had4) page.fourth = 1;
  return { stars, hadStars, fourth, had4, goals, was, best: page.best, record, medal: medalFor(run.hype.points, mountain), medals: medalsOf(mountain), reels, before, setDone: goals.some((g) => g.fresh) && goals.every((g) => g.done) };
}
