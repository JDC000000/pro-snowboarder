// Two thumbs on glass. Left half: a stick wherever the thumb lands. Right half: hold to crouch, let go to pop, swipe while holding to wind up a spin; in the air swipe and hold to spin or flip, or press a grab spot. On a rail swipe to turn, hold and let go to pop off.
// Follows each finger by its pointer id and fills in the same Input record as the keys and the controllers.
const SPOTS = [[1, 'Method'], [2, 'Indy'], [3, 'Tail'], [5, 'Mute'], [6, 'Stalefish'], [4, 'Nose']], MORE = [[7, 'Japan'], [8, 'Melon'], [9, 'Rocket'], [10, 'Crail']], ARC = [[122, 180], [122, 150], [122, 120], [122, 90], [196, 162], [196, 144]]; // two rings round the right thumb: how far out, and the angle
const WIDE = [[196, 126], [196, 108], [196, 90], [196, 180]], TALL = [[268, 90], [206, 107], [196, 90], [276, 103]]; // the four others: on the outer ring when the phone lies on its side, up the edge of an upright one, clear of the rider
const put = (e, r, a) => { a *= Math.PI / 180; e.style.insetInlineEnd = `calc(var(--r) + ${Math.round(-r * Math.cos(a))}px)`; e.style.bottom = `calc(var(--b) + ${Math.round(r * Math.sin(a))}px)`; };
const HAND = 'video-part-lefty'; let lefty = false; try { lefty = localStorage.getItem(HAND) === '1'; } catch { /* storage may be blocked */ }
export const handed = (t) => (lefty ? String(t).replace(/\b(left|right)(?=( thumb| side|\*? jumps))/gi, (w) => ({ left: 'right', right: 'left', Left: 'Right', Right: 'Left' })[w]).replace(/anywhere on the left/, 'anywhere on the right') : t); // the words for a rider who steers with the right thumb
const R = 62, FULL = 44, DEAD = 7, FAR = 64, SWIPE = 26; // px: the ring that is drawn; a full turn; no turn at all; how far a swipe can be ahead of where it turns back from; what counts as a swipe
export function makeTouch(root, { onTap = () => {} } = {}) {
  const el = (cls, text = '', label = '') => { const e = document.createElement('div'); e.className = cls; e.textContent = text; if (label) { e.setAttribute('role', 'button'); e.setAttribute('aria-label', label); } root.append(e); return e; };
  const ring = el('tring'), nub = document.createElement('i'), pop = el('tpop', 'Hold'); ring.append(nub); SPOTS.forEach(([g, name], i) => { const e = el(`tgrab g${i}`, name, `Grab, ${name}`); e.dataset.grab = g; put(e, ...ARC[i]); });
  const more = MORE.map(([g, name]) => { const e = el('tgrab', name, `Grab, ${name}`); e.dataset.grab = g; return e; });
  const pump = el('tpump', 'Pump', 'Pump for speed. Slide sideways to butter'); pump.style.cssText = 'inset-inline-end:calc(var(--r) + 138px);bottom:calc(var(--b) + 14px);width:84px;height:84px;font-size:15px';
  const sig = el('tsig', 'Signature', 'Signature trick'), rew = el('tbtn trew', '◂◂', 'Rewind'), stop = el('tbtn tstop', 'II', 'Pause'), look = el('tbtn tlook', '', 'Look back'); look.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  // stick, right, pump: the finger on each, or null. grabs: the fingers on grab spots, the newest last. special, back: held down or not
  const T = { on: false, pump: null, stick: null, right: null, grabs: [], special: 0, back: 0, mode: 'ground' }; let flying = false, ready = false, left = 3, soon = false, airT = 9, popped = true; const extra = new Map(), free = new Map(), taps = []; let quick = [], lastId = -1; // free: fingers down with nothing to do. taps: came and went between two frames, told once
  const cls = (e, c, v) => { if (e.classList.contains(c) !== v) e.classList.toggle(c, v); }, lit = (v) => { pump.style.background = v ? '#ff9a3c88' : ''; };
  const shape = () => { const tall = innerWidth < innerHeight; if (shape.tall !== undefined && shape.tall !== tall) api.clear(); shape.tall = tall; more.forEach((e, i) => put(e, ...(tall ? TALL : WIDE)[i])); }; // turned round: every finger is somewhere else on the page now
  const side = () => { root.style.direction = lefty ? 'rtl' : ''; };
  const steers = (x) => (lefty ? innerWidth - x : x) < innerWidth * 0.46, slot = (id, x, y, o) => ({ id, x, y, dx: 0, dy: 0, seen: false, ...o });
  function take(id, x, y) { // a finger on open glass. false when that thumb is down already
    if (steers(x)) { if (T.stick) return false; T.stick = slot(id, x, y); ring.style.transform = `translate(${x}px,${y}px)`; nub.style.transform = ''; cls(ring, 'on', true); return true; }
    if (T.right) return false; const air = flying && T.mode !== 'rail'; T.right = slot(id, x, y, { air: air && (popped || airT > 0.15), used: false, dead: false, at: performance.now(), load: false }); cls(pop, 'on', true); return true; // just past the lip it still jumps, as the key does
  }
  function down(e) {
    if (!T.on || (e.pointerType === 'mouse' && !T.mouse)) return; e.preventDefault(); const t = e.target.closest?.('[role=button]'), id = e.pointerId, x = e.clientX, y = e.clientY; lastId = id; if (find(id)) up(e);
    if (t === rew || t === stop) { onTap(t === rew ? 'rewind' : 'pause'); return; } if (t === look) { T.back = 1; extra.set(id, 'back'); return; } if (t === sig) { T.special = 1; extra.set(id, 'special'); return; }
    if (t === pump) { if (!T.pump) { T.pump = slot(id, x, y); lit(true); } return; }
    if (t?.dataset.grab) { T.grabs.push(slot(id, x, y, { grab: +t.dataset.grab, spot: t })); cls(t, 'on', true); return; }
    if (!take(id, x, y)) free.set(id, [x, y]);
  }
  const find = (id) => (T.stick?.id === id ? T.stick : T.right?.id === id ? T.right : T.pump?.id === id ? T.pump : T.grabs.find((q) => q.id === id) || null);
  function move(e) {
    const s = find(e.pointerId); if (!s) { if (free.has(e.pointerId)) free.set(e.pointerId, [e.clientX, e.clientY]); return; } s.dx = e.clientX - s.x; s.dy = e.clientY - s.y;
    if (s === T.stick) { const d = Math.hypot(s.dx, s.dy), k = d > R ? R / d : 1; if (d > R) { s.x += s.dx * (1 - k); s.y += s.dy * (1 - k); s.dx *= k; s.dy *= k; ring.style.transform = `translate(${s.x}px,${s.y}px)`; } nub.style.transform = `translate(${s.dx}px,${s.dy}px)`; return; } // the ring comes along, so turning the other way is always a short move
    const cx = Math.max(-FAR, Math.min(FAR, s.dx)), cy = Math.max(-FAR, Math.min(FAR, s.dy)); s.x += s.dx - cx; s.y += s.dy - cy; s.dx = cx; s.dy = cy;
  }
  function up(e) {
    const id = e.pointerId, s = find(id); free.delete(id); if (s) { if (!s.seen && e.type !== 'pointercancel') taps.push(s === T.pump ? { pump: 1 } : s.grab ? { grab: s.grab } : s === T.right && !s.air ? { crouch: 1 } : {}); drop(s); }
    const k = extra.get(id); if (k) { extra.delete(id); if (![...extra.values()].includes(k)) T[k] = 0; }
  }
  function drop(s) {
    if (s === T.stick) { T.stick = null; cls(ring, 'on', false); } else if (s === T.right) { T.right = null; cls(pop, 'on', false); } else if (s === T.pump) { T.pump = null; lit(false); } else { T.grabs = T.grabs.filter((q) => q !== s); if (!T.grabs.some((q) => q.spot === s.spot)) cls(s.spot, 'on', false); return; }
    for (const [id, [x, y]] of free) if (steers(x) ? !T.stick : !T.right) { free.delete(id); take(id, x, y); } // the other thumb was down on that side all along: it takes over
  }
  // The browser may lose the end of a touch when a call or the Control Center comes over the page: no finger on the glass means nothing is held.
  const gone = (e) => { if (e.touches && !e.touches.length) api.clear(true); }, first = (e) => { if (!T.on || e.touches?.length !== 1) return; for (const id of [...free.keys()]) if (id !== lastId) free.delete(id); for (const q of [T.stick, T.right, T.pump, ...T.grabs]) if (q && q.id !== lastId) drop(q); for (const [id, k] of [...extra]) if (id !== lastId) { extra.delete(id); T[k] = 0; } }; // one finger on the glass: whatever else is still held was lost
  root.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); for (const n of ['touchend', 'touchcancel']) window.addEventListener(n, gone, { passive: true }); root.addEventListener('touchstart', first, { passive: true });
  for (const n of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'contextmenu', 'dblclick']) root.addEventListener(n, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // no scrolling, zooming, going back from the edge or long-press menus while riding, and no click on what comes up under a finger that pressed pause
  const steer = (dx) => { const d = Math.abs(dx); return d <= DEAD ? 0 : Math.sign(dx) * Math.min(1, Math.pow((d - DEAD) / (FULL - DEAD), 1.1)); }, over = (a, b, far) => Math.abs(a) > far && Math.abs(a) > Math.abs(b) * 0.6; let buzzed = 0;
  const turn = (q, inp, far) => { const x = over(q.dx, q.dy, far), y = over(q.dy, q.dx, far); if (x) inp.spin = q.dx > 0 ? -1 : 1; if (y) { inp.flip = q.dy > 0 ? -1 : 1; if (q.dy < 0) inp.tuck = 1; } return x || y; }; // up goes with the tuck, as on the keys: in a fast spin it tips him off his axis
  const api = {
    get on() { return T.on; }, set mouse(v) { T.mouse = v; }, get lefty() { return lefty; }, set lefty(v) { lefty = !!v; try { localStorage.setItem(HAND, lefty ? '1' : ''); } catch { /* storage may be blocked */ } api.clear(); side(); },
    show(on) { T.on = on; root.hidden = !on; if (!on) this.clear(); else shape(); },
    // Once a frame, before the reading: what the rider is doing. The Pump button comes back just before he lands, for the stomp.
    look(s) { T.mode = s.mode; airT = s.airT; popped = !!s.popped; const n = s.mode === 'air' && s.airT > 0.3 && s.ttl < 0.45; if (n !== soon) { soon = n; cls(root, 'soon', n); } quick = taps.splice(0); },
    read(inp, air) {
      const rail = air && T.mode === 'rail', up0 = air && !rail; if (air !== flying) {
        flying = air; const q = T.right; if (!air) { if (q?.air) { if (q.used) q.dead = true; else { q.air = false; q.x += q.dx; q.y += q.dy; q.dx = q.dy = 0; } } /* a thumb that was busy in the air does not load the next jump, one that only waits there does */ for (const g of [...T.grabs]) g.dead = true; } else if (T.pump) { T.pump = null; lit(false); }
      } cls(root, 'air', up0);
      const s = T.stick, r = T.right; if (s) { s.seen = true; inp.steer = Math.max(-1, Math.min(1, inp.steer + steer(s.dx))); if (Math.abs(s.dy) > 34 && Math.abs(s.dy) > Math.abs(s.dx) * 0.7) { if (s.dy > 0) { if (up0) inp.tweak = 1; else inp.brake = 1; } else if (!up0) inp.tuck = 1; } }
      if (r && !r.dead) {
        r.seen = true; if (up0 && !r.air && (over(r.dx, r.dy, SWIPE) || over(r.dy, r.dx, SWIPE) || airT > 0.3)) r.air = true; // held on past the lip: a swipe lets go of the jump and turns
        if (r.air) { if (turn(r, inp, SWIPE)) r.used = true; } else if (rail) { const w = over(r.dx, r.dy, SWIPE); if (w) inp.spin = r.dx > 0 ? -1 : 1; if (!r.load && !w && performance.now() - r.at > 110) r.load = true; if (w && !r.load) r.used = true; if (r.load) inp.crouch = 1; } // a swipe turns him on it, a hold loads the pop
        else { inp.crouch = 1; if (over(r.dx, r.dy, 34)) inp.spin = r.dx > 0 ? -1 : 1; } // winding up
      }
      const g = T.grabs.at(-1); if (up0) for (const q of T.grabs) if (!q.dead) { q.seen = true; turn(q, inp, 40); } if (g && up0 && !g.dead) inp.grab = g.grab;
      if (T.pump) { const q = T.pump; q.seen = true; inp.pump = 1; if (!up0) { if (Math.abs(q.dx) > SWIPE) inp.spin = q.dx > 0 ? -1 : 1; if (inp.spin && Math.abs(q.dy) > SWIPE) inp.flip = q.dy > 0 ? -1 : 1; else if (q.dy > SWIPE && Math.abs(inp.steer) > 0.6) inp.grab = 1; } } // sideways: a butter, down as well: on the tail. Down in a hard turn: a hand on the snow
      for (const q of quick) for (const k in q) if (k !== 'grab' || up0) inp[k] = q[k];
      if (T.special) inp.special = 1; if (T.back) inp.back = 1; return inp;
    },
    ready(v) { if (v !== ready) { ready = v; cls(root, 'ready', v); } },
    rewinds(n) { if (n !== left) { left = n; cls(rew, 'none', n < 1); } }, fallen(v) { cls(rew, 'now', v && left > 0); },
    buzz(strong, weak, ms) { const now = performance.now(); if (now < buzzed || strong + weak < 0.3) return; buzzed = now + ms; try { navigator.vibrate?.(Math.round(Math.min(220, ms * Math.min(1, strong * 0.8 + weak * 0.4)))); } catch { /* no motor */ } },
    clear(keep = false) { T.pump = T.stick = T.right = null; T.grabs = []; lit(false); T.special = 0; T.back = 0; extra.clear(); free.clear(); if (!keep) { taps.length = 0; quick = []; } for (const e of root.children) e.classList.remove('on'); },
    state: T,
  };
  side(); shape(); window.addEventListener('resize', shape); return api;
}
export const touchy = () => { try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && /iPad|iPhone|Android|Mobile|Macintosh/.test(navigator.userAgent) && !matchMedia('(any-pointer: fine)').matches); } catch { return false; } };
