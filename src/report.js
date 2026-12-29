// "Tell us": a word from the player, and what broke, sent to /api/feedback with the version, the zone, the screen and the frame rate. No name, nothing that says who it was.
import { step } from './ui.js';
const PATH = '/api/feedback', MOST = 3; // reports of things that broke, for one visit
export function browserOf(ua = '', touch = 0) { // 'Safari 18 iPhone': the family and the big number, no more
  const on = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux|CrOS/.test(ua) ? 'Linux' : 'Other';
  for (const [n, re] of [['Edge', /Edg(?:e|A|iOS)?\/(\d+)/], ['Samsung', /SamsungBrowser\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Safari', /Version\/(\d+).*Safari/]]) { const m = re.exec(ua); if (m) return `${n} ${m[1].slice(0, 3)} ${on}`; } return `${/AppleWebKit/.test(ua) && /iPhone|iPad/.test(on) ? 'Safari' : 'Other'} 0 ${on}`; // inside another app there is no version
}
const QUIET = /ResizeObserver loop|AbortError|NotAllowedError|play\(\) request|^Script error/, tidy = (e) => String((e && (e.stack || e.message)) || e || '').replace(/(https?|file|blob):[^\s)]*\/([\w.-]+)(\?[^\s:)]*)?(#[^\s:)]*)?/g, '$2');
const CSS = `#tellus>div{width:min(calc(1240*var(--u)),100%)}#tellus .top{display:flex;justify-content:space-between;align-items:center;gap:1rem}#tellus textarea{font:inherit;font-size:max(1em,16px);color:var(--ink);background:#fff;border:calc(5*var(--u)) solid var(--ink);border-radius:calc(10*var(--u));padding:.5em .7em;width:100%;height:7.5em;resize:none;user-select:text;-webkit-user-select:text}#tellus [aria-pressed=true]{background:var(--pink);color:#fff;--top:#ff8db7;--low:#c0135a}#tellus .small{color:var(--soft);font-size:.88em}#tellus .said{font-weight:700;min-height:1.2em}#tellus .go .sign{font-size:calc(38*var(--u))}`;
// info: () => ({ zone, doing, fps, picture }), whatever the game knows; all of it may be left out.
export function makeReport({ version = '', info = () => ({}), send = (...a) => fetch(...a), online = /\.vercel\.app$/.test(globalThis.location?.hostname || '') } = {}) {
  let el = null, back = null, kind = '', n = 0; const seen = new Set();
  const facts = () => { let i = {}; try { i = info() || {}; } catch { /* the game is not up yet */ } const s = /^(\w+) \w+ ([a-z-]+)/.exec((() => { try { return globalThis.vpState?.() || ''; } catch { return ''; } })()) || []; return { v: String(version).replace(/\s+/g, '-').slice(0, 16), zone: i.zone || s[2] || '', doing: i.doing || s[1] || '', fps: Math.round(i.fps) || 0, picture: i.picture || '', screen: `${innerWidth}x${innerHeight}@${Math.round((devicePixelRatio || 1) * 100) / 100}`, browser: browserOf(navigator.userAgent, navigator.maxTouchPoints) }; };
  const post = async (b) => { if (!online) return null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000); try { return (await send(PATH, { method: 'POST', keepalive: true, signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...facts(), ...b }) })).status; } catch { return 0; } finally { clearTimeout(t); } };
  function build() {
    if (el) return; const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }, btn = (text, f, cls = 'alt') => { const b = h('button', `sign ${cls}`, text); b.type = 'button'; b.addEventListener('click', f); return b; };
    document.head.append(h('style', '', CSS)); el = h('section', 'over'); el.id = 'tellus'; el.hidden = true; el.setAttribute('aria-label', 'Tell us'); const box = h('div'), top = h('div', 'top'), picks = h('div', 'go'), text = h('textarea'), said = h('p', 'said'), done = btn('Close', () => api.close()), ship = btn('Send it', sendIt, 'pink main'), go = h('div', 'go'); text.maxLength = 600; text.placeholder = 'What happened? Where did you get stuck? What made you laugh?'; text.setAttribute('aria-label', 'What happened'); said.setAttribute('role', 'status');
    for (const [k, w] of [['fun', 'That was fun'], ['confusing', 'I got lost'], ['broken', 'It broke']]) { const b = btn(w, () => { kind = kind === k ? '' : k; for (const o of picks.children) o.setAttribute('aria-pressed', o === b && !!kind); }); b.setAttribute('aria-pressed', false); picks.append(b); }
    top.append(h('h2', '', 'Tell us'), done); go.append(ship); box.append(top, picks, text, go, said, h('p', 'small', 'We get your words, the zone, the screen size, the browser and the frame rate. No name.')); el.append(box); document.body.append(el); el.parts = { text, said, ship, picks };
    el.addEventListener('keydown', (e) => { if (e.isComposing) return; e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); api.close(); } else if (/^Arrow/.test(e.code) && e.target !== text) { e.preventDefault(); step(el, { ArrowUp: 12, ArrowDown: 13, ArrowLeft: 14, ArrowRight: 15 }[e.code]); } });
  }
  async function sendIt() {
    const { text, said, ship, picks } = el.parts, t = text.value.trim(); if (!t && !kind) { said.textContent = 'Pick one, or write a line first.'; return; } ship.disabled = true; said.textContent = 'Sending'; const r = await post({ kind, text: t }); ship.disabled = false;
    if (r === 200) { text.value = ''; kind = ''; for (const o of picks.children) o.setAttribute('aria-pressed', false); said.textContent = 'Got it. Thank you.'; } else said.textContent = r === null ? 'This copy cannot send anything. Tell us yourself.' : r === 429 ? 'That is a lot of notes. Try again tomorrow.' : 'It did not go. Your words are still here, try again in a minute.';
  }
  const api = {
    open() { build(); back = document.activeElement; el.parts.said.textContent = ''; el.hidden = false; el.parts.picks.firstChild.focus({ preventScroll: true }); },
    close() { if (!el || el.hidden) return; el.hidden = true; back?.isConnected && back.focus?.({ preventScroll: true }); },
    // Never throws, never waits, and the same fault goes once.
    crash(err) { try { const t = tidy(err).slice(0, 600); if (!t || QUIET.test(t) || n >= MOST || globalThis.window?.vpTheirs?.(err)) return; const id = t.split('\n')[0].slice(0, 120); if (seen.has(id)) return; seen.add(id); n++; post({ kind: 'crash', text: t }); } catch { /* a report must not break anything */ } },
  };
  if (globalThis.window?.addEventListener) { window.addEventListener('error', (e) => { if (e.error || e.message) api.crash(e.error || e.message); }); window.addEventListener('unhandledrejection', (e) => api.crash(e.reason)); document.addEventListener('webglcontextlost', () => api.crash('webglcontextlost'), true); }
  return api;
}
