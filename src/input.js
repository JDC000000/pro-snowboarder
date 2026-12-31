// Keyboard and game controller to the same Input record the bots write.
// Keys are places on the board, not letters (KeyboardEvent.code), so WASD sits under the same fingers on every layout. Everything here can be moved in Settings.
export const ACTIONS = [['left', 'Turn left', 'KeyA'], ['right', 'Turn right', 'KeyD'], ['tuck', 'Tuck, front flip', 'KeyW'], ['brake', 'Slow down, backflip', 'KeyS'], ['pop', 'Jump', 'Space'], ['spinL', 'Spin left, butter on snow', 'KeyQ'], ['spinR', 'Spin right, butter on snow', 'KeyE'], ['grab', 'Method grab', 'KeyJ'], ['indy', 'Indy', 'KeyK'], ['tail', 'Tail grab', 'KeyL'], ['nose', 'Nose grab', 'KeyI'], ['mute', 'Mute', 'KeyO'], ['stale', 'Stalefish', 'Comma'], ['japan', 'Japan', 'Period'], ['melon', 'Melon', 'Semicolon'], ['crail', 'Crail', 'Quote'], ['rocket', 'Rocket', 'Slash'], ['tweak', 'Pump on snow, tweak a grab', 'ShiftLeft'], ['special', 'Signature trick', 'KeyX'], ['look', 'Look back', 'KeyZ'], ['rewind', 'Rewind', 'KeyB'], ['retry', 'Retry', 'KeyR'], ['pause', 'Pause', 'KeyP']];
const DOES = { left: 'l', right: 'r', tuck: 'tuck', brake: 'brake', pop: 'crouch', spinL: 'left', spinR: 'right', grab: 1, indy: 2, tail: 3, nose: 4, mute: 5, stale: 6, japan: 7, melon: 8, rocket: 9, crail: 10, tweak: 'tweak', special: 'special', look: 'back' }, TELLS = { rewind: 'KeyB', retry: 'KeyR', pause: 'KeyP' };
const ALSO = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'tuck', ArrowDown: 'brake', ShiftRight: 'tweak', KeyV: 'tweak', Backspace: 'rewind' }; // spare keys that work until they are given another job
const NOKEY = /^(Escape|Enter|NumpadEnter|Tab|CapsLock|ContextMenu|PrintScreen|F\d+|(Meta|Control|Alt)(Left|Right)|OS.*|Arrow.*|Backquote|Fn.*|Audio.*|Media.*|)$/;
// The four grabs that came with version 6: somebody who moved keys before may already use theirs for another job, so they step aside to a number key.
const LATER = { japan: 'Digit7', melon: 'Digit8', rocket: 'Digit9', crail: 'Digit0' };
export const keyMap = (own = {}) => { const by = {}; for (const [id, , code] of ACTIONS) by[id] = typeof own?.[id] === 'string' && !NOKEY.test(own[id]) ? own[id] : code; for (const id in LATER) if (own?.[id] === undefined && Object.keys(by).some((k) => k !== id && by[k] === by[id])) by[id] = LATER[id]; return new Set(Object.values(by)).size === ACTIONS.length ? by : Object.fromEntries(ACTIONS.map((a) => [a[0], a[2]])); }; // a map with one key doing two jobs is not used
const WORDS = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', Comma: 'Comma', Period: 'Period', Semicolon: ';', Quote: "'", Slash: '/', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'Page up', PageDown: 'Page down' };
export const keyWord = (code, letters = null) => { const l = letters?.get?.(code); return /^(Key|Digit|Semicolon|Quote|Bracket|Slash|Minus|Equal|IntlBackslash)/.test(code) && l && l.trim() ? l.toUpperCase() : WORDS[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '); };
// What to call each control in a hint, for the thing in the player's hands.
const PAD = { pop: 'A', spinR: 'right stick right', spinL: 'right stick left', grab: 'X', mute: 'L3', stale: 'A', tweak: 'LB', special: 'both triggers', turn: 'the left stick', slash: 'LT and a turn', flip: 'right stick down', rewind: 'View', retry: 'Hold View', pause: 'Menu', look: 'R3', pump: 'LB', butter: 'the right stick sideways', japan: 'D-pad left', melon: 'D-pad down', rocket: 'D-pad up', crail: 'D-pad right', ok: 'A', back: 'B', next: 'RB', prev: 'LB' };
export const NAMES = {
  keys: { pop: 'Space', spinR: 'E', spinL: 'Q', grab: 'J', mute: 'O', stale: 'Comma', tweak: 'Shift', special: 'X', turn: 'A and D', slash: 'S and a turn', flip: 'S', rewind: 'B', retry: 'R', pause: 'P', look: 'Z', pump: 'Shift or V', butter: 'Q or E', japan: 'Period', melon: ';', rocket: '/', crail: "'", ok: 'Enter', back: 'Esc' },
  pad: PAD,
  sony: { ...PAD, pop: '✕', grab: '□', stale: '✕', tweak: 'L1', pump: 'L1', special: 'L2 and R2', slash: 'L2 and a turn', rewind: 'Create', retry: 'Hold Create', pause: 'Options', ok: '✕', back: '○', next: 'R1', prev: 'L1' },
  nintendo: { ...PAD, pop: 'B', grab: 'Y', stale: 'B', tweak: 'L', pump: 'L', special: 'ZL and ZR', slash: 'ZL and a turn', rewind: 'Minus', retry: 'Hold Minus', pause: 'Plus', look: 'the right stick, pressed in,', ok: 'B', back: 'A', next: 'R', prev: 'L' },
  touch: { pop: 'your right thumb', spinR: 'a swipe right', spinL: 'a swipe left', grab: 'a grab spot', mute: 'Mute', stale: 'Stalefish', tweak: 'your left thumb down', pump: 'Pump', butter: 'Butter', japan: 'Japan', melon: 'Melon', rocket: 'Rocket', crail: 'Crail', special: 'the big button', turn: 'your left thumb', slash: 'Pull down and turn', flip: 'a swipe down', rewind: 'the rewind button', retry: 'Retry', pause: 'the pause button', look: 'the eye', ok: 'A tap', back: 'Back' },
};
// Controllers the browser has not sorted out itself. Each list is where our seventeen buttons are (0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 View, 9 Menu, 10 L3, 11 R3, 12-15 pad up, down, left, right), then the two sticks.
// b3 a button, t5 a trigger on an axis that rests at -1, h9.4 one way of a hat switch on an axis (0 up, 2 right, 4 down, 6 left), a6+ one half of an axis, x3 a stick axis, x3- turned round.
const HAT = (n) => [`h${n}.0`, `h${n}.4`, `h${n}.6`, `h${n}.2`], TWO = (x, y) => [`a${y}-`, `a${y}+`, `a${x}-`, `a${x}+`], b = (l) => l.map((n) => `b${n}`), X = (...l) => l.map((n) => `x${n}`);
const LAYOUT = {
  sonyHid: { buttons: [...b([1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11]), ...HAT(9)], axes: X(0, 1, 2, 5) }, // Firefox and Safari on a Mac or Windows, DualShock 4 and DualSense
  sonyLinux: { buttons: [...b([0, 1, 3, 2, 4, 5, 6, 7, 8, 9, 11, 12]), ...TWO(6, 7)], axes: X(0, 1, 3, 4) },
  switchHid: { buttons: [...b([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), ...HAT(9)], axes: X(0, 1, 2, 3) },
  switchLinux: { buttons: [...b([0, 1, 3, 2, 5, 6, 7, 8, 9, 10, 12, 13]), ...TWO(4, 5)], axes: X(0, 1, 2, 3) },
  xboxLinux: { buttons: [...b([0, 1, 2, 3, 4, 5]), 't2', 't5', ...b([6, 7, 9, 10]), ...TWO(6, 7)], axes: X(0, 1, 3, 4) },
  xboxHid: { buttons: [...b([0, 1, 3, 4, 6, 7]), 't3', 't4', ...b([10, 11, 13, 14]), ...HAT(9)], axes: X(0, 1, 2, 5) },
  bitdo: { buttons: [...b([1, 0, 4, 3, 6, 7, 8, 9, 10, 11, 13, 14]), ...HAT(9)], axes: X(0, 1, 2, 5) }, // its own mode, not Xbox or Switch mode
};
export function family(id = '') { return /054c|sony|dualsense|dualshock|playstation|^wireless controller/i.test(id) ? 'sony' : /057e|nintendo|switch|joy-?con|pro controller/i.test(id) ? 'nintendo' : 'pad'; }
export function layoutOf(p) { // null: read it as it is
  if (p.mapping !== '') return null; const id = p.id || '', n = p.axes.length, hat = n >= 10, fam = family(id);
  if (fam === 'sony') return hat ? LAYOUT.sonyHid : n >= 8 ? LAYOUT.sonyLinux : null; if (fam === 'nintendo') return hat ? LAYOUT.switchHid : n >= 6 ? LAYOUT.switchLinux : null;
  if (/2dc8|8bitdo/i.test(id)) return hat ? LAYOUT.bitdo : n >= 8 ? LAYOUT.xboxLinux : null; if (/045e|xbox|x-?box|xinput|microsoft/i.test(id)) return hat ? LAYOUT.xboxHid : n >= 8 ? LAYOUT.xboxLinux : null;
  return hat ? { buttons: [...b([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), ...HAT(9)], axes: X(0, 1, 2, 5) } : n >= 8 && p.buttons.length < 14 ? LAYOUT.xboxLinux : null;
}
const way = (v) => (Math.abs(v) < 0.02 || Math.abs(v) > 1.02 ? -1 : Math.round((v + 1) * 3.5)); // a hat at rest reads outside -1..1, or 0 before its first move
function value(p, code, low) { // one control of a raw controller, 0 to 1
  if (!code) return 0; const k = code[0], i = parseInt(code.slice(1), 10), v = p.axes[i] || 0; if (k === 'b') return p.buttons[i]?.value ?? 0; if (k === 't') { if (v < -0.5) low.add(i); return low.has(i) ? (v + 1) / 2 : 0; }
  if (k === 'h') { const w = way(v), d = +code.split('.')[1]; return w >= 0 && (w === d || w === (d + 1) % 8 || w === (d + 7) % 8) ? 1 : 0; } return k === 'a' ? Math.max(0, code.endsWith('-') ? -v : v) : 0;
}
const SAVED = 'video-part-pads', readSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED)) || {}; } catch { return {}; } };
const dead = (v, d = 0.14) => (Math.abs(v) < d ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - d) / (1 - d), 1.35));
export function makeInput(target, onPress, onPad = () => {}, { touch = null, hand = false, riding = () => false } = {}) { // riding: a ride is going on this moment, so the browser keeps its hands off the game's keys
  let own = {}; try { own = JSON.parse(localStorage.getItem('video-part-keys')) || {}; } catch { /* storage may be blocked */ } let map = keyMap(own), letters = null, words = null, catching = null; const HELD = {}, tells = {};
  const wire = () => { words = null; for (const o of [HELD, tells]) for (const k in o) delete o[k]; const put = (code, id) => { if (id in DOES) HELD[code] = DOES[id]; else tells[code] = TELLS[id]; }; for (const id in map) put(map[id], id); for (const code in ALSO) if (HELD[code] === undefined && !tells[code]) put(code, ALSO[code]); }; wire();
  const spell = () => { if (words) return words; const w = (id) => keyWord(map[id], letters); return (words = { ...NAMES.keys, pop: w('pop'), spinR: w('spinR'), spinL: w('spinL'), grab: w('grab'), indy: w('indy'), tail: w('tail'), nose: w('nose'), mute: w('mute'), stale: w('stale'), tweak: w('tweak'), pump: map.tweak === 'ShiftLeft' && HELD.KeyV === 'tweak' ? 'Shift or V' : w('tweak'), butter: `${w('spinL')} or ${w('spinR')}`, japan: w('japan'), melon: w('melon'), rocket: w('rocket'), crail: w('crail'), special: w('special'), turn: `${w('left')} and ${w('right')}`, slash: `${w('brake')} and a turn`, flip: w('brake'), tuck: w('tuck'), brake: w('brake'), left: w('left'), right: w('right'), rewind: w('rewind'), pause: w('pause'), retry: w('retry'), look: w('look') }); };
  try { navigator.keyboard?.getLayoutMap?.().then((m) => { letters = m; words = null; }, () => {}); } catch { /* not told here: the letters of an English board */ }
  if (globalThis.window?.addEventListener && !globalThis.navigator?.keyboard?.getLayoutMap) window.addEventListener('keydown', (e) => { if (!e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey && /^Key[A-Z]$/.test(e.code) && /^\p{L}$/u.test(e.key) && letters?.get(e.code) !== e.key.toLowerCase()) { letters = (letters || new Map()).set(e.code, e.key.toLowerCase()); words = null; } }, true); // Safari and Firefox do not tell: learned from the keys as they are pressed
  const keep = () => { try { localStorage.setItem('video-part-keys', JSON.stringify(own)); } catch { /* storage may be blocked */ } };
  const saved = readSaved(), lows = new Map(), views = new Map(), busy = new Map(); let viewAt = 0, viewUsed = true, raw = null, only = true, ask = null, freshA = false, freshL = false;
  const down = new Set(), inp = { steer: 0, tuck: 0, brake: 0, crouch: 0, grab: 0, tweak: 0, spin: 0, flip: 0, special: 0, back: 0, pump: 0 }; let flying = false, rightAt = -1e9; let grab = 0, pad = null, was = [], dev = hand ? 'touch' : 'keys', blocked = false, stick = 0, stickAt = 0;
  const typing = (e) => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !(e.target.type === 'range' && !e.code.startsWith('Arrow'));
  target.addEventListener('keydown', (e) => {
    if (catching) { e.preventDefault(); e.stopPropagation(); if (e.repeat) return; const go = catching; catching = null; go(e.code === 'Escape' ? null : e.code); return; }
    if (/^(Meta|OS)/.test(e.code)) { down.clear(); grab = 0; } // a Mac never says a key came up while Command is down
    if (typing(e)) return; const extra = e.metaKey || e.ctrlKey || e.altKey;
    if (extra && (!riding() || HELD[e.code] === undefined && !tells[e.code] && !/^Arrow/.test(e.code))) return; if (extra) { e.preventDefault(); if (e.metaKey || HELD[e.code] === undefined) return; } /* Ctrl lies under Shift, and Alt beside the jump: hit in its place, the board did not turn and the browser came up to save the page or load it again. Command only keeps the browser out: a Mac never says that such a key came up */ only = false; use('keys');
    const k = HELD[e.code]; if (k !== undefined) { down.add(e.code); if (typeof k === 'number') grab = k; if (typeof k === 'number' || k === 'crouch') rightAt = performance.now(); if (e.target === document.body || !/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) e.preventDefault(); }
    const slip = /^Key[MN]$/.test(e.code) && k === undefined && (performance.now() - rightAt < 500 || [...down].some((c) => typeof HELD[c] === 'number' || HELD[c] === 'crouch')); /* M and N lie between the jump and the grabs: hit along with one of them, nobody meant the music */ if (!e.repeat && !slip) onPress(tells[e.code] || (k !== undefined && /^Key[BCFGHMNPRU]$/.test(e.code) ? 'Held' : /^Key[BPR]$/.test(e.code) ? 'None' : e.code), e);
  });
  target.addEventListener('keyup', (e) => {
    down.delete(e.code); const k = HELD[e.code]; if (k === grab) { grab = 0; for (const c of down) if (typeof HELD[c] === 'number') grab = HELD[c]; }
  });
  for (const e of ['pointerdown', 'pointermove']) target.addEventListener(e, (q) => { if (q.pointerType === 'touch') { only = false; if (touch) use('touch'); } else if (q.pointerType === 'mouse' && (e === 'pointerdown' || Math.abs(q.movementX) + Math.abs(q.movementY) > 6)) only = false; }, { passive: true });
  target.addEventListener('blur', () => { down.clear(); grab = 0; }); globalThis.document?.addEventListener?.('visibilitychange', () => { down.clear(); grab = 0; });
  function use(d) { if (d !== dev) { dev = d; onPad('device', d); } }
  const on = (n) => { for (const c of down) if (HELD[c] === n) return 1; return 0; }, held = (i) => pad?.buttons[i]?.value ?? 0;
  const list = () => { if (blocked) return []; try { return [...navigator.getGamepads()]; } catch { blocked = true; return []; } }; // a page that may not read controllers throws
  // every controller is turned into the standard layout first: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 View, 9 Menu, 10 L3, 11 R3, 12-15 pad up, down, left, right
  function view(p) {
    const key = `${p.index ?? 0} ${p.id}`, map = saved[p.id] || layoutOf(p); if (!map) return p; let q = views.get(key); if (!q) { views.set(key, q = { id: p.id, connected: true, buttons: Array.from({ length: 17 }, () => ({ value: 0 })), axes: [0, 0, 0, 0] }); lows.set(key, new Set()); }
    const low = lows.get(key); map.buttons.forEach((c, i) => { q.buttons[i].value = value(p, c, low); }); map.axes.forEach((c, i) => { q.axes[i] = c ? (p.axes[parseInt(c.slice(1), 10)] || 0) * (c.endsWith('-') ? -1 : 1) : 0; }); return q;
  }
  // A worn stick rests off centre. Whatever it says while nobody could be holding it that still becomes its middle.
  const rests = new Map(); function settle(p, now) {
    const key = `${p.index ?? 0} ${p.id}`; let q = rests.get(key); if (!q) rests.set(key, q = { first: [0, 1, 2, 3].map((i) => (Math.abs(p.axes[i]) > 0.5 ? p.axes[i] : 0)), mid: [0, 0, 0, 0], at: [0, 0, 0, 0], was: [0, 0, 0, 0], out: { id: p.id, connected: true, buttons: p.buttons, axes: [0, 0, 0, 0] } }); q.out.buttons = p.buttons;
    for (let i = 0; i < 4; i++) { const v = Number.isFinite(p.axes[i]) ? p.axes[i] : 0; if (Math.abs(v - q.was[i]) > 0.012 || Math.abs(v) > 0.3) { q.was[i] = v; q.at[i] = now; } else if (now - q.at[i] > 2500) q.mid[i] = v; if (q.first[i]) { if (Math.abs(v - q.first[i]) > 0.05) q.first[i] = 0; else { q.out.axes[i] = 0; continue; } } /* a pedal or a throttle rests at one end: until it moves, nobody is holding it */ const m = q.mid[i], d = v - m; q.out.axes[i] = Math.max(-1, Math.min(1, d / (1 - Math.abs(m) * Math.sign(d) * Math.sign(m || 1)))); } return q.out;
  }
  const active = (q) => q.buttons.some((e) => e.value > 0.5) || q.axes.slice(0, 4).some((v) => Math.abs(v) > 0.4), motor = (k, f) => { try { f()?.catch?.(() => {}); return true; } catch { return false; } };
  function poll(now) {
    const all = list().filter((q) => q?.connected && q.buttons.length >= 4); if (!all.length) { if (raw) { raw = pad = null; if (dev !== 'keys' && dev !== 'touch') use(hand ? 'touch' : 'keys'); onPad('gone'); } return; }
    if (ask) { ask(all, now); return; }
    let cur = raw && all.find((q) => q.id === raw.id && q.index === raw.index), lost = !!raw && !cur; const seen = all.map((q) => [q, settle(view(q), now)]); for (const [q, v] of seen) if (active(v)) { if (q === cur || !cur) busy.set('at', now); }
    if (cur && now - (busy.get('at') || 0) > 1500) { const other = seen.find(([q, v]) => q !== cur && active(v)); if (other) { cur = other[0]; busy.set('at', now); } } // the one in use keeps the ride until it is put down
    if (!cur) cur = (seen.find(([, v]) => active(v)) || seen[0])[0]; if (lost) onPad('gone'); if (!raw || lost) onPad('found', cur.id); if (raw?.id !== cur.id || raw?.index !== cur.index) was = seen.find(([q]) => q === cur)[1].buttons.map((e) => e.value > 0.5 && !!raw); raw = cur;
    const p = pad = seen.find(([q]) => q === cur)[1], press = p.buttons.map((e) => e.value > 0.5), high = flying; flying = false; /* the D-pad is four grabs while he is in the air, and what it always was on the snow */ if (active(p)) use(family(p.id));
    press.forEach((v, i) => { if (i === 8) return; if (v && !was[i] && !(high && i > 11 && i < 16)) onPad('press', i); });
    if (press[8] && !was[8]) { viewAt = now; viewUsed = false; } else if (press[8] && !viewUsed && now - viewAt > 450) { viewUsed = true; onPad('hold', 8); } else if (!press[8] && was[8] && !viewUsed) onPad('press', 8); was = press; // View: a tap rewinds, holding it starts over
    const x = p.axes[0] || 0, y = p.axes[1] || 0, dir = Math.max(Math.abs(x), Math.abs(y)) < 0.55 ? 0 : Math.abs(x) > Math.abs(y) ? (x > 0 ? 15 : 14) : (y > 0 ? 13 : 12); if (dir !== stick || (dir && now - stickAt > 260)) { if (dir) onPad('stick', dir); stickAt = now + (dir === stick ? 0 : 160); stick = dir; }
  }
  // Asks for one control and waits: resolves with its code once something moves away from rest. kind is 'button' or 'stick'.
  function listen(kind) {
    return new Promise((ok) => { let base = null, hold = null; ask = (all) => {
      if (hold) { const p = all.find((q) => q.id === hold.id && q.index === hold.index); if (p) for (const e of p.buttons) if (e.value > 0.4) return; if (p && p.axes.some((v, i) => Math.abs(v - (hold.axes[i] || 0)) > 0.35)) return; ask = null; ok({ code: hold.code, id: hold.id }); return; } // waits for it to be let go
      if (!base) { base = new Map(all.map((p) => [p, { axes: [...p.axes], index: p.index, id: p.id }])); base = [...base.values()]; return; }
      for (const p of all) { const r = base.find((q) => q.index === p.index && q.id === p.id); if (!r) continue; let code = ''; if (kind === 'button') p.buttons.forEach((e, i) => { if (!code && e.value > 0.6) code = `b${i}`; });
        if (!code) p.axes.forEach((v, i) => { const d = v - (r.axes[i] || 0); if (code || Math.abs(d) < 0.6) return; if (kind === 'stick') code = `x${i}${d < 0 ? '-' : ''}`; else if (i === 9 || Math.abs(r.axes[i]) > 1.02) { const w = way(v); if (w >= 0) code = `h${i}.${w}`; } else code = r.axes[i] < -0.8 ? `t${i}` : `a${i}${d < 0 ? '-' : '+'}`; });
        if (code) { hold = { code, id: p.id, index: p.index, axes: r.axes }; return; } }
    }; ask.stop = () => { ask = null; ok(null); }; });
  }
  return {
    poll, get device() { return dev; }, get names() { return dev === 'keys' ? spell() : NAMES[dev]; }, get words() { return spell(); }, get only() { return only && !!raw; }, get id() { return raw?.id || ''; }, listen, stopListening() { ask?.stop(); }, get listening() { return !!ask; },
    saveLayout(id, map) { if (map) saved[id] = map; else delete saved[id]; views.clear(); lows.clear(); try { localStorage.setItem(SAVED, JSON.stringify(saved)); } catch { /* storage may be blocked */ } }, hasLayout: (id) => !!saved[id],
    // moving a key: waits for the next one pressed. Two jobs never share a key, they swap
    catchKey() { catching?.(null); return new Promise((ok) => { catching = ok; }); }, stopCatching() { const go = catching; catching = null; go?.(null); }, get catching() { return !!catching; },
    keyOf: (id) => keyWord(map[id], letters), moveKey(id, code) { if (!code || NOKEY.test(code)) return false; const had = map[id], other = Object.keys(map).find((k) => k !== id && map[k] === code); own = { ...map, [id]: code }; if (other) own[other] = had; map = keyMap(own); wire(); keep(); return true; }, resetKeys() { own = {}; map = keyMap(); wire(); keep(); }, get moved() { return ACTIONS.some((a) => map[a[0]] !== a[2]); },
    get pad() { return !!pad; }, get blocked() { return blocked; }, axis: (i) => dead(pad?.axes[i] || 0), held: (n) => on(n),
    shake: true, rumble(strong, weak, ms) {
      if (!this.shake || dev === 'keys') return; if (dev === 'touch') { touch?.buzz(strong, weak, ms); return; } const a = raw?.vibrationActuator, k = Math.min(1, Math.max(strong, weak * 0.7));
      if (a?.playEffect) motor(0, () => a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })); else if (a?.pulse) motor(0, () => a.pulse(k, ms)); else for (const h of raw?.hapticActuators || []) motor(0, () => h?.pulse?.(k, ms));
    },
    read(air = false) {
      inp.steer = on('r') - on('l'); inp.tuck = on('tuck'); inp.brake = on('brake'); inp.crouch = on('crouch'); inp.tweak = on('tweak'); inp.grab = grab; inp.spin = on('left') - on('right'); inp.flip = on('tuck') - on('brake'); inp.special = on('special'); inp.back = on('back'); inp.pump = 0; flying = air;
      if (touch?.on) touch.read(inp, air);
      if (pad && dev !== 'keys' && dev !== 'touch') {
        const rx = pad.axes[2] || 0, ry = pad.axes[3] || 0, lt = held(6), rt = held(7), both = lt > 0.5 && rt > 0.5; inp.steer = Math.max(-1, Math.min(1, inp.steer + dead(pad.axes[0] || 0))); if (rt > 0.4 && !both) inp.tuck = 1; if (lt > 0.4 && !both) inp.brake = 1; const A = held(0) > 0.5, L3 = held(10) > 0.5; if (!air) freshA = freshL = false; else { if (!A) freshA = true; if (!L3) freshL = true; } if (A && !(air && freshA)) inp.crouch = 1; if (held(4) > 0.5) inp.tweak = 1; if (both) inp.special = 1; if (held(11) > 0.5) inp.back = 1;
        if (!inp.grab) inp.grab = held(2) > 0.5 ? 1 : held(1) > 0.5 ? 2 : held(5) > 0.5 ? 3 : held(3) > 0.5 ? 4 : L3 && freshL ? 5 : A && freshA ? 6 : air ? (held(12) > 0.5 ? 9 : held(13) > 0.5 ? 8 : held(14) > 0.5 ? 7 : held(15) > 0.5 ? 10 : 0) : 0; if (Math.abs(rx) > 0.45) inp.spin = rx > 0 ? -1 : 1; if (Math.abs(ry) > 0.55) { inp.flip = ry > 0 ? -1 : 1; if (ry < 0) inp.tuck = 1; } // in a spin, up tips it off its axis
      }
      if (inp.tweak) inp.pump = 1; return inp; // one button: legs on the snow, style in the air
    },
    clear() { down.clear(); grab = 0; touch?.clear(); },
  };
}
