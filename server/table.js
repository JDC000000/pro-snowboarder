// The rules of the shared leaderboard, apart from where it is kept, so they can be tried without a network.
// One small file for each board: { rows: [{ name, points, trick, secs, at }], day, writes }. Best first.
import { createHash } from 'node:crypto';
export const BOARDS = ['x-games', 'seymour', 'callahan', 'peak-chair', 'backcountry'];
// The mountains these took the place of: an old copy of the game still asks for them, and their scores stand on the new board.
export const HEIR = { 'second-shift': 'x-games', 'last-light': 'seymour', grouse: 'seymour', 'needle-and-thread': 'seymour', 'broken-stairs': 'callahan', 'the-undertaker': 'peak-chair', 'the-far-teeth': 'backcountry' }, WAS = Object.fromEntries(Object.entries(HEIR).map(([a, b]) => [b, a]));
export const MOST = 50, EACH = 3, A_DAY = 500, A_SEC = 1700; // rows kept, rows for one name, saves a day on one board, more points a second than anyone can make
export const TOP = 200000, topOf = () => TOP; // more than anyone can make on any hill
export const LIMITS = { asks: 600, saves: 12000, reads: 60000, writes: 12000, groups: 8, names: 40 }; // for one sender: questions a minute, scores a day, private groups a day, new names a day on everybody's week; thirty friends in one house are one sender, for hours (tests/v22-load.test.mjs). For one copy of the server: trips to the store a day, so a flood costs cents, not dollars
const RUDE = /f+u+c+k|s+h+i+t(?!a|o)|(?<!s)c+u+n+t|b+i+t+c+h|n+i+g+(e+r|g*a(?!m))|f+a+g+(o+t)?\b|n+a+z+i(?!r|m|a)|h+i+t+l+e+r|w+h+o+r+e|s+l+u+t|p+e+n+i+s|v+a+g+i+n+a|p+o+r+n|a+s+s+h+o+l+e|d+i+c+k+h+e+a+d|(?<!s)w+a+n+k|t+w+a+t(?!t)|r+a+p+i+s+t/;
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
export function enter(file, row, now, sure = false) { // sure: the owner puts it up, whatever the day has had
  const f = file || { rows: [] }, today = dayOf(now), writes = f.day === today ? f.writes | 0 : 0, rank = rankOf(f.rows, row.points); if (f.rows.some((r) => same(r, row))) return { file: f, rank, changed: false }; // the same save sent twice
  const mine = Object.create(null), rows = [...f.rows, row].sort((a, b) => b.points - a.points || a.at - b.at).filter((r) => (mine[key(r.name)] = (mine[key(r.name)] || 0) + 1) <= EACH).slice(0, MOST);
  if (!rows.includes(row)) return { file: f, rank, changed: false }; if (writes >= A_DAY && !sure) return { file: f, rank, changed: false, full: true }; return { file: { rows, day: today, writes: writes + 1 }, rank, changed: true };
}
export const shown = (f) => (f?.rows || []).map(({ name, points, trick, at }) => ({ name, points, trick, at }));

// ---- The week: a private board for a group of friends. Its name is all there is to it, SENDIT-20261226: six letters and the day it opens, so nothing is made on the server beforehand.
// One small file for a group, not one for each zone: a standing is one read, and a name is taken for all five zones in the same write that files the score.
// { riders: [{ name, key, at, best: { zone: [points, trick, at] } }], news: [{ at, who, past, place }], day, writes }. key: the hash of a random word kept on that rider's device. It never goes out.
export const WEEK = { days: 7, riders: 60, names: 3, ahead: 14, back: 21, writes: 700, news: 20 }; // names: how many one device may hold. writes: for one group in one day
// Everybody with the plain link rides in one week of its own, WASHED, a new one every Saturday. There one key is one rider, and a name stays with its key from week to week.
// Its file has two things more: held: [{ name, key, seen }], names from earlier weeks that have not ridden in this one, and last: { day, top, zones }, how the week before ended.
export const OPEN = { code: 'WASHED', first: '2026-12-26', riders: 150, writes: 1500, held: 400, weeks: 8, keep: 26 * 7 }; // weeks: how far back to look for the last one anybody rode. keep: days a name is held for someone who stays away
const ZERO = 7 * 36e5, stamp = (t) => new Date(t - ZERO).toISOString().slice(0, 10), noonOf = (day) => Date.parse(`${day}T12:00:00Z`), openId = (day) => `week/${OPEN.code}-${day.replaceAll('-', '')}`; // Vancouver stands seven hours behind the whole year since 2026
// The first contest got two days more (Jon, Dec 29, 2026): it ends Sunday January 3 at midnight, and the week after it starts only then. src/week.js says the same.
const LONG = { day: OPEN.first, more: 2 }, nextDay = (day) => dayOf(noonOf(day) + WEEK.days * DAY), late = (day) => (day === nextDay(LONG.day) ? LONG.more * DAY : 0), extra = (day) => (day === LONG.day ? LONG.more * DAY : 0);
export function openDay(now) { const first = Date.parse(`${OPEN.first}T00:00:00Z`) + ZERO, day = dayOf(noonOf(OPEN.first) + Math.max(0, Math.floor((now - first) / (WEEK.days * DAY))) * WEEK.days * DAY); return late(day) && now < Date.parse(`${day}T00:00:00Z`) + ZERO + late(day) ? LONG.day : day; } // the day everybody's week of this moment opened
export function weekFor(c, now) { // the group meant, or null
  const m = typeof c === 'string' && /^([A-Z]{6})-(\d{4})(\d\d)(\d\d)$/.exec(c); if (!m) return null; const day = `${m[2]}-${m[3]}-${m[4]}`, noon = noonOf(day); if (!Number.isFinite(noon) || dayOf(noon) !== day) return null;
  const open = m[1] === OPEN.code, from = Date.parse(`${day}T00:00:00Z`) + ZERO; if (open && late(day) && now >= from && now < from + late(day)) return weekFor(`${OPEN.code}-${LONG.day.replaceAll('-', '')}`, now); // a page opened before the two days were added asks for the next week too soon: it still rides in this one
  const away = Math.round((noon - noonOf(stamp(now))) / DAY), opens = from + (open ? late(day) : 0), closes = from + WEEK.days * DAY + (open ? extra(day) : 0), nth = Math.round((noon - noonOf(OPEN.first)) / DAY); if (away > WEEK.ahead || away < -WEEK.back || (open && (nth < 0 || nth % 7))) return null;
  return { id: `week/${c}`, code: m[1], day, opens, closes, open, first: open && !nth, state: now < opens ? 'soon' : now < closes ? 'on' : 'over' };
}
const totalOf = (q) => BOARDS.reduce((n, z) => n + (q.best[z]?.[0] || 0), 0), lastOf = (q) => Math.max(0, ...Object.values(q.best).map((b) => b[2])), order = (l) => [...l].sort((a, b) => totalOf(b) - totalOf(a) || lastOf(a) - lastOf(b) || a.at - b.at); // the same total: whoever had it first
const hash = (k) => createHash('sha256').update(`washed ${k}`).digest('hex').slice(0, 24); export const hashOf = hash;
// Lets a name in, and files a score under it when there is one. zone null: only the name. no: why it was refused. as: the name it now stands under.
export function ride(file, { name, key: k, zone = null, points = 0, trick = '', open = false, rename = false, shut = false, mine = hash(k) }, now) {
  const f = file || { riders: [], news: [] }, today = dayOf(now), writes = f.day === today ? f.writes | 0 : 0, no = (why) => ({ file: f, changed: false, no: why }); let riders = f.riders, held = f.held || [], news = f.news || [], me, fresh = false, moved = false;
  if (open) {
    me = riders.find((q) => q.key === mine); const mark = held.find((q) => q.key === mine), had = me || mark; if (had && !rename) name = had.name; const same = (q) => key(q.name) === key(name) && q.key !== mine; if (riders.some(same) || held.some(same)) return no('taken');
    if (me && me.name !== name) { const was = me.name; moved = true; me = { ...me, name }; riders = riders.map((q) => (q.key === mine ? me : q)); news = news.map((q) => ({ ...q, who: q.who === was ? name : q.who, past: q.past.map((n) => (n === was ? name : n)) })); }
    if (!me) { if (shut) return no('later'); fresh = !mark; held = held.filter((q) => q.key !== mine); if (riders.length >= OPEN.riders) { const idle = riders.filter((q) => !totalOf(q) && now - q.at > DAY).sort((a, b) => a.at - b.at)[0]; if (!idle) return no('group is full'); riders = riders.filter((q) => q !== idle); held = [{ name: idle.name, key: idle.key, seen: today }, ...held].slice(0, OPEN.held); } } // someone who only put a name down gives up the row, not the name
  } else {
    me = riders.find((q) => key(q.name) === key(name)); if (me && me.key !== mine) return no('taken');
    if (!me) { const l = riders.filter((q) => q.key === mine), idle = l.find((q) => !totalOf(q)); if (idle) riders = riders.filter((q) => q !== idle); else if (l.length >= WEEK.names) return no('names'); if (riders.length >= WEEK.riders) return no('group is full'); } // a name nobody rode under yet is only changed
  }
  if (me && !moved && (!zone || (me.best[zone]?.[0] || 0) >= points)) return { file: f, changed: false, as: me.name }; if (writes >= (open ? OPEN : WEEK).writes) return no('full');
  const is = (q) => q.key === mine && key(q.name) === key(name), was = order(riders); me = me ? { ...me, best: { ...me.best } } : { name, key: mine, at: now, best: {} }; if (zone && (me.best[zone]?.[0] || 0) < points) me.best[zone] = [points, trick, now]; riders = [...riders.filter((q) => !is(q)), me];
  const now2 = order(riders), a = was.findIndex(is), b = now2.indexOf(me), past = (a < 0 ? was : was.slice(0, a)).filter((q) => now2.indexOf(q) > b && totalOf(q)); if (zone && past.length) news = [{ at: now, who: name, past: past.slice(0, 3).map((q) => q.name), place: b + 1 }, ...news].slice(0, WEEK.news);
  return { file: { riders, news, day: today, writes: writes + 1, rev: (f.rev | 0) + 1, ...(open && { held, last: f.last || null }) }, changed: true, as: me.name, fresh };
}
// The first page of a new week: who is who from the one before, and how that ended.
export function after(old, day, now) {
  const l = order(old.riders), seen = (q) => (now - noonOf(q.seen)) / DAY < OPEN.keep, zones = {}; for (const z of BOARDS) { const q = l.filter((o) => o.best[z]).sort((a, b) => b.best[z][0] - a.best[z][0] || a.best[z][2] - b.best[z][2])[0]; if (q) zones[z] = { name: q.name, points: q.best[z][0] }; }
  return { riders: [], news: [], rev: 0, held: [...l.map((q) => ({ name: q.name, key: q.key, seen: day })), ...(old.held || [])].filter(seen).slice(0, OPEN.held), last: l[0] && totalOf(l[0]) ? { day, top: l.filter(totalOf).slice(0, 3).map((q) => ({ name: q.name, total: totalOf(q) })), zones } : null };
}
// More riders for everybody's first week, from the setting BOARD_MORE: [[name, { zone: [points, trick] }]]. Shown, never filed. A name somebody rides under stays his.
export function guests(w, riders, text = process.env.BOARD_MORE) {
  if (!text || !w.first) return riders; try {
    const own = new Set(riders.map((q) => key(q.name))), at = w.opens + DAY; return [...riders, ...JSON.parse(text).slice(0, 20).map(([n, best]) => ({ name: cleanName(n), at, best: Object.fromEntries(BOARDS.filter((z) => whole(best?.[z]?.[0], 1, TOP)).map((z) => [z, [best[z][0], String(best[z][1] || '').slice(0, 48), at]])) })).filter((q) => q.name && !own.has(key(q.name)))];
  } catch { return riders; }
}
export const standing = (w, f, now) => ({ code: w.code, day: w.day, opens: w.opens, closes: w.closes, now, rev: f?.rev | 0, ...(w.open && { last: f?.last || null }), riders: order(guests(w, f?.riders || [])).map((q) => ({ name: q.name, total: totalOf(q), best: Object.fromEntries(Object.entries(q.best).map(([z, b]) => [z, b.slice(0, 2)])) })), news: (f?.news || []).filter((q) => q.at > Math.min(now, w.closes) - DAY) });

// The answers. store: { read(id) -> { file, tag } , write(id, file, tag) -> true, or false when someone else was first }. Returns [status, body, seconds it may be kept by the network].
export function makeTable(store, clock = Date.now) {
  const near = new Map(), full = new Map(), KEEP = 10000, OURS = 20000, PATIENCE = 12000; // what this copy of the server read a moment ago, and the boards that have had their day
  let day0 = '', day = {}, minute = 0, asks = new Map(), saves = new Map(), groups = new Map(), line = new Map(), names = new Map(), old = new Map(); // counted in memory only: who asked is never written down
  const more = (l, k) => { if (l.size > 5000) l.clear(); l.set(k, (l.get(k) || 0) + 1); return l.get(k); };
  const busy = (who) => { const t = clock(), d = dayOf(t); if (d !== day0) { day0 = d; day = { reads: 0, writes: 0 }; saves.clear(); full.clear(); near.clear(); groups.clear(); names.clear(); old.clear(); } if (Math.floor(t / 60000) !== minute) { minute = Math.floor(t / 60000); asks.clear(); } return more(asks, who) > LIMITS.asks; };
  const LATER = [429, { error: 'too many, try later' }, 0], read = (id) => { day.reads++; return store.read(id); };
  const nap = (k) => new Promise((ok) => setTimeout(ok, 40 * 2 ** Math.min(k, 4) * (0.5 + Math.random())));
  const strange = (who, w) => { if (w.open) return false; const id = w.id; let g = groups.get(who); if (!g) { if (groups.size > 5000) groups.clear(); groups.set(who, g = new Set()); } if (g.has(id)) return false; if (g.size >= LIMITS.groups) return true; g.add(id); return false; };
  const keep = (id, file) => { if ((near.get(id)?.file?.rev | 0) > (file?.rev | 0)) return; if (near.size > 500) near.clear(); near.set(id, { file, t: clock() }); }; // a slow read never puts an older page over a newer one
  // Everybody's week before anyone has ridden in it: made from the last one that was ridden, once for each copy of the server.
  async function birth(w) {
    if (w.state === 'soon') return null; const had = old.get(w.id); if (had) return had; for (let i = 1; i <= OPEN.weeks; i++) { const day = dayOf(noonOf(w.day) - i * 7 * DAY); if (day < OPEN.first) break; const { file } = await read(openId(day)); if (file?.riders?.length) { const f = after(file, day, clock()); if (clock() - w.opens > 60000) old.set(w.id, f); return f; } } return null;
  }
  // One file, changed by whoever comes: read, change, write only if nobody was in between, else again. Everybody who arrives on this copy of the server while a write is under way goes into the next one together,
  // so twenty people saving in the same second take two or three writes and not twenty. Only another copy of the server can collide.
  function change(id, tries, how, first) {
    return new Promise((ok, no) => { const job = { how, ok, no }, q = line.get(id); if (q) q.push(job); else { const mine = [job]; line.set(id, mine); empty(id, mine, tries, first); } });
  }
  async function empty(id, q, tries, first) { while (q.length) { const jobs = q.splice(0); try { await together(id, jobs, tries, first); } catch (e) { for (const j of jobs) j.no(e); } } line.delete(id); }
  async function together(id, jobs, tries, first) { // null: enough for today. undefined: too busy
    const from = Date.now(), all = (r) => { for (const j of jobs) j.ok(r); };
    for (let k = 0; k < tries && Date.now() - from < PATIENCE; k++) {
      if (day.reads >= LIMITS.reads || day.writes >= LIMITS.writes) return all(null); let { file, tag } = await read(id); if (!file && first) file = await first();
      let changed = false; const out = jobs.map((j) => { const r = j.how(file); if (r.changed) { file = r.file; changed = true; } return r; }); if (changed) day.writes++;
      if (!changed || await store.write(id, file, tag)) { keep(id, file); jobs.forEach((j, i) => j.ok({ ...out[i], file })); return; } await nap(k);
    } all(undefined);
  }
  // A week that is over changed after all: a ride that came in time was written late, or the owner let one count or took one off. The week after it says how it ended, so it hears of it.
  async function ended(w) {
    if (!w?.open || clock() < w.closes) return; const next = openId(nextDay(w.day)); let rev = -1; try { for (let i = 0; i < 3; i++) { const { file } = await read(w.id); if (!file || (file.rev | 0) === rev) return; rev = file.rev | 0; const g = after(file, w.day, clock()); await change(next, 8, (f) => (!f ? { file: g, changed: true } : f.last && f.last.day !== w.day ? { file: f, changed: false } : { file: { ...f, last: g.last, rev: (f.rev | 0) + 1 }, changed: true })); } } catch (e) { console.error('ended', e?.name, e?.message); }
  }
  async function group(b, row, who, came) { // the week's part of a save: { week } or { no }
    const w = weekFor(b.c, clock()); if (!w) return { no: 'group' }; if (w.state === 'over' && came >= w.closes) return { no: 'over', now: clock() }; if (w.state === 'soon' && (row || (w.open && !w.first))) return { no: 'soon', now: clock() };
    if (typeof b.k !== 'string' || !/^[a-z0-9]{16,40}$/.test(b.k)) return { no: 'key' }; if (strange(who, w)) return { no: 'later' }; const zone = row ? boardFor(b.m, '', clock()) : null, name = row ? row.name : cleanName(b.name); if (!name || (row && !zone)) return { no: 'name' };
    let r; try { r = await change(w.id, 12, (f) => ride(f, { name, key: b.k, zone, points: row?.points, trick: row?.trick, open: w.open, rename: b.rename === 1 && !row, shut: (names.get(who) || 0) >= LIMITS.names }, clock()), w.open ? () => birth(w) : null); if (r?.fresh) more(names, who); if (r?.changed && w.state === 'over') await ended(w); } catch (e) { console.error('week', e?.name, e?.message); } if (!r) return { no: 'later' }; const week = standing(w, r.file, clock()); return r.no ? { no: r.no, week } : { week, name: r.as || name };
  }
  const hers = (w, h) => (q) => q.key === h && (w.open || !w.name || key(q.name) === key(w.name)); // a rider's row in a week's file
  return {
    // ---- for the owner and the checks (server/fair.js). stands: what this rider and the others have in one zone now. putUp: a score that waited goes on both boards as it was ridden. takeDown: it comes off again, and left, the best that still counts, comes back.
    async stands(w, h, zone, name = '') { const q = near.get(w.id), { file } = q && clock() - q.t < KEEP ? q : await read(w.id), l = file?.riders || [], is = (o) => o.key === h && (w.open || key(o.name) === key(name)); return { mine: l.find(is)?.best?.[zone] || null, others: l.filter((o) => !is(o)).map((o) => o.best?.[zone]?.[0] || 0).filter(Boolean) }; },
    async before(now) { for (const d of [0, 1]) { const day = dayOf(Math.max(noonOf(OPEN.first), noonOf(openDay(now)) - d * WEEK.days * DAY)), { file } = await read(openId(day)); if (file?.riders?.length) return { c: `${OPEN.code}-${day.replaceAll('-', '')}`, riders: Object.fromEntries(file.riders.filter(totalOf).map((q) => [q.key, q.best])) }; } return null; }, // what everybody's week held the moment the checks began
    async putUp(q) {
      const now = clock(), row = { name: q.n, points: q.p, trick: q.tr, secs: q.secs, at: q.at }; let no = ''; if (q.c && q.h && BOARDS.includes(q.z)) { const w = weekFor(q.c, now); if (!w) no = 'That week is too long ago'; else { const r = await change(w.id, 10, (f) => ride(f, { name: q.n, mine: q.h, zone: q.z, points: q.p, trick: q.tr, open: w.open }, now), w.open ? () => birth(w) : null); if (!r) no = 'The store was busy. Press it again'; else if (r.no) no = { taken: 'That name belongs to somebody else now', 'group is full': 'That board is full' }[r.no] || 'The board would not take it today'; else await ended(w); } }
      if (no) return { no }; if (q.z) { const r = await change(q.z, 10, (f) => enter(f, row, now, true)); if (!r) return { no: 'The store was busy. Press it again' }; } return { ok: true };
    },
    // A name nobody has scored under leaves the week, and is free again. A rider with points is never touched here.
    async dropName(c, name) { const w = weekFor(c, clock()); if (!w) return { no: 'No such week' }; const is = (q) => key(q.name) === key(name) && !totalOf({ best: {}, ...q }); const r = await change(w.id, 10, (f) => { if (f?.riders?.some((q) => key(q.name) === key(name) && totalOf(q))) return { file: f, changed: false, no: 'This rider has points. Remove the rides instead' }; const n = (f?.riders || []).filter((q) => !is(q)), held = (f?.held || []).filter((q) => key(q.name) !== key(name)); return n.length === (f?.riders || []).length && held.length === (f?.held || []).length ? { file: f, changed: false } : { file: { ...f, riders: n, held, rev: (f.rev | 0) + 1 }, changed: true }; }); return !r ? { no: 'The store was busy. Press it again' } : r.no ? { no: r.no } : { ok: true }; },
    async takeDown(q, left = null) {
      const now = clock(), w = q.c && weekFor(q.c, now); if (w) { const r = await change(w.id, 10, (f) => { const me = f?.riders?.find((o) => hers({ ...w, name: q.n }, q.h)(o) && o.best[q.z]?.[0] === q.p); if (!me) return { file: f, changed: false }; const best = { ...me.best }; delete best[q.z]; if (left) best[q.z] = left; return { file: { ...f, riders: f.riders.map((o) => (o === me ? { ...me, best } : o)), news: (f.news || []).filter((o) => o.who !== me.name || Math.abs(o.at - q.at) > 6e4), rev: (f.rev | 0) + 1 }, changed: true }; }); if (!r) return { no: 'The store was busy. Press it again' }; await ended(w); }
      if (q.z) { const r = await change(q.z, 10, (f) => { const rows = (f?.rows || []).filter((o) => !(o.points === q.p && o.secs === q.secs && key(o.name) === key(q.n))); return rows.length === (f?.rows || []).length ? { file: f, changed: false } : { file: { ...f, rows }, changed: true }; }); if (!r) return { no: 'The store was busy. Press it again' }; } return { ok: true };
    },
    async nameOf(k, c) { // the name a key has on everybody's board, or in the private challenge c when he only rides there. { name, c }: c when he is in it
      const t = clock(), h = hashOf(k), w = c === undefined ? null : weekFor(c, t), all = weekFor(`${OPEN.code}-${openDay(t).replaceAll('-', '')}`, t), look = async (v) => { if (!v) return ''; const q = near.get(v.id), is = (o) => o.key === h; let m = q && clock() - q.t < KEEP && (q.file?.riders || []).find(is); if (!m) { if (day.reads >= LIMITS.reads) return ''; let { file } = await read(v.id); if (!file && v.open) file = await birth(v); m = (file?.riders || []).find(is) || (file?.held || []).find(is); } return m ? m.name : ''; };
      const his = await look(all), in1 = w && !w.open ? await look(w) : ''; return in1 ? { name: his || in1, c } : { name: his }; // in a challenge anybody may call himself Kit: the name on everybody's board goes first
    },
    knock: (who = '') => busy(who), // counts one question, true when it is one too many
    async get(m, on, who = '') {
      if (busy(who)) return LATER; const id = boardFor(m, on, clock()); if (!id) return [400, { error: 'no such board' }, 3600];
      const q = near.get(id); if (q && clock() - q.t < KEEP) return [200, { scores: shown(q.file) }, 15]; if (day.reads >= LIMITS.reads * 0.8) return q ? [200, { scores: shown(q.file) }, 60] : LATER; const { file } = await read(id); keep(id, file); return [200, { scores: shown(file) }, 15];
    },
    async week(c, who = '') { // how a group stands
      if (busy(who)) return LATER; const w = weekFor(c, clock()); if (!w) return [400, { error: 'no such group' }, 3600]; const say = (file, s) => [200, { week: standing(w, file, clock()) }, s];
      const s = w.open ? 10 : 5, q = near.get(w.id); if (q && clock() - q.t < (w.open ? OURS : KEEP)) return say(q.file, s); if (strange(who, w)) return LATER; if (day.reads >= LIMITS.reads * 0.8) return q ? say(q.file, 60) : LATER; let { file } = await read(w.id); if (!file && w.open) file = await birth(w); keep(w.id, file); return say(near.get(w.id).file, w.state === 'over' && clock() - w.closes > 6e5 ? 300 : s);
    },
    async post(b, who = '', came = clock()) { // came: when the server first had it
      if (busy(who)) return LATER; if (b?.join === 1) { if (more(saves, who) > LIMITS.saves) return LATER; const g = await group(b, null, who, came); return g.no === 'later' ? LATER : [g.no ? 409 : 200, { ok: !g.no, ...g }, 0]; }
      const now = clock(), id = boardFor(b?.m, b?.day, now), row = cleanRow(b, now); if (!id || !row) return [400, { error: 'not a score' }, 0];
      if (more(saves, who) > LIMITS.saves) return LATER; const [g, r] = await Promise.all([b.c !== undefined && !b.day ? group(b, row, who, came) : null, b.only === 1 ? 0 : full.has(id) ? { full: 1 } : change(id, 8, (f) => enter(f, row, now))]), also = g ? { group: g } : {}; // both at once; the group's counts even on a day when the open board is full. only: this score is on the open board already
      if (b.only === 1) return g ? [g.no === 'later' ? 429 : g.no ? 409 : 200, { ok: !g.no, ...also }, 0] : [400, { error: 'not a score' }, 0]; if (r === null) return [429, { ...LATER[1], ...also }, 0]; if (!r) return [503, { error: 'busy', ...also }, 0];
      if (r.full) { full.set(id, 1); return [429, { error: 'this board is full for today', ...also }, 0]; } return [200, { ok: true, rank: r.rank, scores: shown(r.file), ...also }, 0];
    },
  };
}

// ---- Staying signed in. Safari empties a page's own storage after seven days without a visit, so the riders of a browser are kept in a cookie as well: key.name~key.name, the one riding now first.
// The page's scripts cannot read it, no other rider ever sees it, and ?who=1 gives it back only to the game itself.
export const COOKIE = 'washed_riders', HELD = 8, YEARISH = 400 * 86400;
export const isKey = (k) => typeof k === 'string' && /^[a-z0-9]{16,40}$/.test(k);
export function ridersIn(header) { // the cookie as it came in, made safe
  const v = String(header || '').split(/;\s*/).find((q) => q.startsWith(`${COOKIE}=`)); if (!v) return []; const out = []; for (const q of v.slice(COOKIE.length + 1).split('~').slice(0, HELD)) { const at = q.indexOf('.'), k = q.slice(0, at); let name = ''; try { name = cleanName(decodeURIComponent(q.slice(at + 1))); } catch { /* not ours */ } if (at > 0 && isKey(k) && name && !out.some((o) => o.k === k)) out.push({ k, name }); } return out;
}
export const withRider = (l, k, name) => [{ k, name }, ...l.filter((q) => q.k !== k)].slice(0, HELD);
export const cookieOf = (l) => `${COOKIE}=${l.map((q) => `${q.k}.${encodeURIComponent(q.name)}`).join('~')}; Max-Age=${YEARISH}; Path=/api/scores; HttpOnly; Secure; SameSite=Lax`;
// The two doors to all this: what comes in as a Request goes out as a Response. api/scores.js brings the table and the store.
// One line in the private log for each visit, each name and each score, so that somebody can see that it works: the kind of device, and what the board shows to everybody anyway. No address, no key.
const familyOf = (ua = '') => { ua = ua || ''; return `${/iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'other'} ${/Edg/.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'other'}`; };
export function makeDoor(table, { log: tell = () => {}, fair = null, pairs = null } = {}) { // pairs: makePairs' (server/pair.js). fair: makeFair's (server/fair.js); without it every score is believed
  const log = (o) => { try { tell(JSON.stringify({ washed: 'board', ...o })); } catch { /* never in the way */ } };
  const say = ([status, body, keep], riders) => Response.json(body, { status, headers: { 'cache-control': keep && !riders ? `public, max-age=0, s-maxage=${keep}, stale-while-revalidate=${keep < 20 ? 5 : 60}` : 'private, no-store', ...(riders?.length && { 'set-cookie': cookieOf(riders), vary: 'cookie' }) } });
  const who = (req) => (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim(); // set by Vercel, not by the sender; used only to count, never kept
  const down = (e) => { console.error('scores', e?.name, e?.message); return Response.json({ error: 'try later' }, { status: 503, headers: { 'cache-control': 'no-store' } }); }, LATER = [429, { error: 'too many, try later' }, 0];
  // A score with its recording: ridden again first, then on the board, or kept for the owner. A name goes down either way.
  async function checked(b, from) {
    if (typeof b?.m !== 'string' || (b.c !== undefined && typeof b.c !== 'string') || (b.day !== undefined && typeof b.day !== 'string')) return [400, { error: 'not a score' }, 0];
    if (!cleanRow(b, Date.now()) || !boardFor(b.m, b.day, Date.now())) return table.post(b, from); const j = await fair.look(b, from); if (j.later) return LATER; const { p, t, g: said, ...plain } = b; if (!j.hold) { const r = await table.post({ ...plain, ...j.row }, from, j.at); if (/taken|names|key|over/.test(r[1]?.group?.no || '')) await fair.loose(j.id); return r; }
    const g = b.c !== undefined && !b.day ? await table.post({ join: 1, c: b.c, k: b.k, name: b.name }, from, j.at) : null, l = await table.get(b.m, b.day || '', from), scores = l[1]?.scores || [], { ok, error, ...group } = g?.[1] || {}; if (g && (g[0] === 429 || g[0] === 503)) return LATER; return [200, { ok: true, held: 1, ...(j.out && { out: 1 }), rank: rankOf(scores, b.points), scores, ...(g && { group }) }, 0];
  }
  return {
    async GET(req) {
      try {
        const q = new URL(req.url).searchParams; if ([...q.keys()].some((k, i, all) => !['m', 'day', 'c', 'who'].includes(k) || all.indexOf(k) !== i)) return say([400, { error: 'no such board' }, 3600]);
        if (q.has('who')) { const site = req.headers.get('sec-fetch-site'); if (q.size > 1 || req.headers.get('x-washed') !== '1' || (site && site !== 'same-origin')) return say([400, { error: 'only from the game' }, 0]); if (table.knock(who(req))) return say(LATER); const l = ridersIn(req.headers.get('cookie')); log({ visit: familyOf(req.headers.get('user-agent')), back: l.length ? 1 : 0 }); return say([200, { riders: l }, 0], l); } // another page cannot set x-washed, nor read the answer
        if (q.has('c')) return say(q.size === 1 ? await table.week(q.get('c'), who(req)) : [400, { error: 'no such group' }, 3600]); return say(await table.get(q.get('m'), q.get('day') || '', who(req)));
      } catch (e) { return down(e); }
    },
    async POST(req) {
      try {
        const from = req.headers.get('origin'), host = req.headers.get('host'); if (!from || !URL.canParse(from) || new URL(from).host !== host) return say([400, { error: 'only from the game' }, 0]); // keeps other pages out; it does not stop someone determined
        const text = await req.text(); if (text.length > (fair ? 300000 : 600)) return say([400, { error: 'too long' }, 0]); let b; try { b = JSON.parse(text); } catch { return say([400, { error: 'not a score' }, 0]); } const had = ridersIn(req.headers.get('cookie'));
        if (b?.who === 1) { const name = cleanName(b.name); if (table.knock(who(req))) return say(LATER); if (!isKey(b.k) || !name) return say([400, { error: 'not a rider' }, 0]); const l = withRider(had, b.k, name); return say([200, { ok: true, riders: l }, 0], l); }
        if (b?.pair !== undefined) { if (table.knock(who(req))) return say(LATER); if (!pairs || text.length > 300) return say([400, { error: 'not a code' }, 0]); const r = b.pair === 1 ? await pairs.make(b, who(req)) : b.pair === 2 ? await pairs.used(b, who(req)) : b.pair === 3 ? await pairs.name(b, who(req)) : await pairs.use(b.pair, b.n, who(req)); if (b.pair !== 2) log({ pair: b.pair === 1 ? 'made' : b.pair === 3 ? 'asked' : 'used', said: r[0], on: familyOf(req.headers.get('user-agent')) }); return say(r); } // never a word about the code or the key in the log
        const t0 = Date.now(), r = fair && b?.join !== 1 ? await checked(b, who(req)) : await table.post(b, who(req)), g = r[1]?.group || r[1]; log({ [b?.join === 1 ? 'join' : 'save']: cleanName(b?.name), board: String(b?.c || '').slice(0, 24), ...(b?.join !== 1 && { zone: String(b?.m || '').slice(0, 16), points: +b?.points || 0 }), said: r[0], ...(g?.no && { no: g.no }), ...(r[1]?.held && { held: 1 }), riders: g?.week?.riders?.length, ms: Date.now() - t0 }); return say(r, g?.name && isKey(b.k) ? withRider(had, b.k, g.name) : undefined); // the board took the name with this key: that is who is riding here
      } catch (e) { return down(e); }
    },
  };
}
