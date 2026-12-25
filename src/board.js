// The leaderboard, seen from the page. Scores go to /api/scores and come back from there; when that cannot be reached a board on this computer stands in, and what was not sent goes the next time.
// Nothing here ever holds up the game: every question is given four seconds.
import { HEIR } from './terrain.js';
const KEEP = 'video-part-board', NAME = 'video-part-board-name', PATH = '/api/scores', MOST = 50;
export const cleanName = (s) => [...String(s ?? '').normalize('NFC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/[^\p{L}\p{M}\p{N} .'&!?_-]/gu, '').replace(/\s+/g, ' ').trimStart()].slice(0, 12).join('');
const words = (s) => String(s ?? '').replace(/[^\p{L}\p{M}\p{N} .,'°+-]/gu, '').slice(0, 48), num = (v, top = 9999999) => Math.max(0, Math.min(top, Math.round(+v) || 0));
const row = (q) => ({ name: cleanName(q?.name).trim() || 'Nobody', points: num(q?.points), trick: words(q?.trick), at: q?.at || 0 }), best = (l) => l.sort((a, b) => b.points - a.points).slice(0, MOST);
export const rankIn = (scores, points) => 1 + scores.filter((q) => q.points > points).length;
export function makeBoard({ online = true, origin = globalThis.location?.origin, get = (...a) => fetch(...a), store = globalThis.localStorage, ms = 4000 } = {}) {
  const can = online && /^https?:/.test(origin || ''); let mem = null, busy = null, seq = 0; const going = new Set(); // on their way this moment
  const all = () => { if (mem) return mem; try { mem = JSON.parse(store.getItem(KEEP)); if (Array.isArray(mem)) for (const q of mem) if (q && Object.hasOwn(HEIR, q.m)) q.m = HEIR[q.m]; } catch { /* storage may be blocked */ } return (mem = Array.isArray(mem) ? mem.filter((q) => q && typeof q.m === 'string') : []); }; // an old mountain's rows stand on the zone that took its place
  const id = (q) => `${q.m}|${q.day}|${q.name}|${q.points}|${q.at}`;
  const keep = () => { const by = {}; try { const had = new Set(all().map(id)); for (const q of JSON.parse(store.getItem(KEEP)) || []) if (q && !Object.hasOwn(HEIR, q.m) && typeof q.m === 'string' && !had.has(id(q))) mem.push(q); } catch { /* storage may be blocked */ } mem = all().sort((a, b) => b.points - a.points).filter((q) => q.wait || (by[q.m + q.day] = (by[q.m + q.day] || 0) + 1) <= 20).slice(0, 300); try { store.setItem(KEEP, JSON.stringify(mem)); } catch { /* it lasts as long as the page */ } };
  const here = (m, day = '') => best(all().filter((q) => q.m === m && q.day === day).map((q) => ({ ...row(q), wait: !!q.wait })));
  async function ask(q, body) { // the answer, or null when nobody answered; .no is a plain refusal, not worth asking again
    if (!can) return null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms); try { const r = await get(`${origin}${PATH}${q}`, { signal: stop.signal, cache: 'no-store', ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) }); if (r.status === 400 || r.status === 422) return { no: true }; if (r.status === 429) return { later: true }; if (!r.ok) return null; const j = await r.json(); return Array.isArray(j?.scores) ? { ...j, scores: best(j.scores.map(row)) } : null; } catch { return null; } finally { clearTimeout(t); }
  }
  const post = async (q) => { going.add(q); const { m, day, name, points, trick, stars, secs } = q, a = await ask('', { m, ...(day && { day }), name, points, trick, stars, secs }); going.delete(q); if (a && !a.later) { delete q.wait; if (a.no) q.no = 1; keep(); } return a; };
  const same = (a, b) => a.points === b.points && a.name.toLowerCase() === b.name.toLowerCase(), join = (list, m, day) => best([...list, ...here(m, day).filter((q) => q.wait && !list.some((o) => same(o, q)))]);
  const api = {
    shared: can,
    get name() { try { return cleanName(store.getItem(NAME)); } catch { return ''; } }, set name(v) { try { store.setItem(NAME, cleanName(v).trim()); } catch { /* asked again next time */ } },
    get waiting() { return all().filter((q) => q.wait).length; }, here,
    mine: (m, day = '') => (q) => all().some((o) => o.m === m && o.day === day && same(row(o), q)), // rows made on this computer
    async list(m, day = '') { const a = await ask(`?m=${encodeURIComponent(m)}${day ? `&day=${encodeURIComponent(day)}` : ''}`); return a?.scores ? { online: true, scores: join(a.scores, m, day) } : { online: false, scores: here(m, day) }; },
    // Files a score at once on this computer, then tells the others. Gives { online, rank, scores, me }; online false means it is waiting to be sent.
    async save({ m, day = '', name, points, trick = '', stars = 0, secs = 0 }) {
      const q = { m, day, name: cleanName(name).trim() || 'Nobody', points: num(points), trick: words(trick), stars: num(stars, 4), secs: Math.round((+secs || 0) * 100) / 100, at: Date.now() + seq++, wait: 1 }; all().push(q); keep(); if (cleanName(name).trim()) api.name = name; const a = await post(q), on = !!a?.scores, scores = on ? join(a.scores, m, day) : here(m, day); if (on) api.flush();
      return { online: on, refused: !!a?.no, me: row(q), scores, rank: on && a.rank > 0 ? a.rank : rankIn(scores, q.points) };
    },
    flush() { return (busy ||= (async () => { let n = 0; for (const q of all().filter((o) => o.wait && !going.has(o)).slice(0, 10)) { const a = await post(q); if (!a) break; if (!a.later) n++; } return n; })().finally(() => { busy = null; })); }, // what could not be sent before, one at a time, until one fails
  };
  return api;
}
