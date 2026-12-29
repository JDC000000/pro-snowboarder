// The page's side of fair play and of the owner's numbers: every ride is recorded as it is ridden (proof.js), gets a ticket from the server at its start, and goes with its score. And how much was ridden, for /kpi.html.
// Nothing here ever holds up the game or is needed for it: without an answer the ride goes on, and the score is sent all the same.
import { makeRun } from './run.js'; import { record, optionsOf } from './proof.js';
const PATH = '/api/play', WHO = 'video-part-visitor', LATE = 5000; // LATE: a ticket that took longer than this to come would say the ride began later than it did; it is kept for the next one
const word = (n) => { const b = new Uint8Array(n); try { crypto.getRandomValues(b); } catch { for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256); } return [...b].map((v) => 'abcdefghijkmnpqrstuvwxyz23456789'[v & 31]).join(''); };
const MARKS = ['__playwright__binding__', '__pwInitScripts', '__puppeteer_evaluation_script__', '_phantom', 'callPhantom', '__nightmare', 'domAutomation', 'domAutomationController', '_Selenium_IDE_Recorder', '__webdriver_evaluate', '__driver_evaluate', '__selenium_unwrapped'];
const driven = () => { try { return +(MARKS.some((k) => k in globalThis) || Object.keys(globalThis).some((k) => /^cdc_|^\$cdc_/.test(k)) || /Headless|PhantomJS/i.test(navigator.userAgent) || !!document.querySelector('[id^="claude-agent"]')); } catch { return 0; } }; // the last one: a frame some browser helpers draw round a page while they work it
export function makeFair({ on = true, rider = () => null, device = () => '', invited = false, send = (...a) => fetch(...a), clock = () => performance.now() } = {}) {
  let spare = '', T = null, zone = '', leftAt = 0; const post = async (b, last) => { const text = JSON.stringify(b); if (last && navigator.sendBeacon) try { if (navigator.sendBeacon(PATH, new Blob([text], { type: 'application/json' }))) return null; } catch { /* then the other way */ } const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000); try { const r = await send(PATH, { method: 'POST', keepalive: true, cache: 'no-store', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: text }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(t); } };
  const ask = async (got, about = {}) => { const t0 = clock(), r = await post({ w: 'ride', ...about }); if (typeof r?.t === 'string') got(r.t, clock() - t0); };
  // ---- how much is ridden
  const visit = { s: word(16), r: 0, f: 0, t: 0, z: {}, k: '' }; let p = '', told = -1e9, moved = false; try { p = localStorage.getItem(WHO) || ''; if (!/^[a-z0-9]{16,32}$/.test(p)) localStorage.setItem(WHO, p = word(20)); } catch { p = word(20); } // a word for this browser, made for counting and used for nothing else
  function tell(last = false) { if (!on) return; const q = rider() || {}; if (visit.k && q.key && visit.k !== q.key) Object.assign(visit, { s: word(16), r: 0, f: 0, t: 0, z: {} }); if (q.key) visit.k = q.key; told = clock(); moved = false; post({ w: 'count', p, s: visit.s, r: visit.r, f: visit.f, t: Math.round(visit.t), z: visit.z, ...(q.key && { k: q.key, n: q.name }), ...(invited && { v: 1 }), ...(matchMedia?.('(pointer:coarse)').matches && { d: 1 }), ...(last && { e: 1 }) }, last); }
  if (on && globalThis.document) {
    for (const e of ['keydown', 'keyup', 'pointerdown', 'pointerup']) addEventListener(e, (q) => { if (T) if (q.isTrusted) T.tr++; else T.un++; }, { capture: true, passive: true });
    addEventListener('pointermove', (q) => { if (T && q.isTrusted && q.pointerType !== 'mouse') T.mv++; }, { capture: true, passive: true }); // a thumb that was down before the ride began and never lifts
    addEventListener('pagehide', () => { if (moved || clock() - told > 60000) tell(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && moved) tell(true); }); setTimeout(() => { tell(); ask((t) => { spare ||= t; }); }, 1500);
  }
  const api = {
    // Makes a ride that writes itself down.
    ride(terrain, o, place) {
      const run = record(makeRun(terrain, o)), me = T = { tr: 0, un: 0, mv: 0, pad: 0, hid: 0, pz: 0, t0: clock(), wall: 0, at: clock(), ticket: '' }, step = run.step, loose = run.loose; zone = place?.id || ''; run.fair = me; run.made = { o, draw: place?.draw || 0 };
      if (on) { const own = spare; spare = ''; me.ticket = own; ask((t, ms) => { if (ms < LATE && !run.over && !me.sent) { me.ticket = t; spare ||= own; } else spare ||= t; }, { z: place?.daily ? 'daily' : zone, ...(rider()?.key && { k: rider().key }) }); }
      let s0 = 0; run.step = (inp) => { const over = run.over; if (document.hidden) me.hid++; if (!me.pad && !/^(keys|touch)?$/.test(device() || '')) me.pad = 1; step(inp); if (!over && !run.finished && !document.hidden) { s0 += 1 / 120; if (s0 >= 1) { visit.t += s0; s0 = 0; moved = true; } } if (run.over && !over) api.done(run); }; const finish = run.finish; run.finish = () => { const over = run.over; finish(); if (run.over && !over) api.done(run); };
      run.loose = () => { me.pz++; loose(); }; return run;
    },
    done(run) { const me = run.fair; if (me.done) return; me.done = 1; me.wall = (clock() - me.t0) / 1000; if (run.s.t < 8) return; visit.r++; if (run.finished) visit.f++; if (/^[a-z-]+$/.test(zone)) visit.z[zone] = (visit.z[zone] || 0) + 1; moved = true; setTimeout(() => tell(), 1200); },
    // What goes with a score: { p: the recording, t: the ticket, g: how it was ridden }.
    proof(run) { const me = run.fair; if (!me || !run.tape || !on) return {}; me.sent = 1; if (T === me) T = null; return { p: { r: run.tape.text(), o: optionsOf(run.made.o, run.linger, run.made.draw) }, ...(me.ticket && { t: me.ticket }), g: { wd: +!!navigator.webdriver, au: driven(), tr: me.tr, un: me.un, mv: me.mv, dev: !me.pad && /^(keys|touch)$/.test(device()) ? device() : 'pad', hid: me.hid, pz: me.pz, wall: Math.round(me.wall) } }; },
    async mail(key, m) { const r = await post({ w: 'mail', k: key, m }); return !!r?.ok; }, tell, get spare() { return spare; },
  };
  return api;
}
