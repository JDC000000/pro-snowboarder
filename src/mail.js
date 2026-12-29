// The e-mail box: never needed, asked for once, and seen by the owner alone. What was typed is kept on this device so that it can be changed, and goes to the server only to stand on the owner's page.
const KEEP = 'video-part-mail', ASKED = 'video-part-mail-asked', LINE = 'Optional. Only Jon sees it, to reach you if you win.';
export const mailOk = (v) => /^[^\s@<>"'`,;:()\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/i.test(v) && v.length <= 120;
const h = (tag, cls, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const CSS = '.mail{display:grid;gap:.25rem;margin-top:.5em;font-weight:700}.mail input{background:#fff;color:var(--ink);border:calc(5*var(--u)) solid var(--ink);border-radius:calc(10*var(--u));padding:0 .7em;min-height:max(2.2em,44px);width:100%;max-width:22em;font-size:max(1em,16px);user-select:text;-webkit-user-select:text}.mail small{font-weight:500;font-size:max(.86em,12px);line-height:1.25}.mail .row2{display:flex;flex-wrap:wrap;gap:.5em .8em;align-items:center}.mail .row2 input{flex:1 1 12em}.mail .row2 button{min-height:44px;padding:0 .8em}.mail .plain2{text-decoration:underline;text-underline-offset:.2em}';
export function makeMail(send) {
  let n = 0; const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, css = () => { if (!document.getElementById('mailCss')) { const s = h('style', '', CSS); s.id = 'mailCss'; document.head.append(s); } };
  const input = () => { const e = h('input'); e.type = 'email'; e.id = `mail${n++}`; e.maxLength = 120; e.autocomplete = 'email'; e.autocapitalize = 'none'; e.spellcheck = false; e.enterKeyHint = 'done'; e.placeholder = 'you@example.com'; for (const k of ['keydown', 'keyup']) e.addEventListener(k, (q) => { if (q.key !== 'Escape' && q.key !== 'Enter') q.stopPropagation(); }); return e; };
  const api = {
    of: (key) => get(KEEP)[key] || '', asked: () => !!get(ASKED).at,
    // Gives it to the server: '' clears it. False when nobody answered; then it goes with the next visit.
    async set(key, m) { if (!key || (m && !mailOk(m))) return false; const l = get(KEEP), late = get(`${KEEP}-late`); if (m) l[key] = m; else delete l[key]; put(KEEP, l); put(ASKED, { at: Date.now() }); late[key] = 1; put(`${KEEP}-late`, late); const ok = await send(key, m); if (ok) { const q = get(`${KEEP}-late`); delete q[key]; put(`${KEEP}-late`, q); } return ok; },
    async late() { for (const k in get(`${KEEP}-late`)) await api.set(k, api.of(k)); },
    // The box itself, to stand under a name. .take(key): what was typed belongs to this rider now. .wrong: there is something in it that is no address.
    box() { css(); const e = h('label', 'mail', 'Email'), i = input(); e.htmlFor = i.id; e.append(i, h('small', '', LINE)); e.input = i; Object.defineProperty(e, 'wrong', { get: () => !!i.value.trim() && !mailOk(i.value.trim()) }); e.take = (key) => { const v = i.value.trim(); if (v && key && mailOk(v)) { i.value = ''; api.set(key, v); } }; return e; },
    // The same with its own buttons: to change it, or the one time an old rider is asked.
    form(key, { once = false, done = () => {} } = {}) {
      css(); if (once) put(ASKED, { at: Date.now() }); const e = h('div', 'mail'), l = h('label', '', once ? 'Leave an email?' : 'Your email'), i = input(), row = h('div', 'row2'), ok = h('button', once ? 'plain2' : 'sign amber', 'Keep it'), no = h('button', 'plain2', once ? 'No thanks' : 'Clear it'), say = h('small', '', LINE); say.setAttribute('role', 'status'); l.htmlFor = i.id; i.value = api.of(key); ok.type = no.type = 'button';
      const go = async (v) => { if (v && !mailOk(v)) { say.textContent = 'That does not look like an address. Have another look'; i.focus(); return; } ok.disabled = no.disabled = true; const r = await api.set(key, v); say.textContent = v ? (r ? 'Kept. Only Jon sees it.' : 'Kept here. It goes to Jon as soon as there is a connection.') : 'Cleared.'; row.remove(); l.remove(); setTimeout(() => { e.remove(); done(); }, 2500); };
      ok.addEventListener('click', () => go(i.value.trim() || (once ? 'x' : ''))); no.addEventListener('click', () => { if (once) { e.remove(); done(); } else { i.value = ''; go(''); } }); i.addEventListener('keydown', (q) => { if (q.key === 'Enter') { q.preventDefault(); q.stopPropagation(); ok.click(); } }); row.append(i, ok, no); e.append(l, row, say); return e;
    },
  };
  let going = false; const again = async () => { if (going || document.hidden || !Object.keys(get(`${KEEP}-late`)).length) return; going = true; try { await api.late(); } finally { going = false; } }; globalThis.addEventListener?.('online', () => setTimeout(again, 1500)); globalThis.document?.addEventListener('visibilitychange', again); // typed without a connection: it goes as soon as there is one
  return api;
}
