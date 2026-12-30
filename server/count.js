// Who opened it and how much they ride, for the owner's page only. One private file, kpi/people.json. A browser is a random word made for this; a rider is the hash the leaderboard has anyway. No address of any kind is kept, except the e-mail a rider types in for the owner, apart in kpi/mail.json.
// The page sends totals for its visit, not steps, so a signal that gets lost is made good by the next one, and most need no write: one at the start, one at the end, and one every two minutes between.
import { cleanName, hashOf, dayOf, BOARDS } from './table.js';
export const PEOPLE = 'kpi/people.json', MAIL = 'kpi/mail.json', AWAY = 30 * 6e4, EVERY = 2 * 6e4;
export const LIMITS = { signals: 20000, fresh: 150, secs: 1e6, mails: 40, writes: 12000, people: 4000, riders: 1500, days: 400 }; // for one sender a day (thirty friends in one house are one sender): signals, visits never seen before, seconds ridden by all of them together, addresses. For one copy of the server: writes a day. In the file: browsers, riders, days
const ZERO = 7 * 36e5, dayIn = (t) => dayOf(t - ZERO), hourIn = (t) => new Date(t - ZERO).getUTCHours(), word = (v, a, b) => (typeof v === 'string' && v.length >= a && v.length <= b && /^[a-z0-9]+$/.test(v) ? v : ''), num = (v, top) => (Number.isFinite(v) && v > 0 ? Math.min(top, Math.round(v)) : 0); // Vancouver
export const cleanMail = (v) => { if (typeof v !== 'string' || v.length > 120) return null; const m = v.trim(); return m === '' ? '' : /^[^\s@<>"'`,;:()\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/i.test(m) ? m : null; };
export function cleanSignal(b) { // what the page says, made safe: p this browser, s this visit, k and n the rider, r rides, f finished, t seconds ridden, z rides by zone, v came by an invitation, d a touch screen is what it has
  const p = word(b?.p, 16, 32), s = word(b?.s, 10, 32); if (!p || !s) return null; const z = {}; for (const id of BOARDS) { const n = num(b.z?.[id], 500); if (n) z[id] = n; } return { p, s, h: word(b.k, 16, 40) ? hashOf(b.k) : '', n: cleanName(b.n), r: num(b.r, 500), f: num(b.f, 500), t: num(b.t, 57600), z, v: +(b.v === 1), d: +(b.d === 1) };
}
export const blank = (now) => ({ since: now, people: {}, riders: {}, live: {}, days: {}, zones: {} });
// One signal into the file. at: when it came. d: phone or computer.
export function count(f, q, at, d) {
  const today = dayIn(at), day = f.days[today] ||= { o: 0, s: 0, r: 0, t: 0, h: {} }; let l = f.live[q.s], me = f.people[q.p]; const fresh = !me;
  if (!me) { const ids = Object.keys(f.people); if (ids.length >= LIMITS.people) { const idle = ids.filter((k) => !f.people[k].r).sort((a, b) => f.people[a].b - f.people[b].b)[0]; if (!idle) return; delete f.people[idle]; } me = f.people[q.p] = { a: at, b: at, s: 0, r: 0, f: 0, t: 0, d, n: 0, on: '', ...(q.v && { v: 1 }) }; }
  const begins = fresh || at - me.b > AWAY; if (begins) { me.s++; day.s++; } if (me.on !== today) { me.on = today; me.n++; day.o++; } me.d = d; if (q.v) me.v = 1;
  const was = l; if (!l || l.p !== q.p) l = f.live[q.s] = { p: q.p, h: '', at, r: 0, f: 0, t: 0, z: {} };
  // Nobody rides longer than the time that went by, and no ride is shorter than eight seconds. A visit seen for the first time may have a quarter of an hour behind it: its first signals can have been lost.
  const t = Math.max(0, Math.min(q.t - l.t, was ? (at - l.at) / 1000 + 90 : 900)), r = Math.max(0, Math.min(q.r - l.r, Math.ceil((l.t + t) / 8) - l.r)), fin = Math.max(0, Math.min(q.f - l.f, l.r + r - l.f)), secs = Math.round(t);
  const add = (o, r1, f1, t1) => { o.r += r1; o.f += f1; o.t += t1; }; add(me, r, fin, secs); day.r += r; day.t += secs; if (r) day.h[hourIn(at)] = (day.h[hourIn(at)] || 0) + r; let left = r; for (const z in q.z) { const k = Math.min(left, Math.max(0, q.z[z] - (l.z[z] || 0))); if (k) { left -= k; l.z[z] = (l.z[z] || 0) + k; f.zones[z] = (f.zones[z] || 0) + k; } }
  if (q.h) { let w = f.riders[q.h]; if (!w && Object.keys(f.riders).length < LIMITS.riders) w = f.riders[q.h] = { n: q.n, a: at, b: 0, s: 0, r: 0, f: 0, t: 0, d: {} }; if (w) { if (at - w.b > AWAY) w.s++; w.b = at; if (q.n) w.n = q.n; w.d[d] = (w.d[d] || 0) + (r || +(l.h !== q.h)); if (!l.h) { add(w, l.r + r, l.f + fin, l.t + secs); w.a = Math.min(w.a, l.t0 || at); } else add(w, r, fin, secs); } l.h = q.h; } // what was ridden before the name was given is this rider's too
  l.t0 ||= at; l.r += r; l.f += fin; l.t += secs; l.at = at; me.b = at; for (const k in f.live) if (at - f.live[k].at > 2 * 864e5) delete f.live[k]; const days = Object.keys(f.days); if (days.length > LIMITS.days) delete f.days[days.sort()[0]];
}
export const kindOf = (ua) => (/iPhone|iPod|iPad|Android|Mobile/i.test(ua || '') ? 'phone' : 'computer');

export function makeCount(store, { clock = Date.now } = {}) {
  let today = '', writes = 0, last = Promise.resolve(); const by = new Map(), fresh = new Map(), rode = new Map(), mails = new Map(), pend = new Map(), wrote = new Map(), more = (l, k) => { if (l.size > 5000) l.clear(); l.set(k, (l.get(k) || 0) + 1); return l.get(k); };
  const roll = () => { const d = dayOf(clock()); if (d !== today) { today = d; writes = 0; by.clear(); fresh.clear(); rode.clear(); mails.clear(); wrote.clear(); } };
  const change = (path, how) => { const go = last.then(async () => { for (let k = 0; k < 6 && writes < LIMITS.writes; k++) { const { file, tag } = await store.read(path), f = how(file); if (!f) return true; writes++; if (await store.write(path, f, tag)) return true; await new Promise((ok) => setTimeout(ok, 40 * 2 ** k * (0.5 + Math.random()))); } return false; }); last = go.catch(() => {}); return go; };
  return {
    // end: the page is going away. True when it is counted, or will be with the next write.
    async signal(b, who = '', ua = '', end = false) {
      roll(); const q = cleanSignal(b), now = clock(); if (!q || more(by, who) > LIMITS.signals) return false; const seen = wrote.get(q.s); if (!seen && more(fresh, who) > LIMITS.fresh) return false; if (rode.size > 5000) rode.clear(); let mine0 = rode.get(who); if (!mine0) rode.set(who, mine0 = { sum: 0, by: {} }); const add = Math.max(0, q.t - (mine0.by[q.s] || 0)); if (mine0.sum + add > LIMITS.secs) return false; mine0.sum += add; mine0.by[q.s] = Math.max(q.t, mine0.by[q.s] || 0); const old = pend.get(q.s); pend.set(q.s, { q: old ? { ...q, r: Math.max(q.r, old.q.r), f: Math.max(q.f, old.q.f), t: Math.max(q.t, old.q.t) } : q, at: now, d: q.d ? 'phone' : kindOf(ua) }); if (pend.size > 500) pend.delete(pend.keys().next().value);
      if (seen && !end && now - seen < EVERY) return true; if (wrote.size > 5000) wrote.clear(); wrote.set(q.s, now); let mine = null; const ok = await change(PEOPLE, (file) => { mine = [...pend]; if (!mine.length) return null; const f = file || blank(now); for (const [, o] of mine.sort((x, y) => x[1].at - y[1].at)) count(f, o.q, o.at, o.d); return f; }); if (ok && mine) for (const [k, o] of mine) if (pend.get(k) === o) pend.delete(k); return ok;
    },
    async mail(b, who = '') { roll(); const k = word(b?.k, 16, 40), m = cleanMail(b?.m); if (!k || m === null) return 'bad'; if (more(mails, who) > LIMITS.mails) return 'later'; const h = hashOf(k), ok = await change(MAIL, (file) => { const f = file || {}; if ((f[h]?.m || '') === m) return null; if (m) { if (!f[h] && Object.keys(f).length >= LIMITS.riders) return null; f[h] = { m, at: clock() }; } else delete f[h]; return f; }); return ok ? '' : 'later'; },
  };
}
