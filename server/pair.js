// The same rider on two devices. The device that knows him asks for a code and shows it, in letters and as a square to scan; the other one hands the code in and is given his key and name.
// A name alone is not enough: every name stands on the board for all to read. One private file, pair/open.json: { list: [{ id, h, box, until, by }] }.
// id and the lock on box ({ k, c }, his key and his private challenge) are both made from the code, which is not written down; h: the hash of his key, as on the board; by: the one device that used the code.
import { createCipheriv, createDecipheriv, createHash, randomInt, scrypt } from 'node:crypto';
import { hashOf, isKey } from './table.js';
export const FILE = 'pair/open.json', LETTERS = 'BCDFGHJKMNPQRSTVWXZ23456789', LONG = 6; // nothing that looks like something else, and no vowels, so no words by accident
export const LIMITS = { ms: 10 * 6e4, open: 600, makes: 20, wrong: 20, uses: 60, asks: 600, reads: 20000, polls: 8000, writes: 3000 }; // how long a code is good; codes open at once. For one sender, in ten minutes: codes, wrong ones, codes handed in at all, questions whether a code was used. For one copy of the server: trips to the store a day, polls of them at most for those questions
export const codeIn = (s) => { const c = typeof s === 'string' && s.length < 40 ? s.toUpperCase().replace(/[^A-Z0-9]/g, '') : ''; return c.length === LONG && [...c].every((q) => LETTERS.includes(q)) ? c : ''; };
const dice = () => Array.from({ length: LONG }, () => LETTERS[randomInt(LETTERS.length)]).join(''), isTry = (n) => typeof n === 'string' && /^[a-z0-9]{16,40}$/.test(n), short = (s) => createHash('sha256').update(`washed pair ${s}`).digest('hex').slice(0, 24);
const stretch = (c) => new Promise((ok, no) => scrypt(c, 'washed pair', 48, { N: 8192 }, (e, d) => (e ? no(e) : ok({ id: d.subarray(0, 16).toString('hex'), key: d.subarray(16) })))); // slow on purpose: six letters are few for somebody who has the file
const lock = (key, id, o) => { const s = createCipheriv('aes-256-gcm', key, Buffer.alloc(12)), a = Buffer.concat([s.update(JSON.stringify(o)), s.final(), s.getAuthTag()]); return a.toString('base64url'); }; // a key is used for one box only: every code is new
const unlock = (key, box) => { const a = Buffer.from(box, 'base64url'), s = createDecipheriv('aes-256-gcm', key, Buffer.alloc(12)); s.setAuthTag(a.subarray(-16)); return JSON.parse(Buffer.concat([s.update(a.subarray(0, -16)), s.final()]).toString()); };
const from = (who) => (who.includes(':') ? who.split(':').slice(0, 4).join(':') : who); // one house with the newer kind of address has billions of them
// store: { read(path) -> { file, tag }, write(path, file, tag) -> true, or false when someone else was first }. table: makeTable's, which knows what name a key has
export function makePairs(store, table, { clock = Date.now, code: roll = dice } = {}) {
  const makes = new Map(), wrong = new Map(), asks = new Map(), uses = new Map(), LATER = [429, { error: 'too many, try later', no: 'later' }, 0], NONE = [404, { error: 'no such code', no: 'code' }, 0]; let day = 0, reads = 0, writes = 0, polls = 0; // counted in memory only, like the rest: who asked is never written down
  const count = (l, who, ms, add) => { const t = clock(), w = from(who); if (l.size > 5000) l.clear(); let q = l.get(w); if (!q || t - q.t >= ms) l.set(w, q = { t, n: 0 }); return (q.n += add); };
  const look = async () => { const d = Math.floor(clock() / 864e5); if (d !== day) { day = d; reads = writes = polls = 0; } if (reads++ >= LIMITS.reads) return null; const { file, tag } = await store.read(FILE), t = clock(), all = Array.isArray(file?.list) ? file.list : [], list = all.filter((q) => q.until > t); return { list, tag, t, old: list.length < all.length }; };
  async function change(how) { // how(list, now): { list } to write, or an answer with nothing to write; then only what has run out is thrown away. null: too busy
    for (let i = 0; i < 8; i++) { const f = await look(); if (!f || writes >= LIMITS.writes) return null; const r = how(f.list, f.t); if (!r.list && !f.old) return r; writes++; if (await store.write(FILE, { list: r.list || f.list }, f.tag)) return r; await new Promise((ok) => setTimeout(ok, 40 * 2 ** Math.min(i, 4) * (0.5 + Math.random()))); } return null;
  }
  return {
    // The name comes from the board, never from who asks: a code must not say Kit and carry somebody else's key.
    async make({ k, c } = {}, who = '') {
      if (!isKey(k)) return [400, { error: 'not a rider', no: 'key' }, 0]; if (count(makes, who, 6e5, 1) > LIMITS.makes) return LATER; const q = await table.nameOf(k, c); if (!q.name) return [409, { error: 'not on the board', no: 'nobody' }, 0]; const h = hashOf(k);
      const code = roll(), { id, key } = await stretch(code), r = await change((l, t) => { const rest = l.filter((o) => o.h !== h && o.id !== id); return rest.length >= LIMITS.open ? { full: 1 } : { list: [...rest, { id, h, box: lock(key, id, { k, ...(q.c && { c: q.c }) }), until: t + LIMITS.ms }] }; }); // one code for one rider: a new one ends the old one
      return !r || r.full ? LATER : [200, { ok: true, code, secs: LIMITS.ms / 1000 }, 0];
    },
    // n: a word the asking device made up. The first device that uses a code is the only one: it may ask again, because an answer can be lost on the way and some phones open a link twice.
    async use(text, n, who = '') {
      if (!isTry(n)) return [400, { error: 'not a device', no: 'code' }, 0]; if (count(uses, who, 6e5, 1) > LIMITS.uses || count(wrong, who, 6e5, 1) > LIMITS.wrong) return LATER; const c = codeIn(text); if (!c) return NONE; const { id, key } = await stretch(c), by = short(n); // counted before looking, so that many at once do not slip through; a right one is given back
      const r = await change((l) => { const q = l.find((o) => o.id === id && (!o.by || o.by === by)); return !q ? {} : q.by ? { q } : { q, list: l.map((o) => (o === q ? { ...q, by } : o)) }; }); if (!r) return LATER; if (!r.q) return NONE; count(wrong, who, 6e5, -1);
      const o = unlock(key, r.q.box), at = await table.nameOf(o.k, o.c); return at.name ? [200, { ok: true, k: o.k, name: at.name, ...(o.c && { c: o.c }) }, 0] : NONE;
    },
    async used({ k } = {}, who = '') { if (!isKey(k)) return [400, { error: 'not a rider', no: 'key' }, 0]; if (count(asks, who, 6e5, 1) > LIMITS.asks || polls >= LIMITS.polls) return LATER; const f = await look(); polls++; const h = hashOf(k), q = f?.list.find((o) => o.h === h); return f ? [200, { ok: true, used: q?.by ? 1 : 0, open: q ? 1 : 0 }, 0] : LATER; }, // for the device that shows the code: has the other one taken it?
    async name({ k, c } = {}, who = '') { if (!isKey(k)) return [400, { error: 'not a rider', no: 'key' }, 0]; if (count(makes, who, 6e5, 1) > LIMITS.makes) return LATER; const q = await table.nameOf(k, c); return q.name ? [200, { ok: true, name: q.name }, 0] : [404, { no: 'nobody' }, 0]; }, // whose key came in an old link
  };
}
