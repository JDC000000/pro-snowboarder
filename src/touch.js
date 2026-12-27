// Two thumbs on glass. Left half: a stick wherever the thumb lands. Right half: hold to crouch, let go to pop; in the air swipe and hold to spin or flip, or press a grab spot.
// Follows each finger by its pointer id and fills in the same Input record as the keys and the controllers.
const SPOTS = [[1, 'Method'], [2, 'Indy'], [3, 'Tail'], [5, 'Mute'], [6, 'Stalefish'], [4, 'Nose']], MORE = [[7, 'Japan', 196, 126], [8, 'Melon', 196, 108], [9, 'Rocket', 196, 90], [10, 'Crail', 196, 180]], ARC = [[122, 180], [122, 150], [122, 120], [122, 90], [196, 162], [196, 144]]; // two rings round the right thumb: how far out, and the angle
const put = (e, r, a) => { a *= Math.PI / 180; e.style.right = `calc(var(--r) + ${Math.round(-r * Math.cos(a))}px)`; e.style.bottom = `calc(var(--b) + ${Math.round(r * Math.sin(a))}px)`; };
export function makeTouch(root, { onTap = () => {} } = {}) {
  const el = (cls, text = '', label = '') => { const e = document.createElement('div'); e.className = cls; e.textContent = text; if (label) { e.setAttribute('role', 'button'); e.setAttribute('aria-label', label); } root.append(e); return e; };
  const ring = el('tring'), nub = document.createElement('i'), pop = el('tpop', 'Hold'); ring.append(nub); const grabs = SPOTS.map(([g, name], i) => { const e = el(`tgrab g${i}`, name, `Grab, ${name}`); e.dataset.grab = g; put(e, ...ARC[i]); return e; });
  const more = MORE.map(([g, name, r, b]) => { const e = el('tgrab', name, `Grab, ${name}`); e.dataset.grab = g; put(e, r, b); return e; }), fits = () => { for (const e of more) e.style.display = innerWidth < 640 ? 'none' : ''; }; fits(); window.addEventListener('resize', fits); // no room for ten spots on an upright phone
  const pump = el('tpump', 'Pump', 'Pump for speed. Slide sideways to butter'); pump.style.cssText = 'right:calc(var(--r) + 138px);bottom:calc(var(--b) + 14px);width:84px;height:84px;font-size:15px';
  const sig = el('tsig', 'Signature', 'Signature trick'), rew = el('tbtn trew', '◂◂', 'Rewind'), stop = el('tbtn tstop', 'II', 'Pause'), look = el('tbtn tlook', '', 'Look back'); look.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const T = { on: false, pump: null, stick: null, right: null, special: 0, back: 0 }, R = 62; let flying = false, ready = false, left = 3; const extra = new Map();
  const cls = (e, c, v) => { if (e.classList.contains(c) !== v) e.classList.toggle(c, v); };
  function down(e) {
    if (!T.on || (e.pointerType === 'mouse' && !T.mouse)) return; e.preventDefault(); const t = e.target.closest?.('[role=button]'), id = e.pointerId, x = e.clientX, y = e.clientY;
    if (t === rew || t === stop) { onTap(t === rew ? 'rewind' : 'pause'); return; } if (t === look) { T.back = 1; extra.set(id, 'back'); return; } if (t === sig) { T.special = 1; extra.set(id, 'special'); return; }
    if (t === pump) { T.pump = { id, x, y, dx: 0, dy: 0 }; pump.style.background = '#ff9a3c88'; return; }
    if (t?.dataset.grab) { T.right = { id, x, y, dx: 0, dy: 0, grab: +t.dataset.grab, air: true, spot: t }; cls(t, 'on', true); return; }
    if (x < innerWidth * 0.46) { if (T.stick) return; T.stick = { id, x, y, dx: 0, dy: 0 }; ring.style.transform = `translate(${x}px,${y}px)`; nub.style.transform = ''; cls(ring, 'on', true); }
    else if (!T.right) { T.right = { id, x, y, dx: 0, dy: 0, grab: 0, air: flying, spot: null }; cls(pop, 'on', true); }
  }
  function move(e) {
    const s = T.stick?.id === e.pointerId ? T.stick : T.right?.id === e.pointerId ? T.right : T.pump?.id === e.pointerId ? T.pump : null; if (!s) return; s.dx = e.clientX - s.x; s.dy = e.clientY - s.y;
    if (s === T.stick) { const d = Math.hypot(s.dx, s.dy), k = d > R ? R / d : 1; if (d > R * 1.5) { s.x += s.dx * (1 - R * 1.5 / d); s.y += s.dy * (1 - R * 1.5 / d); ring.style.transform = `translate(${s.x}px,${s.y}px)`; } nub.style.transform = `translate(${s.dx * k}px,${s.dy * k}px)`; }
  }
  function up(e) {
    if (T.stick?.id === e.pointerId) { T.stick = null; cls(ring, 'on', false); } else if (T.right?.id === e.pointerId) { if (T.right.spot) cls(T.right.spot, 'on', false); T.right = null; cls(pop, 'on', false); }
    if (T.pump?.id === e.pointerId) { T.pump = null; pump.style.background = ''; }
    const k = extra.get(e.pointerId); if (k) { extra.delete(e.pointerId); T[k] = 0; }
  }
  root.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) root.addEventListener(n, (e) => { if (T.on) e.preventDefault(); }, { passive: false }); // no scrolling, zooming or long-press menus while riding
  const c1 = (v) => Math.max(-1, Math.min(1, v)), soft = (v) => (Math.abs(v) < 0.12 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.12) / 0.88, 1.2)); let buzzed = 0;
  return {
    get on() { return T.on; }, set mouse(v) { T.mouse = v; },
    show(on) { T.on = on; root.hidden = !on; if (!on) this.clear(); },
    read(inp, air) {
      if (air !== flying) { flying = air; if (!air && T.right?.air) { T.right.dead = true; T.right.grab = 0; if (T.right.spot) cls(T.right.spot, 'on', false); } cls(root, 'air', air); pump.style.display = air ? 'none' : ''; if (air) { T.pump = null; pump.style.background = ''; } } // a thumb still down from the air does not load the next jump
      const s = T.stick, r = T.right; if (s) { inp.steer = c1(inp.steer + soft(c1(s.dx / R))); if (s.dy > R * 0.62) { if (air) inp.tweak = 1; else inp.brake = 1; } else if (s.dy < -R * 0.62 && !air) inp.tuck = 1; }
      if (r && !r.dead) { if (r.air) { if (r.grab) inp.grab = r.grab; const far = r.grab ? 40 : 26; if (Math.abs(r.dx) > far && Math.abs(r.dx) > Math.abs(r.dy) * 0.6) inp.spin = r.dx > 0 ? -1 : 1; if (Math.abs(r.dy) > far && Math.abs(r.dy) > Math.abs(r.dx) * 0.6) inp.flip = r.dy > 0 ? -1 : 1; } else inp.crouch = 1; }
      if (T.pump) { const q = T.pump; if (Math.abs(q.dx) > 26) inp.spin = q.dx > 0 ? -1 : 1; inp.pump = 1; if (inp.spin && Math.abs(q.dy) > 26) { inp.flip = q.dy > 0 ? -1 : 1; } } // slid down: on the tail
      if (T.special) inp.special = 1; if (T.back) inp.back = 1; return inp;
    },
    ready(v) { if (v !== ready) { ready = v; cls(root, 'ready', v); } },
    rewinds(n) { if (n !== left) { left = n; cls(rew, 'none', n < 1); } }, fallen(v) { cls(rew, 'now', v && left > 0); },
    buzz(strong, weak, ms) { const now = performance.now(); if (now < buzzed || strong + weak < 0.3) return; buzzed = now + ms; try { navigator.vibrate?.(Math.round(Math.min(220, ms * Math.min(1, strong * 0.8 + weak * 0.4)))); } catch { /* no motor */ } },
    clear() { T.pump = null; pump.style.background = ''; T.stick = null; T.right = null; T.special = 0; T.back = 0; extra.clear(); for (const e of root.children) e.classList.remove('on'); },
    state: T,
  };
}
export const touchy = () => { try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && /iPad|iPhone|Android|Mobile|Macintosh/.test(navigator.userAgent) && !matchMedia('(any-pointer: fine)').matches); } catch { return false; } };
