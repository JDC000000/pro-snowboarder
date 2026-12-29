// The door of api/kpi.js.
import { makeLock, report } from './kpi.js'; import { PEOPLE, MAIL } from './count.js'; import { FILE } from './fair.js'; import { OPEN, weekFor, dayOf } from './table.js';
const say = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' } }), who = (req) => (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
const weekNow = (now) => { const first = Date.parse(`${OPEN.first}T07:00:00Z`), n = Math.max(0, Math.floor((now - first) / (7 * 864e5))), day = dayOf(first + n * 7 * 864e5 + 6e4); return weekFor(`${OPEN.code}-${day.replaceAll('-', '')}`, now); };
export function makeOwner(store, fair, hash, clock = Date.now, table = fair.table) {
  const lock = makeLock(hash, clock), file = async (p) => (await store.read(p)).file;
  return async (req) => {
    try {
      const site = req.headers.get('sec-fetch-site'); if (site && site !== 'same-origin') return say(403, { error: 'no' }); const in1 = lock(req.headers.get('x-washed-key'), who(req)); if (in1 !== 'in') return say(in1 === 'wait' ? 429 : 401, { error: in1 === 'wait' ? 'Too many tries. Wait a minute' : 'That key does not fit' });
      if (req.method === 'POST') { const text = await req.text(); let b = null; try { b = text.length < 300 && JSON.parse(text); } catch { /* not one of ours */ } if (b && typeof b.checks === 'boolean') { const r = await fair.checks(b.checks); return say(r.ok ? 200 : 409, r); } if (b && typeof b.drop === 'string' && b.drop) { // a name without points goes, with its count and its address
        const w = weekNow(clock()), r = await table.dropName(w?.id.slice(5), b.drop.slice(0, 60)); if (r.no) return say(409, r); const gone = []; for (const p of [PEOPLE, MAIL]) for (let i = 0; i < 5; i++) { const { file: f, tag } = await store.read(p); if (!f) break; const n = p === PEOPLE ? f.riders : f; if (p === PEOPLE) gone.push(...Object.keys(n || {}).filter((h) => n[h].n === b.drop)); const mine = gone.filter((h) => n?.[h]); if (!mine.length) break; for (const h of mine) delete n[h]; if (await store.write(p, f, tag)) break; } return say(200, { ok: true }); }
      if (!b || typeof b.ride !== 'string') return say(400, { error: 'What?' }); const r = await fair.decide(b.ride, b.do); return say(r.ok ? 200 : 409, r); }
      const one = new URL(req.url).searchParams.get('ride'); if (one) { const t = await fair.tape(one); return t ? say(200, t) : say(404, { error: 'That recording is not kept any more' }); }
      const now = clock(), w = weekNow(now), [week, rides, people, mail, notes] = await Promise.all([w && file(`${w.id}.json`), file(FILE), file(PEOPLE), file(MAIL), file('feedback/notes.json')]); return say(200, report({ week: w && { w: { ...w, c: w.id.slice(5) }, file: week }, fair: rides, people, mail, notes, now, off: await fair.isOff() }));
    } catch (e) { console.error('kpi', e?.name, e?.message); return say(503, { error: 'The store did not answer. Try again in a moment' }); }
  };
}
