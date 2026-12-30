// The leaderboard, seen from the page. Scores go to /api/scores and come back from there; when that cannot be reached a board on this computer stands in, and what was not sent goes the next time.
// Nothing here ever holds up the game: every question is given four seconds.
import { HEIR } from './terrain.js';
const KEEP = 'video-part-board', NAME = 'video-part-board-name', PATH = '/api/scores', MOST = 50;
export const cleanName = (s) => [...String(s ?? '').normalize('NFC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/[^\p{L}\p{M}\p{N} .'&!?_-]/gu, '').replace(/\s+/g, ' ').trimStart()].slice(0, 12).join('');
// The same list as server/table.js, which puts Rider in the place of such a name: here it is asked again
const RUDE = /f+u+c+k|s+h+i+t(?!a|o)|(?<!s)c+u+n+t|b+i+t+c+h|n+i+g+(e+r|g*a(?!m))|f+a+g+(o+t)?\b|n+a+z+i(?!r|m|a)|h+i+t+l+e+r|w+h+o+r+e|s+l+u+t|p+e+n+i+s|v+a+g+i+n+a|p+o+r+n|a+s+s+h+o+l+e|d+i+c+k+h+e+a+d|(?<!s)w+a+n+k|t+w+a+t(?!t)|r+a+p+i+s+t/;
const plain = (s) => s.normalize('NFKD').toLowerCase().replace(/[013457@$!]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]).replace(/[^a-z]/g, '');
// Word by word, so two honest names side by side do not make a third; letters spelled out one at a time are read as one word
export const isRude = (n) => { const w = n.split(/\s+/); return w.some((q) => RUDE.test(plain(q))) || (w.length > 2 && w.every((q) => plain(q).length <= 2) && RUDE.test(plain(n))); };
const words = (s) => String(s ?? '').replace(/[^\p{L}\p{M}\p{N} .,'°+-]/gu, '').slice(0, 48), num = (v, top = 9999999) => Math.max(0, Math.min(top, Math.round(+v) || 0));
const twin = (a, b) => a.points === b.points && a.name.toLowerCase() === b.name.toLowerCase();
const row = (q) => ({ name: cleanName(q?.name).trim() || 'Nobody', points: num(q?.points), trick: words(q?.trick), at: q?.at || 0 }), best = (l) => l.sort((a, b) => b.points - a.points).slice(0, MOST), one = (l) => best(l.filter((q, i) => l.findIndex((o) => twin(o, q)) === i)); // one: the same name with the same points stands there once
export const rankIn = (scores, points) => 1 + scores.filter((q) => q.points > points).length;
export function makeBoard({ online = true, origin = globalThis.location?.origin, get = (...a) => fetch(...a), store = (() => { try { return globalThis.localStorage; } catch { return null; } })(), ms = 4000, now = Date.now } = {}) {
  const can = online && /^https?:/.test(origin || ''); let mem = null, busy = null, seq = 0; const going = new Set(), AT = new WeakMap(), LATE = new WeakMap(); // on their way this moment; and those the server has no room for yet, with when to try again
  const all = () => { if (mem) return mem; try { mem = JSON.parse(store.getItem(KEEP)); if (Array.isArray(mem)) for (const q of mem) if (q && Object.hasOwn(HEIR, q.m)) q.m = HEIR[q.m]; } catch { /* storage may be blocked */ } return (mem = Array.isArray(mem) ? mem.filter((q) => q && typeof q.m === 'string') : []); }; // an old mountain's rows stand on the zone that took its place
  const id = (q) => `${q.m}|${q.day}|${q.name}|${q.points}|${q.at}`;
  const keep = () => { const by = {}; try { const had = new Set(all().map(id)); for (const q of JSON.parse(store.getItem(KEEP)) || []) if (q && !Object.hasOwn(HEIR, q.m) && typeof q.m === 'string' && !had.has(id(q))) mem.push(q); } catch { /* storage may be blocked */ } mem = all().sort((a, b) => !!(b.wait || b.hold) - !!(a.wait || a.hold) || b.points - a.points).filter((q) => q.wait || q.hold || (by[q.m + q.day] = (by[q.m + q.day] || 0) + 1) <= 20).slice(0, 300); try { store.setItem(KEEP, JSON.stringify(mem)); } catch { try { store.setItem(KEEP, JSON.stringify(mem.map(({ p, t, g, ...q }) => q))); } catch { /* it lasts as long as the page */ } } }; // no room for the recordings: then the scores alone
  const here = (m, day = '') => one(all().filter((q) => q.m === m && q.day === day).map((q) => ({ ...row(q), wait: !!q.wait })));
  // One question to the server: { status, body }, or null when nobody answered. keepalive: a score still arrives when the tab is closed at once.
  async function talk(q, body) { if (!can) return null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), body?.p ? ms * 3 : body ? ms * 1.75 : ms), text = body && JSON.stringify(body); try { const r = await get(`${origin}${PATH}${q}`, { signal: stop.signal, cache: 'no-store', ...(/who=/.test(q) && { headers: { 'x-washed': '1' } }), ...(body && { method: 'POST', keepalive: text.length < 60000, headers: { 'content-type': 'application/json' }, body: text }) }), status = r.status || (r.ok ? 200 : 500); let j = null; try { j = await r.json(); } catch (e) { if (r.ok && e?.name === 'AbortError') return null; } return { status, body: j && typeof j === 'object' ? j : {} }; } catch { return null; } finally { clearTimeout(t); } }
  async function ask(q, body, only) { // the scores, or null when nobody answered; .no is a plain refusal, not worth asking again; .group: what the week of a group said
    const r = await talk(q, body); if (!r) return null; const j = r.body, group = j.group && { group: j.group }; if (r.status === 400 || r.status === 422) return { no: true }; if (only) return group || { later: true }; if (r.status === 429) return { later: true, ...group }; if (r.status > 299) return group ? { later: true, ...group } : null; return Array.isArray(j.scores) ? { ...j, scores: best(j.scores.map(row)) } : null;
  }
  // q.c: the week this score is for, until that has answered too. q.up: the open board has it already, or never will. q.hold: its name was somebody else's there, so it waits for another; q.k: the key it was tried with. q.by: whose key it was ridden under, so it stays his when he has changed his name before it could be sent. q.as: the name it goes under after that.
  // Tells the page what the week said. true when this score is through with it.
  const heard = (q, g, k, later) => {
    const c0 = q.c; if (!g && !later) { delete q.c; return true; } if (!g || g.no === 'later' || g.no === 'full' || g.no === 'key' || g.no === 'soon') { if (g) api.onGroup?.(g, q, k, c0); return false; } // it stays here and goes again: soon and key are a clock or a page that is not right yet
    if (g.no === 'taken' || g.no === 'names') { q.hold = 1; q.k = k; } else { delete q.c; delete q.hold; delete q.k; } api.onGroup?.(g, q, k, c0); if (g.no === 'over') { let c = api.week(q.m, q.at); if (c === c0 && g.now - q.at < 9e4) c = api.week(q.m, g.now); /* this clock is a little slow: saved after midnight, so it is for the week that is on */ if (c && c !== c0) { q.c = c; return false; } } return true;
  };
  const post = async (q) => {
    if (AT.get(q)) return AT.get(q); going.add(q); const p = (async () => {
      const { m, day, name, points, trick, stars, secs } = q, k = q.c && !q.hold ? api.key?.(q.as || name, q.by) : '', c = k ? q.c : '', only = q.up && c, a = q.up && !c ? { up: true } : await ask('', { m, ...(day && { day }), name: only && q.as ? q.as : name, points, trick, stars, secs, ...(q.p && { p: q.p, t: q.t, g: q.g }), ...(c && { c, k }), ...(only && { only: 1 }) }, only);
      if (a) { if (!only && (a.no || a.scores)) q.up = 1; if (a.no) { if (!only) q.no = 1; delete q.c; } const told = !c || a.no || heard(q, a.group, k, a.later); if (told && q.up && (!q.c || q.hold)) delete q.wait; if (q.up && !q.wait && !q.c) { delete q.up; delete q.as; } if (!q.wait && !q.hold) { delete q.p; delete q.t; delete q.g; delete q.by; } if (q.wait) { const n = (LATE.get(q)?.n || 0) + 1; LATE.set(q, { n, t: now() + Math.min(3e5, 15000 * 2 ** n) }); } } keep(); return a; })(); p.then(() => api.onWait?.(), () => {});
    AT.set(q, p); try { return await p; } finally { going.delete(q); AT.delete(q); } };
  const same = twin, join = (list, m, day) => one([...list, ...here(m, day).filter((q) => q.wait)]);
  const api = {
    shared: can, talk, onGroup: null, key: null, week: () => '', onName: null, onWait: null, // set by src/week.js: what a week said, the key for a name, the week that is on (or was on at some moment), a name that was typed on the score card, and that a score was sent or is waiting
    // Scores a week would not take under one name, sent again under another; only to the week, the open board has them. from: the key they were tried with.
    async again(c, name, from) { for (const q of all().filter((o) => o.c === c && o.hold && (!from || !o.k || o.k === from))) { q.as = cleanName(name).trim(); delete q.by; if (!q.wait) q.wait = q.up = 1; LATE.delete(q); delete q.hold; delete q.k; } keep(); await busy; return api.flush(); },
    heldFor: (keys) => [...new Map(all().filter((q) => q.c && q.hold && keys.includes(q.k)).map((q) => [`${q.c} ${q.k}`, [q.c, q.k]])).values()], // [week, key] of those that were refused under these keys, in whatever week
    held: (c) => all().filter((q) => q.c === c && q.hold).length, // how many wait for another name
    get name() { try { return cleanName(store.getItem(NAME)); } catch { return ''; } }, set name(v) { try { store.setItem(NAME, cleanName(v).trim()); } catch { /* asked again next time */ } },
    get waiting() { return all().filter((q) => q.wait).length; }, here,
    mine: (m, day = '') => (q) => all().some((o) => o.m === m && o.day === day && same(row(o), q)), // rows made on this computer
    async list(m, day = '') { const a = await ask(`?m=${encodeURIComponent(m)}${day ? `&day=${encodeURIComponent(day)}` : ''}`); return a?.scores ? { online: true, scores: join(a.scores, m, day) } : { online: false, scores: here(m, day) }; },
    // Files a score at once on this computer, then tells the others. Gives { online, rank, scores, me }; online false means it is waiting to be sent.
    async save({ m, day = '', name, points, trick = '', stars = 0, secs = 0, proof = null }) { // proof: the recording that goes with it (src/fair.js), { p, t, g }
      const again = all().find((o) => o.wait && !going.has(o) && o.m === m && o.day === day && twin(row(o), { name: cleanName(name).trim() || 'Nobody', points: num(points) })); // saved once more before it could be sent: the same row, sent once
      const q = again || { m, day, name: cleanName(name).trim() || 'Nobody', points: num(points), trick: words(trick), stars: num(stars, 4), secs: Math.round((+secs || 0) * 100) / 100, at: now() + seq++, wait: 1, ...(proof?.p && { p: proof.p, t: proof.t, g: proof.g }) }, typed = cleanName(name).trim(); if (typed && !day) api.onName?.(typed); const c = !day && typed && api.week(m); if (c && !again) { q.c = c; q.by = api.key?.(q.name); } if (!again) all().push(q); keep(); if (typed) api.name = name; const a = await post(q), on = !!a?.scores, scores = on ? join(a.scores, m, day) : here(m, day); if (on) api.flush();
      return { online: on, refused: !!a?.no, held: !!a?.held, out: !!a?.out, me: row(q), scores, rank: on && a.rank > 0 ? a.rank : rankIn(scores, q.points), ...(a?.group && { group: a.group }) };
    },
    flush() { return (busy ||= (async () => { let n = 0; for (const q of all().filter((o) => o.wait && !going.has(o) && !(LATE.get(o)?.t > now())).slice(0, 10)) { const a = await post(q); if (!a) break; if (!a.later) n++; } return n; })().finally(() => { busy = null; })); }, // what could not be sent before, one at a time, until one fails
  };
  return api;
}
