// A reason to come back: rider level, what it opens, career feats, the mountain of the day. Plain sums on the saved book, no page.
import { settle, medalFor, MEDALS, medalsOf, facts, setAt, goalsOf, starsIn } from './goals.js';
import { reelsOf, REELS } from './picks.js';
import { MOUNTAINS } from './terrain.js';
const ALL = MOUNTAINS.length, GONE = 'the-long-quiet'; // GONE: a mountain of versions 4 and 5. Its page stays in old books, so what was won there still counts
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][ALL] || ALL;
export const LEVELS = ['Day ticket', 'First chair', 'Weekender', 'Side hitter', 'Season pass', 'Tree finder', 'Lip hunter', 'Storm rider', 'Line picker', 'Park regular', 'Night rider', 'Ridge walker', 'Dawn patrol', 'Spine rider', 'Road tripper', 'Film crew', 'Cover shot', 'Opening part', 'Closing part', 'Living legend'];
// Points of experience to reach a level. The first comes on the first ride, the fifth on about the sixth, the tenth on about the twentieth, the twentieth on about the eightieth.
export const need = (level) => { if (level < 4) return [0, 0, 300, 1000][level] || 0; const m = level - 4; return 2100 + 1250 * m + 25 * m * (m - 1); };
const needWas = (level) => { const k = level - 1; return 100 * k + 37.5 * k * (k + 1); }; // the easier ladder of the first version 4: nobody loses a level over it
export function levelOf(xp = 0) { let l = 1; while (xp >= need(l + 1)) l++; const from = need(l), to = need(l + 1); return { level: l, name: LEVELS[Math.min(l, LEVELS.length) - 1], from, to, part: (xp - from) / (to - from), left: Math.ceil(to - xp) }; }
// the part of the book that is about the rider, not a mountain. Older books have none: their records count toward it.
export function career(book) {
  if (!book._ || typeof book._ !== 'object') { let xp = 0, golds = 0; for (const k in book) { const p = book[k]; if (!p || typeof p !== 'object') continue; xp += Object.keys(p.goals || {}).length * 150 + MEDALS.filter((m) => p.best >= m[1]).length * 100; if (medalFor(p.best || 0) === 'gold') golds++; } book._ = { xp, golds, ladder: 2 }; }
  const c = book._; if (c.ladder !== 2) { let l = 1; const xp = +c.xp || 0; while (l < 60 && xp >= needWas(l + 1)) l++; c.xp = Math.round(need(l) + (need(l + 1) - need(l)) * Math.min(1, (xp - needWas(l)) / (needWas(l + 1) - needWas(l)))); c.ladder = 2; } for (const k of ['xp', 'rides', 'rails', 'gaps', 'escapes', 'stomps', 'flips', 'golds', 'sets', 'days', 'streak', 'reels', 'plats', 'medals']) if (!Number.isFinite(c[k])) c[k] = 0; if (!c.rode || typeof c.rode !== 'object') c.rode = {}; if (!c.badges || typeof c.badges !== 'object') c.badges = {}; c.day ||= null; return c;
}
export const FEATS = {
  escape: ['Outrun two avalanches', (c) => c.escapes, 2], flips: ['Land ten flips', (c) => c.flips, 10], rails: ['Slide ten rails', (c) => c.rails, 10], gold: ['Win three stars on a mountain', (c) => c.golds, 1],
  gaps: ['Clear three crevasses', (c) => c.gaps, 3], sets: ['Finish three sets of goals', (c) => c.sets, 3], everywhere: ['Ride five different mountains', (c) => Object.keys(c.rode).length, 5], stomps: ['Stomp twenty landings', (c) => c.stomps, 20],
  plat: ['Win a star nobody told you about', (c) => c.plats, 1], medals: [`Win a star on ${COUNT} mountains`, (c) => c.medals, ALL],
};
// Who gets what and when. The first five outfits, three boards and one style are there from the start.
// 'reels:<mountain>' opens when all five film reels there are found.
const WAY = { kit: { free: 5, by: [2, 'escape', 4, 'reels:last-light', 7, 'gold', 9, 'reels:second-shift', 12, 15, 'plat', 18] }, board: { free: 3, by: [3, 'reels:broken-stairs', 'rails', 6, 'reels:the-far-teeth', 'gaps', 11, 'reels:needle-and-thread', 'everywhere', 14, 17, 20] }, style: { free: 1, by: [5, 'reels:the-undertaker', 'medals'] } };
const PLACE = Object.fromEntries(MOUNTAINS.map((m) => [m.id, m.name]));
const feat = (by) => (FEATS[by] || [`Find all five film reels on ${PLACE[by.slice(6)]}`, (c, book) => Math.max(reelsOf(book, by.slice(6)).length, by === 'reels:the-undertaker' && reelsOf(book, GONE).length >= REELS ? REELS : 0), REELS]);
export function locks(names) { // { kit: [...], board: [...], style: [...] } → everything that has to be earned
  const out = []; for (const kind in WAY) (names[kind] || []).forEach((name, i) => { const w = WAY[kind], by = w.by[i - w.free]; if (i >= w.free && by) out.push({ kind, i, name, by, text: typeof by === 'number' ? `Reach level ${by}` : feat(by)[0] }); }); return out;
}
export const isOpen = (book, l) => { const c = career(book); return typeof l.by === 'number' ? levelOf(c.xp).level >= l.by : feat(l.by)[1](c, book) >= feat(l.by)[2]; };
export function lockOn(book, names, kind, i) { const l = locks(names).find((q) => q.kind === kind && q.i === i); if (!l || isOpen(book, l)) return null; const f = typeof l.by === 'string' && feat(l.by); return { ...l, text: f && f[2] > 1 ? `${l.text}. ${Math.min(f[2], f[1](career(book), book))} of ${f[2]} so far` : l.text }; }

export const totalStars = (book, list) => list.reduce((n, m) => n + starsIn(book, m), 0);

export const dayName = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayNumber = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export function today(date, made, list) { // the day's mountain; before the terrain can make one, a familiar one in a different light
  let m = null; try { m = made?.(date); } catch (e) { console.warn('no mountain today', e.message); } const k = dayNumber(date); if (!m) m = { ...list[k % list.length], mood: ['bluebird', 'storm', 'sunset', 'night'][k % 4], snow: ['powder', 'spring', 'packed', 'ice', 'powder'][k % 5] }; return { ...m, id: 'daily', daily: true, date };
}
export function dayPage(book, date) { const c = career(book); if (book.daily?.date !== date) book.daily = { date, best: 0, goals: {} }; book.daily.goals ||= {}; const gap = c.day ? dayNumber(date) - dayNumber(c.day) : 9; return { page: book.daily, streak: gap <= 1 && gap >= 0 ? c.streak : 0, rode: gap === 0 }; }

// Pays out a ride. Returns settle()'s answer plus { gain: [{ text, n }], xp, from, to, opened, streak }.
export function payout(book, mountain, run, names = {}) {
  const c = career(book), had = locks(names).filter((l) => isOpen(book, l)).map((l) => l.kind + l.i), from = { xp: c.xp, ...levelOf(c.xp) }, f = facts(run); let day = null; if (mountain.daily) day = dayPage(book, mountain.date);
  const r = settle(book, mountain, run), gain = [], pay = (text, v) => { v = Math.round(v); if (v > 0) gain.push({ text, n: v }); }, rode = run.stats.down > 0.12 ? Math.min(1, (run.worked ?? 9) / 5) : 0; // a run given up at the top, or one nobody steered, teaches nothing
  pay('The ride', rode * (25 + 25 * Math.min(1, run.stats.down) + 0.8 * run.score.score)); pay('Points', rode * Math.min(250, run.hype.points / 120));
  if (r.reels.fresh.length) { c.reels += r.reels.fresh.length; pay(r.reels.fresh.length > 1 ? `${r.reels.fresh.length} film reels` : 'Film reel', 60 * r.reels.fresh.length); } if (r.reels.full) pay(`Every reel on ${mountain.name || 'this mountain'}`, 300);
  const worth = [60, 100, 160]; r.goals.forEach((g, i) => { if (g.fresh) pay(g.text, worth[i] || 100); }); if (r.setDone) { pay(mountain.daily ? 'All three of the day' : 'Set finished', 150); if (!mountain.daily) c.sets++; }
  for (const m of medalsOf(mountain)) if (run.hype.points >= m[1] && r.was < m[1]) { pay({ platinum: 'The fourth star', gold: 'Third star', silver: 'Second star', bronze: 'First star' }[m[0]], { platinum: 400, gold: 200, silver: 120, bronze: 60 }[m[0]]); if (m[0] === 'gold') c.golds++; if (m[0] === 'platinum') c.plats++; if (m[0] === 'bronze' && !mountain.daily) c.medals++; }
  if (day && !day.rode) { c.streak = day.streak + 1; c.day = mountain.date; c.days++; pay(c.streak > 1 ? `${c.streak} days in a row` : 'Mountain of the day', 100 + 20 * Math.min(5, c.streak - 1)); }
  c.rides++; c.rails += f.rails; c.gaps += f.gaps; c.stomps += Math.max(f.stomps, f.tricks.filter((t) => t.landing === 'clean' && t.airTime > 1).length); c.flips += f.tricks.filter((t) => t.flips).length; if (run.escaped) c.escapes++; if (!mountain.daily) c.rode[mountain.id] = 1;
  const xp = gain.reduce((s, g) => s + g.n, 0); c.xp += xp; return { ...r, gain, xp, from, to: { xp: c.xp, ...levelOf(c.xp) }, opened: locks(names).filter((l) => isOpen(book, l) && !had.includes(l.kind + l.i)), streak: mountain.daily ? c.streak : 0 };
}
// The thing closest to being won next, in words.
export function nextUp(book, names, mountain) {
  const c = career(book), L = levelOf(c.xp), all = [], shut = locks(names).filter((l) => !isOpen(book, l));
  const lv = shut.filter((l) => typeof l.by === 'number').sort((p, q) => p.by - q.by)[0]; if (lv) { const at = need(lv.by); all.push({ part: c.xp / at, text: `${lv.name} opens at level ${lv.by}`, more: `${Math.ceil(at - c.xp)} to go`, lock: lv }); }
  for (const l of shut) if (typeof l.by === 'string') { const q = feat(l.by), have = q[1](c, book); if (have) all.push({ part: have / q[2], text: `${q[0]} for ${l.name}`, more: `${have} of ${q[2]}`, lock: l }); }
  const g = mountain && goalsOf(mountain, book[mountain.id]).find((q) => !q.done); if (g) all.push({ part: 0.45, text: g.text, more: 'Open goal' });
  return all.sort((p, q) => q.part - p.part)[0] || { part: L.part, text: `Level ${L.level + 1}`, more: `${L.left} to go` };
}
export { setAt };
