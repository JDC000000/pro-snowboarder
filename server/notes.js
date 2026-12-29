// What players tell us and what broke, apart from where it is kept. One note is one line of JSON in the log; the last 500 also stand in one small private file. No name, no address, no way back to a person.
export const LIMITS = { sender: 30, day: 400, writes: 150 }, MOST = 500; // notes a day from one sender and for one copy of the server; writes to the store a day
const words = (v, n) => (typeof v === 'string' ? v.replace(/[\p{Cc}\p{Default_Ignorable_Code_Point}]+/gu, ' ').trim().slice(0, n) : ''), one = (v, re) => (typeof v === 'string' && re.test(v) ? v : ''), num = (v, top) => (Number.isFinite(v) && v >= 0 ? Math.min(top, Math.round(v)) : 0);
const bare = (s) => s.replace(/\b(?:https?|blob|file):\S+/gi, (u) => u.replace(/[?#].*$/, '').replace(/^.*\//, '')).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(address)'); // links and mail addresses do not stay
export function cleanNote(b, now) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null; const kind = one(b.kind, /^(fun|confusing|broken|crash)$/), text = bare(words(b.text, 600)); if (!kind && !text) return null; if (kind === 'crash' && !text) return null;
  return { at: new Date(now).toISOString().slice(0, 16), kind: kind || 'note', text, v: one(b.v, /^[\w.-]{1,16}$/), zone: one(b.zone, /^[a-z-]{1,24}$/), doing: one(b.doing, /^[a-z]{1,12}$/), screen: one(b.screen, /^\d{2,5}x\d{2,5}@\d(\.\d{1,2})?$/), browser: one(b.browser, /^(Chrome|Safari|Firefox|Edge|Samsung|Other) \d{0,3} (iPhone|iPad|Android|Mac|Windows|Linux|Other)$/), fps: num(b.fps, 999), picture: one(b.picture, /^[A-Za-z]{1,10}$/) };
}
// store: { read() -> { file, tag }, write(file, tag) -> true, or false when someone else was first }
export function makeNotes(store, { clock = Date.now, log = console.log, tell = null } = {}) {
  let day = '', sent = 0, writes = 0, by = new Map(), last = Promise.resolve();
  return { async post(b, who = '') {
    const now = clock(), d = new Date(now).toISOString().slice(0, 10); if (d !== day) { day = d; sent = writes = 0; by.clear(); } const q = cleanNote(b, now); if (!q) return [400, { error: 'nothing in it' }]; if (by.size > 5000) by.clear(); by.set(who, (by.get(who) || 0) + 1); if (by.get(who) > LIMITS.sender || ++sent > LIMITS.day) return [429, { error: 'too many, try later' }];
    log(JSON.stringify({ washed: 'note', ...q })); // the log has it whatever happens to the file
    const go = last.then(async () => { for (let k = 0; k < 5 && writes < LIMITS.writes; k++) { const { file, tag } = await store.read(); writes++; if (await store.write({ notes: [...(Array.isArray(file?.notes) ? file.notes : []), q].slice(-MOST) }, tag)) return; await new Promise((ok) => setTimeout(ok, 50 * 2 ** k * (0.5 + Math.random()))); } }).catch((e) => { console.error('notes', e?.name, e?.message); }); last = go; await Promise.all([go, tell?.(q)]); return [200, { ok: true }];
  } };
}
