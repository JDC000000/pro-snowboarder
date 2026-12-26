// The rules of the shared leaderboard, apart from where it is kept, so they can be tried without a network.
// One small file for each board: { rows: [{ name, points, trick, secs, at }], day, writes }. Best first.
import { createHash } from 'node:crypto';
export const BOARDS = ['x-games', 'seymour', 'callahan', 'peak-chair', 'backcountry'];
// The mountains these took the place of: an old copy of the game still asks for them, and their scores stand on the new board.
export const HEIR = { 'second-shift': 'x-games', 'last-light': 'seymour', grouse: 'seymour', 'needle-and-thread': 'seymour', 'broken-stairs': 'callahan', 'the-undertaker': 'peak-chair', 'the-far-teeth': 'backcountry' }, WAS = Object.fromEntries(Object.entries(HEIR).map(([a, b]) => [b, a]));
export const MOST = 50, EACH = 3, A_DAY = 250, A_SEC = 1400; // rows kept, rows for one name, saves a day on one board, more points a second than anyone can make
export const TOP = 160000, topOf = () => TOP; // more than anyone can make on any hill
export const LIMITS = { asks: 90, saves: 200, reads: 6000, writes: 1500, groups: 8 }; // for one sender: questions a minute, scores a day, private groups a day; ten friends in one house are one sender. For one copy of the server: trips to the store a day, so a flood costs cents, not dollars
const RUDE = /f+u+c+k|s+h+i+t(?!a|o)|(?<!s)c+u+n+t|b+i+t+c+h|n+i+g+(e+r|g*a(?!m))|f+a+g+(o+t)?\b|n+a+z+i(?!r|m|a)|h+i+t+l+e+r|w+h+o+r+e|s+l+u+t|p+e+n+i+s|v+a+g+i+n+a|p+o+r+n/;
const plain = (s) => s.normalize('NFKD').toLowerCase().replace(/[013457@$!]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]).replace(/[^a-z]/g, '');
// Word by word, so two honest names side by side do not make a third; letters spelled out one at a time are read as one word
const rude = (n) => { const w = n.split(/\s+/); return w.some((q) => RUDE.test(plain(q))) || (w.length > 2 && w.every((q) => plain(q).length <= 2) && RUDE.test(plain(n))); };
export const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
const DAY = 864e5, whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

// Which board is meant, or null. A board of the day is open from a day before to a day after, so every time zone has its own today.
export function boardFor(m, day, now) {
  if (typeof m === 'string' && Object.hasOwn(HEIR, m)) m = HEIR[m]; if (BOARDS.includes(m) && !day) return m; if (m !== 'daily' || typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day)) return null;
  const t = Date.parse(`${day}T12:00:00Z`); return Number.isFinite(t) && dayOf(t) === day && Math.abs(t - now) < 1.6 * DAY ? `daily-${day}` : null;
}
export function cleanName(s) { // a name fit for a board, or '' when there is none
  if (typeof s !== 'string' || s.length > 60) return ''; const n = [...s.normalize('NFC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/[^\p{L}\p{M}\p{N} .'&!?_-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('').trim(); return !/[\p{L}\p{N}]/u.test(n) ? '' : rude(n) ? 'Rider' : n;
}
// A score as it came in, made safe, or null when no ride could have made it.
export function cleanRow(b, now, top = topOf(b?.m)) {
  if (!b || typeof b !== 'object' ) return null;
  const name = cleanName(b.name), trick = typeof b.trick === 'string' ? b.trick.replace(/[^\p{L}\p{N} .,'°+-]/gu, '').slice(0, 48) : '';
  if (!name || !whole(b.points, 1, top) || typeof b.secs !== 'number' || !(b.secs >= 8 && b.secs <= 400) || b.points / b.secs > A_SEC) return null;
  return { name, points: b.points, trick, secs: Math.round(b.secs * 100) / 100, at: now };
}
const same = (a, b) => a.name === b.name && a.points === b.points && a.secs === b.secs, key = (n) => n.toLowerCase();
export const rankOf = (rows, p) => 1 + rows.filter((r) => r.points > p).length;
// Puts a row in. changed: the file must be written. full: this board has had its saves for today.
export function enter(file, row, now) {
  const f = file || { rows: [] }, today = dayOf(now), writes = f.day === today ? f.writes | 0 : 0, rank = rankOf(f.rows, row.points); if (f.rows.some((r) => same(r, row))) return { file: f, rank, changed: false }; // the same save sent twice
  const mine = {}, rows = [...f.rows, row].sort((a, b) => b.points - a.points || a.at - b.at).filter((r) => (mine[key(r.name)] = (mine[key(r.name)] || 0) + 1) <= EACH).slice(0, MOST);
  if (!rows.includes(row)) return { file: f, rank, changed: false }; if (writes >= A_DAY) return { file: f, rank, changed: false, full: true }; return { file: { rows, day: today, writes: writes + 1 }, rank, changed: true };
}
export const shown = (f) => (f?.rows || []).map(({ name, points, trick, at }) => ({ name, points, trick, at }));

// ---- The week: a private board for a group of friends. Its name is all there is to it, SENDIT-20261226: six letters and the day it opens, so nothing is made on the server beforehand.
// One small file for a group, not one for each zone: a standing is one read, and a name is taken for all five zones in the same write that files the score.
// { riders: [{ name, key, at, best: { zone: [points, trick, at] } }], news: [{ at, who, past, place }], day, writes }. key: the hash of a random word kept on that rider's device. It never goes out.
export const WEEK = { days: 7, riders: 60, names: 3, ahead: 14, back: 21, writes: 700, news: 20 }; // names: how many one device may hold. writes: for one group in one day
const ZERO = 7 * 36e5, stamp = (t) => new Date(t - ZERO).toISOString().slice(0, 10); // Vancouver stands seven hours behind the whole year since 2026
export function weekFor(c, now) { // the group meant, or null
  const m = typeof c === 'string' && /^([A-Z]{6})-(\d{4})(\d\d)(\d\d)$/.exec(c); if (!m) return null; const day = `${m[2]}-${m[3]}-${m[4]}`, noon = Date.parse(`${day}T12:00:00Z`); if (!Number.isFinite(noon) || dayOf(noon) !== day) return null;
  const away = Math.round((noon - Date.parse(`${stamp(now)}T12:00:00Z`)) / DAY), opens = Date.parse(`${day}T00:00:00Z`) + ZERO, closes = opens + WEEK.days * DAY; if (away > WEEK.ahead || away < -WEEK.back) return null;
  return { id: `week/${c}`, code: m[1], day, opens, closes, state: now < opens ? 'soon' : now < closes ? 'on' : 'over' };
}
const totalOf = (q) => BOARDS.reduce((n, z) => n + (q.best[z]?.[0] || 0), 0), lastOf = (q) => Math.max(0, ...Object.values(q.best).map((b) => b[2])), order = (l) => [...l].sort((a, b) => totalOf(b) - totalOf(a) || lastOf(a) - lastOf(b) || a.at - b.at); // the same total: whoever had it first
const hash = (k) => createHash('sha256').update(`washed ${k}`).digest('hex').slice(0, 24);
// Lets a name in, and files a score under it when there is one. zone null: only the name. no: why it was refused.
export function ride(file, { name, key: k, zone = null, points = 0, trick = '' }, now) {
  const f = file || { riders: [], news: [] }, today = dayOf(now), writes = f.day === today ? f.writes | 0 : 0, mine = hash(k), same = (q) => key(q.name) === key(name); let me = f.riders.find(same), riders = f.riders; const no = (why) => ({ file: f, changed: false, no: why });
  if (me && me.key !== mine) return no('taken'); if (me && (!zone || (me.best[zone]?.[0] || 0) >= points)) return { file: f, changed: false };
  if (!me) { const held = riders.filter((q) => q.key === mine), idle = held.find((q) => !totalOf(q)); if (idle) riders = riders.filter((q) => q !== idle); else if (held.length >= WEEK.names) return no('names'); if (riders.length >= WEEK.riders) return no('group is full'); } // a name nobody rode under yet is only changed
  if (writes >= WEEK.writes) return no('full'); const was = order(riders); me = me ? { ...me, best: { ...me.best } } : { name, key: mine, at: now, best: {} }; if (zone) me.best[zone] = [points, trick, now]; riders = [...riders.filter((q) => !same(q)), me];
  const now2 = order(riders), a = was.findIndex(same), b = now2.indexOf(me), past = (a < 0 ? was : was.slice(0, a)).filter((q) => now2.indexOf(q) > b && totalOf(q)), news = zone && past.length ? [{ at: now, who: name, past: past.slice(0, 3).map((q) => q.name), place: b + 1 }, ...f.news].slice(0, WEEK.news) : f.news;
  return { file: { riders, news, day: today, writes: writes + 1 }, changed: true };
}
export const standing = (w, f, now) => ({ code: w.code, day: w.day, opens: w.opens, closes: w.closes, riders: order(f?.riders || []).map((q) => ({ name: q.name, total: totalOf(q), best: Object.fromEntries(Object.entries(q.best).map(([z, b]) => [z, b.slice(0, 2)])) })), news: (f?.news || []).filter((q) => q.at > Math.min(now, w.closes) - DAY) });

// The answers. store: { read(id) -> { file, tag } , write(id, file, tag) -> true, or false when someone else was first }. Returns [status, body, seconds it may be kept by the network].
export function makeTable(store, clock = Date.now) {
  const near = new Map(), full = new Map(), KEEP = 10000; // what this copy of the server read a moment ago, and the boards that have had their day
  let day0 = '', day = {}, minute = 0, asks = new Map(), saves = new Map(), groups = new Map(), line = new Map(); // counted in memory only: who asked is never written down
  const more = (l, k) => { if (l.size > 5000) l.clear(); l.set(k, (l.get(k) || 0) + 1); return l.get(k); };
  const busy = (who) => { const t = clock(), d = dayOf(t); if (d !== day0) { day0 = d; day = { reads: 0, writes: 0 }; saves.clear(); full.clear(); near.clear(); groups.clear(); } if (Math.floor(t / 60000) !== minute) { minute = Math.floor(t / 60000); asks.clear(); } return more(asks, who) > LIMITS.asks; };
  const LATER = [429, { error: 'too many, try later' }, 0], read = (id) => { day.reads++; return store.read(id); };
  const nap = (k) => new Promise((ok) => setTimeout(ok, 40 * 2 ** Math.min(k, 4) * (0.5 + Math.random())));
  const strange = (who, id) => { let g = groups.get(who); if (!g) { if (groups.size > 5000) groups.clear(); groups.set(who, g = new Set()); } if (g.has(id)) return false; if (g.size >= LIMITS.groups) return true; g.add(id); return false; };
  const keep = (id, file) => { if (near.size > 500) near.clear(); near.set(id, { file, t: clock() }); };
  // One file, changed by whoever comes: read, change, write only if nobody was in between, else again. Those on this copy of the server wait for each other, so only strangers can collide.
  async function change(id, tries, how) {
    const before = line.get(id), me = (async () => { await before?.catch(() => {}); for (let k = 0; k < tries; k++) {
      if (day.reads >= LIMITS.reads || day.writes >= LIMITS.writes) return null; const { file, tag } = await read(id), r = how(file); if (r.changed) day.writes++; if (!r.changed || await store.write(id, r.file, tag)) { keep(id, r.file); return r; } await nap(k); } return undefined; })();
    line.set(id, me); try { return await me; } finally { if (line.get(id) === me) line.delete(id); } // null: enough for today. undefined: too busy
  }
  async function group(b, row, who) { // the week's part of a save: { week } or { no }
    const w = weekFor(b.c, clock()); if (!w) return { no: 'group' }; if (w.state === 'over') return { no: 'over' }; if (row && w.state !== 'on') return { no: 'soon' };
    if (typeof b.k !== 'string' || !/^[a-z0-9]{16,40}$/.test(b.k)) return { no: 'key' }; if (strange(who, w.id)) return { no: 'later' }; const zone = row ? boardFor(b.m, '', clock()) : null, name = row ? row.name : cleanName(b.name); if (!name || (row && !zone)) return { no: 'name' };
    let r; try { r = await change(w.id, 12, (f) => ride(f, { name, key: b.k, zone, points: row?.points, trick: row?.trick }, clock())); } catch (e) { console.error('week', e?.name, e?.message); } if (!r) return { no: 'later' }; const week = standing(w, r.file, clock()); return r.no ? { no: r.no, week } : { week, name };
  }
  return {
    async get(m, on, who = '') {
      if (busy(who)) return LATER; const id = boardFor(m, on, clock()); if (!id) return [400, { error: 'no such board' }, 3600];
      const q = near.get(id); if (q && clock() - q.t < KEEP) return [200, { scores: shown(q.file) }, 15]; if (day.reads >= LIMITS.reads * 0.8) return q ? [200, { scores: shown(q.file) }, 60] : LATER; const { file } = await read(id); keep(id, file); return [200, { scores: shown(file) }, 15];
    },
    async week(c, who = '') { // how a group stands
      if (busy(who)) return LATER; const w = weekFor(c, clock()); if (!w) return [400, { error: 'no such group' }, 3600]; const say = (file, s) => [200, { week: standing(w, file, clock()) }, s];
      const q = near.get(w.id); if (q && clock() - q.t < KEEP) return say(q.file, 5); if (strange(who, w.id)) return LATER; if (day.reads >= LIMITS.reads * 0.8) return q ? say(q.file, 60) : LATER; const { file } = await read(w.id); keep(w.id, file); return say(file, w.state === 'over' ? 300 : 5);
    },
    async post(b, who = '') {
      if (busy(who)) return LATER; if (b?.join === 1) { if (more(saves, who) > LIMITS.saves) return LATER; const g = await group(b, null, who); return g.no === 'later' ? LATER : [g.no ? 409 : 200, { ok: !g.no, ...g }, 0]; }
      const now = clock(), id = boardFor(b?.m, b?.day, now), row = cleanRow(b, now); if (!id || !row) return [400, { error: 'not a score' }, 0];
      if (more(saves, who) > LIMITS.saves) return LATER; const [g, r] = await Promise.all([b.c !== undefined && !b.day ? group(b, row, who) : null, b.only === 1 ? 0 : full.has(id) ? { full: 1 } : change(id, 5, (f) => enter(f, row, now))]), also = g ? { group: g } : {}; // both at once; the group's counts even on a day when the open board is full. only: this score is on the open board already
      if (b.only === 1) return g ? [g.no === 'later' ? 429 : g.no ? 409 : 200, { ok: !g.no, ...also }, 0] : [400, { error: 'not a score' }, 0]; if (r === null) return [429, { ...LATER[1], ...also }, 0]; if (!r) return [503, { error: 'busy', ...also }, 0];
      if (r.full) { full.set(id, 1); return [429, { error: 'this board is full for today', ...also }, 0]; } return [200, { ok: true, rank: r.rank, scores: shown(r.file), ...also }, 0];
    },
  };
}
