// The leaderboard, seen from the page. Scores go to /api/scores and come back from there; when that cannot be reached a board on this computer stands in, and what was not sent goes the next time.
// Nothing here ever holds up the game: every question is given four seconds.
import { HEIR } from './terrain.js';
const KEEP = 'video-part-board', NAME = 'video-part-board-name', PATH = '/api/scores', MOST = 50;
export const cleanName = (s) => [...String(s ?? '').normalize('NFC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/[^\p{L}\p{M}\p{N} .'&!?_-]/gu, '').replace(/\s+/g, ' ').trimStart()].slice(0, 12).join('');
const words = (s) => String(s ?? '').replace(/[^\p{L}\p{M}\p{N} .,'°+-]/gu, '').slice(0, 48), num = (v, top = 9999999) => Math.max(0, Math.min(top, Math.round(+v) || 0));
const twin = (a, b) => a.points === b.points && a.name.toLowerCase() === b.name.toLowerCase();
const row = (q) => ({ name: cleanName(q?.name).trim() || 'Nobody', points: num(q?.points), trick: words(q?.trick), at: q?.at || 0 }), best = (l) => l.sort((a, b) => b.points - a.points).slice(0, MOST), one = (l) => best(l.filter((q, i) => l.findIndex((o) => twin(o, q)) === i)); // one: the same name with the same points stands there once
export const rankIn = (scores, points) => 1 + scores.filter((q) => q.points > points).length;
export function makeBoard({ online = true, origin = globalThis.location?.origin, get = (...a) => fetch(...a), store = (() => { try { return globalThis.localStorage; } catch { return null; } })(), ms = 4000 } = {}) {
  const can = online && /^https?:/.test(origin || ''); let mem = null, busy = null, seq = 0; const going = new Set(); // on their way this moment
  const all = () => { if (mem) return mem; try { mem = JSON.parse(store.getItem(KEEP)); if (Array.isArray(mem)) for (const q of mem) if (q && Object.hasOwn(HEIR, q.m)) q.m = HEIR[q.m]; } catch { /* storage may be blocked */ } return (mem = Array.isArray(mem) ? mem.filter((q) => q && typeof q.m === 'string') : []); }; // an old mountain's rows stand on the zone that took its place
  const id = (q) => `${q.m}|${q.day}|${q.name}|${q.points}|${q.at}`;
  const keep = () => { const by = {}; try { const had = new Set(all().map(id)); for (const q of JSON.parse(store.getItem(KEEP)) || []) if (q && !Object.hasOwn(HEIR, q.m) && typeof q.m === 'string' && !had.has(id(q))) mem.push(q); } catch { /* storage may be blocked */ } mem = all().sort((a, b) => b.points - a.points).filter((q) => q.wait || q.hold || (by[q.m + q.day] = (by[q.m + q.day] || 0) + 1) <= 20).slice(0, 300); try { store.setItem(KEEP, JSON.stringify(mem)); } catch { /* it lasts as long as the page */ } };
  const here = (m, day = '') => one(all().filter((q) => q.m === m && q.day === day).map((q) => ({ ...row(q), wait: !!q.wait })));
  // One question to the server: { status, body }, or null when nobody answered.
  async function talk(q, body) { if (!can) return null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms); try { const r = await get(`${origin}${PATH}${q}`, { signal: stop.signal, cache: 'no-store', ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) }), status = r.status || (r.ok ? 200 : 500); let j = null; try { j = await r.json(); } catch (e) { if (r.ok && e?.name === 'AbortError') return null; } return { status, body: j && typeof j === 'object' ? j : {} }; } catch { return null; } finally { clearTimeout(t); } }
  async function ask(q, body) { // the scores, or null when nobody answered; .no is a plain refusal, not worth asking again; .group: what the week of a group said
    const r = await talk(q, body); if (!r) return null; const j = r.body, group = j.group && { group: j.group }; if (r.status === 400 || r.status === 422) return { no: true }; if (r.status === 429) return { later: true, ...group }; if (r.status > 299) return group ? { later: true, ...group } : null; return Array.isArray(j.scores) ? { ...j, scores: best(j.scores.map(row)) } : null;
  }
  // q.c: the group's week this score is for, until that has answered too. q.hold: its name was taken there, so it waits for another.
  const heard = (q, g) => { if (!g || g.no === 'later') return !g; if (g.no === 'taken' || g.no === 'names') q.hold = 1; else { delete q.c; delete q.hold; } api.onGroup?.(g, q); return true; };
  const post = async (q) => { going.add(q); const { m, day, name, points, trick, stars, secs, c } = q, a = await ask('', { m, ...(day && { day }), name, points, trick, stars, secs, ...(c && !q.hold && { c, k: api.key?.() }) }); going.delete(q); if (a) { const told = !c || q.hold || a.no || heard(q, a.group); if (!a.later && told) { delete q.wait; if (a.no) { q.no = 1; delete q.c; } } keep(); } return a; };
  const same = twin, join = (list, m, day) => one([...list, ...here(m, day).filter((q) => q.wait)]);
  const api = {
    shared: can, talk, onGroup: null, key: null, week: () => '', // the last three are set by src/week.js: what a group said, this device's key, and the group whose week is on
    // Scores a group would not take under that name, sent again under another; only to the group, the open board has them.
    async again(c, name) { for (const q of all().filter((o) => o.c === c && o.hold)) { const r = await talk('', { m: q.m, name, points: q.points, trick: q.trick, secs: q.secs, c, k: api.key?.(), only: 1 }), g = r?.body?.group; if (!g || g.no === 'later') break; delete q.hold; heard(q, g); } keep(); },
    get name() { try { return cleanName(store.getItem(NAME)); } catch { return ''; } }, set name(v) { try { store.setItem(NAME, cleanName(v).trim()); } catch { /* asked again next time */ } },
    get waiting() { return all().filter((q) => q.wait).length; }, here,
    mine: (m, day = '') => (q) => all().some((o) => o.m === m && o.day === day && same(row(o), q)), // rows made on this computer
    async list(m, day = '') { const a = await ask(`?m=${encodeURIComponent(m)}${day ? `&day=${encodeURIComponent(day)}` : ''}`); return a?.scores ? { online: true, scores: join(a.scores, m, day) } : { online: false, scores: here(m, day) }; },
    // Files a score at once on this computer, then tells the others. Gives { online, rank, scores, me }; online false means it is waiting to be sent.
    async save({ m, day = '', name, points, trick = '', stars = 0, secs = 0 }) {
      const again = all().find((o) => o.wait && !going.has(o) && o.m === m && o.day === day && twin(row(o), { name: cleanName(name).trim() || 'Nobody', points: num(points) })); // saved once more before it could be sent: the same row, sent once
      const q = again || { m, day, name: cleanName(name).trim() || 'Nobody', points: num(points), trick: words(trick), stars: num(stars, 4), secs: Math.round((+secs || 0) * 100) / 100, at: Date.now() + seq++, wait: 1 }, c = !day && api.week(m); if (c) q.c = c; if (!again) all().push(q); keep(); if (cleanName(name).trim()) api.name = name; const a = await post(q), on = !!a?.scores, scores = on ? join(a.scores, m, day) : here(m, day); if (on) api.flush();
      return { online: on, refused: !!a?.no, me: row(q), scores, rank: on && a.rank > 0 ? a.rank : rankIn(scores, q.points), ...(a?.group && { group: a.group }) };
    },
    flush() { return (busy ||= (async () => { let n = 0; for (const q of all().filter((o) => o.wait && !going.has(o)).slice(0, 10)) { const a = await post(q); if (!a) break; if (!a.later) n++; } return n; })().finally(() => { busy = null; })); }, // what could not be sent before, one at a time, until one fails
  };
  return api;
}
