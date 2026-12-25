// The rules of the shared leaderboard, apart from where it is kept, so they can be tried without a network.
// One small file for each board: { rows: [{ name, points, trick, secs, at }], day, writes }. Best first.
export const BOARDS = ['x-games', 'seymour', 'callahan', 'peak-chair', 'backcountry'];
// The mountains these took the place of: an old copy of the game still asks for them, and their scores stand on the new board.
export const HEIR = { 'second-shift': 'x-games', 'last-light': 'seymour', grouse: 'seymour', 'needle-and-thread': 'seymour', 'broken-stairs': 'callahan', 'the-undertaker': 'peak-chair', 'the-far-teeth': 'backcountry' }, WAS = Object.fromEntries(Object.entries(HEIR).map(([a, b]) => [b, a]));
const HARD = new Set(['callahan', 'peak-chair', 'backcountry']);
export const MOST = 50, EACH = 3, A_DAY = 250, A_SEC = 1400; // rows kept, rows for one name, saves a day on one board, more points a second than anyone can make
export const topOf = (m) => (HARD.has(m) ? 160000 : 150000); // more than anyone can make there: about three times a fourth star or more
export const LIMITS = { asks: 40, saves: 40, reads: 6000, writes: 1500 }; // for one sender: questions a minute, scores a day. For one copy of the server: trips to the store a day, so a flood costs cents, not dollars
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
// A score as it came in, made safe, or null when no ride could have made it.
export function cleanRow(b, now, top = topOf(b?.m)) {
  if (!b || typeof b !== 'object' || typeof b.name !== 'string' || b.name.length > 60) return null;
  const name = [...b.name.normalize('NFC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/[^\p{L}\p{M}\p{N} .'&!?_-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('').trim(), trick = typeof b.trick === 'string' ? b.trick.replace(/[^\p{L}\p{N} .,'°+-]/gu, '').slice(0, 48) : '';
  if (!/[\p{L}\p{N}]/u.test(name) || !whole(b.points, 1, top) || typeof b.secs !== 'number' || !(b.secs >= 8 && b.secs <= 400) || b.points / b.secs > A_SEC) return null;
  return { name: rude(name) ? 'Rider' : name, points: b.points, trick, secs: Math.round(b.secs * 100) / 100, at: now };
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

// The answers. store: { read(id) -> { file, tag } , write(id, file, tag) -> true, or false when someone else was first }. Returns [status, body, seconds it may be kept by the network].
export function makeTable(store, clock = Date.now) {
  const near = new Map(), full = new Map(), KEEP = 10000; // what this copy of the server read a moment ago, and the boards that have had their day
  let day0 = '', day = {}, minute = 0, asks = new Map(), saves = new Map(); // counted in memory only: who asked is never written down
  const more = (l, k) => { if (l.size > 5000) l.clear(); l.set(k, (l.get(k) || 0) + 1); return l.get(k); };
  const busy = (who) => { const t = clock(), d = dayOf(t); if (d !== day0) { day0 = d; day = { reads: 0, writes: 0 }; saves.clear(); full.clear(); near.clear(); } if (Math.floor(t / 60000) !== minute) { minute = Math.floor(t / 60000); asks.clear(); } return more(asks, who) > LIMITS.asks; };
  const LATER = [429, { error: 'too many, try later' }, 0], read = (id) => { day.reads++; return store.read(id); };
  return {
    async get(m, on, who = '') {
      if (busy(who)) return LATER; const id = boardFor(m, on, clock()); if (!id) return [400, { error: 'no such board' }, 3600];
      const q = near.get(id); if (q && clock() - q.t < KEEP) return [200, { scores: shown(q.file) }, 15]; if (day.reads >= LIMITS.reads * 0.8) return q ? [200, { scores: shown(q.file) }, 60] : LATER; const { file } = await read(id); near.set(id, { file, t: clock() }); return [200, { scores: shown(file) }, 15];
    },
    async post(b, who = '') {
      if (busy(who)) return LATER;
      const now = clock(), id = boardFor(b?.m, b?.day, now), row = cleanRow(b, now); if (!id || !row) return [400, { error: 'not a score' }, 0];
      if (full.has(id)) return [429, { error: 'this board is full for today' }, 0]; if (more(saves, who) > LIMITS.saves) return LATER;
      for (let k = 0; k < 5; k++) {
        if (day.reads >= LIMITS.reads || day.writes >= LIMITS.writes) return LATER;
        const { file, tag } = await read(id), r = enter(file, row, now); if (r.full) full.set(id, 1); if (r.full) return [429, { error: 'this board is full for today' }, 0];
        if (r.changed) day.writes++; if (!r.changed || await store.write(id, r.file, tag)) { near.set(id, { file: r.file, t: now }); return [200, { ok: true, rank: r.rank, scores: shown(r.file) }, 0]; }
        await new Promise((ok) => setTimeout(ok, 40 * 2 ** k * (0.5 + Math.random())));
      }
      return [503, { error: 'busy' }, 0];
    },
  };
}
