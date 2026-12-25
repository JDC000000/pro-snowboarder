// Menus, pickers and the readouts over the picture. Knows the page, not the ride.
import { starsOf, starMarks } from './goals.js';
import { RATE, mark, threat, placeOf, MUG, JOINT } from './signs.js';
const $ = (id) => document.getElementById(id);
export const show = (id, on) => { const e = $(id); if (e.hidden === on) e.hidden = !on; };
// what, keyboard, Xbox, PlayStation, Nintendo, two thumbs
const TABLE = [['Turn', (k) => `${k.left} ${k.right} or ← →`, 'Left stick', 0, 0, 'Left thumb, anywhere on the left'], ['Pop', (k) => `Hold ${k.pop}, let go at the lip`, 'Hold A, let go at the lip', 'Hold ✕, let go at the lip', 'Hold B, let go at the lip', 'Hold the right side, let go at the lip'], ['Spin', (k) => `Hold ${k.spinL} or ${k.spinR} in the air`, 'Right stick left or right', 0, 0, 'Swipe sideways and hold'], ['Backflip, front flip', (k) => `${k.brake} or ${k.tuck} in the air`, 'Right stick down or up', 0, 0, 'Swipe down or up and hold'],
  ['Grabs: method, indy, tail, nose', (k) => `${k.grab} ${k.indy} ${k.tail} ${k.nose}`, 'X B RB Y', '□ ○ R1 △', 'Y A R X', 'Hold a grab spot in the air'], ['Grabs: mute, stalefish', (k) => `${k.mute}, ${k.stale}`, 'Press left stick, A', 'Press left stick, ✕', 'Press left stick, B', 'Same. Slide off it to spin'], ['Tweak the grab', (k) => k.tweak, 'LB', 'L1', 'L', 'Left thumb down'], ['Signature trick, when the meter is full', (k) => `${k.special} in the air`, 'Both triggers in the air', 0, 0, 'The big pink button'],
  ['Tuck for speed', (k) => k.tuck, 'RT', 'R2', 'ZR', 'Left thumb up'], ['Speed check, slash with a turn', (k) => k.brake, 'LT', 'L2', 'ZL', 'Left thumb down'], ['Rewind, three a run', (k) => k.rewind, 'View', 'Create or Share', 'Minus', '◂◂'], ['Look back', (k) => k.look, 'Press right stick', 0, 0, 'The eye'], ['Pause, photo mode', (k) => `${k.pause}, Esc or Enter`, 'Menu', 'Options', 'Plus', 'II'], ['Next song', 'N', 'D-pad right', 0, 0, 'In the pause menu'], ['Arrows, slow motion, camera', 'H U C', 'D-pad down, left, up', 0, 0, 'In settings'], ['End the ride here', 'In the pause menu', 'In the pause menu', 0, 0, 'In the pause menu'], ['Retry, any time', (k) => k.retry, 'Hold View', 'Hold Create or Share', 'Hold Minus', 'From the pause menu']];
TABLE.splice(1, 0, ['Pump for speed, best in a dip or on landing', (k) => k.pump, 'LB', 'L1', 'L', 'The Pump button']); { const i = TABLE.findIndex((r) => /mute, stale/.test(r[0])); TABLE.splice(i + 1, 0, ['Grabs: japan, melon, crail, rocket', (k) => `${k.japan}, ${k.melon} ${k.crail} ${k.rocket}`, 'D-pad left, down, right, up', 0, 0, 'Same, phone on its side'], ['Harder grabs: chicken salad, roast beef, seatbelt', (k) => `Tap ${k.grab}, ${k.indy} or ${k.tail} twice, hold the second`, 'Tap X, B or RB twice, hold', 'Tap □, ○ or R1 twice, hold', 'Tap Y, A or R twice, hold', 'Tap a grab spot twice, hold'], ['Harder grabs: truck driver, bloody dracula, nuclear', (k) => `Tap ${k.melon} ${k.rocket} or ${k.crail} twice, hold the second`, 'Tap D-pad down, up or right twice, hold', 0, 0, 'Same, phone on its side'], ['Shifty', (k) => `${k.tweak} in the air, no grab`, 'LB, no grab', 'L1, no grab', 'L, no grab', 'Left thumb down, no grab'], ['Butter. Let go to come round', (k) => `Hold ${k.butter} on snow, ${k.brake} for the tail`, 'Right stick sideways on snow', 0, 0, 'Slide Pump sideways'], ['Revert', (k) => `${k.butter} right after landing`, 'Right stick, right after landing', 0, 0, 'Slide Pump, right after landing']); } // RIDING
export const TICK = (n) => n.toLocaleString('en-CA');

// A row that steps through choices: click or right for the next, a click on its left part or the left key for the one before. shut(i) says if a choice is still locked.
export function picker(ids, names, get, set, shut = () => false) {
  const els = ids.map($), draw = () => { for (const e of els) { e.querySelector('b span').textContent = names()[get()] ?? names()[0]; e.classList.toggle('shut', !!shut(get())); } }, go = (d) => { const n = names().length; set(((get() + d) % n + n) % n); draw(); };
  for (const e of els) { const b = e.querySelector('b'); e.addEventListener('click', (ev) => { const r = b.getBoundingClientRect(); go(ev.detail && ev.clientX > r.left && ev.clientX < r.left + r.width * 0.4 ? -1 : 1); }); e.addEventListener('keydown', (k) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[k.code]; if (d) { k.preventDefault(); k.stopPropagation(); go(d); } }); e.step = go; }
  draw(); return { draw, go };
}
export function goalList(id, goals) { $(id).replaceChildren(...goals.map((g, i) => { const li = document.createElement('li'); li.textContent = g.text; li.className = `${g.done ? 'done' : ''} ${g.fresh ? 'fresh' : ''}`; li.style.setProperty('--i', i); if (g.done) { const s = document.createElement('span'); s.textContent = g.fresh ? 'New' : 'Done'; li.append(s); } return li; })); }
export function controls(note, fam = 'pad', touch = false, words = {}) {
  const col = { pad: 2, sony: 3, nintendo: 4 }[fam] || 2, cols = touch ? [5, col] : [1, col], cell = (tag, t) => { const e = document.createElement(tag); e.textContent = t; return e; }, heads = { 1: 'Keyboard', 2: 'Controller', 3: 'PlayStation', 4: 'Switch', 5: 'Two thumbs' };
  $('pads').querySelector('thead tr').replaceChildren(cell('th', ''), ...cols.map((c) => cell('th', heads[c]))); $('pads').querySelector('tbody').replaceChildren(...TABLE.filter((r) => !touch || !/menu$|settings$/.test(r[5])).map((r) => { const tr = document.createElement('tr'); tr.append(cell('td', r[0]), ...cols.map((c) => { const v = r[c] || r[2]; return cell('td', typeof v === 'function' ? v(words) : v); })); return tr; })); $('padnote').textContent = note;
}
export function levelBar(L, el) { el.querySelector('.bar u').style.transform = `scaleX(${L.part.toFixed(3)})`; }
// The level bar fills with what the ride earned, through as many levels as it takes. tick(level) is called at each new one.
export function fillBar(from, to, levelOf, tick) {
  const u = $('lvbar').firstChild, b = $('lv').firstChild, name = $('lv').lastChild; let t0 = 0, at = from.level, seq = fillBar.seq = (fillBar.seq || 0) + 1; const put = (xp) => { const L = levelOf(xp); u.style.transform = `scaleX(${L.part.toFixed(4)})`; b.textContent = `Level ${L.level}`; name.textContent = L.name; $('lv').classList.toggle('up', L.level > from.level); if (L.level > at) { at = L.level; tick(L); } };
  put(from.xp); const run = (now) => { if (seq !== fillBar.seq || $('card').hidden) return; t0 ||= now + 500; const k = Math.max(0, Math.min(1, (now - t0) / 1500)), e = 1 - (1 - k) ** 3; put(from.xp + (to.xp - from.xp) * e); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); if (matchMedia('(prefers-reduced-motion:reduce)').matches) put(to.xp);
}

// Moving through a menu with a controller or the arrow keys.
export function step(root, dir) {
  const all = [...(typeof root === 'string' ? $(root) : root).querySelectorAll('button,input')].filter((e) => !e.disabled && e.offsetParent && e.dataset.skip === undefined && e.tabIndex > -2 && !e.readOnly && !(e.getAttribute('role') === 'tab' && e.getAttribute('aria-selected') !== 'true' && !((dir === 14 || dir === 15) && document.activeElement.getAttribute('role') === 'tab'))), at = all.indexOf(document.activeElement); if (!all.length) return; if (at < 0) { all[0].focus(); return 'move'; }
  const cur = all[at]; if ((dir === 14 || dir === 15) && cur.step) { cur.step(dir === 15 ? 1 : -1); return 'ok'; }
  if (dir < 14 && cur.closest('.hills')) { // the first screen: up and down go through the zones and pick them, down from the last is Ride
    const l = [...cur.parentNode.children], to = l[l.indexOf(cur) + (dir === 13 ? 1 : -1)]; if (to) { to.focus(); to.pick(); } else if (dir === 13) $('drop').focus(); return 'move';
  }
  if (dir > 13 && cur.closest('.hills')) { (dir === 14 ? $('goMountains') : cur).focus(); return 'move'; }
  if (cur.id === 'drop' && dir === 12) { $('hills').querySelector('[aria-selected=true]').focus(); return 'move'; }
  if (dir < 14 && cur.closest('.list')) { all[(at + (dir === 13 ? 1 : -1) + all.length) % all.length].focus(); return 'move'; } // rows may stand in two columns: take them in reading order
  if ((dir === 14 || dir === 15) && cur.getAttribute('role') === 'tab') { const tabs = all.filter((e) => e.getAttribute('role') === 'tab'); const to = tabs[Math.max(0, Math.min(tabs.length - 1, tabs.indexOf(cur) + (dir === 15 ? 1 : -1)))]; if (to === cur) return 'move'; to.focus(); to.click(); return 'move'; } // along the strip and no further; up and down leave it alone
  const r = cur.getBoundingClientRect(), way = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] }[dir]; let best = null, near = 1e9;
  for (const e of all) { if (e === cur) continue; const q = e.getBoundingClientRect(), dx = q.left + Math.min(q.width, 60) / 2 - r.left - Math.min(r.width, 60) / 2, dy = q.top + q.height / 2 - r.top - r.height / 2, along = dx * way[0] + dy * way[1], off = Math.abs(dx * way[1]) + Math.abs(dy * way[0]); if (along < 8) continue; const d = along + off * 1.5; if (d < near) { near = d; best = e; } }
  if (!best && dir < 14) best = dir === 13 ? all[0] : all[all.length - 1]; best?.focus(); return 'move';
}

// The numbers over the ride. Touches the page only when something changed.
const behind = (e, who) => { e.hidden = !who; e.className = 'threat'; if (who) e.innerHTML = `${threat(who)}<div class="words"></div>`; }, near = (e, who, gap) => { const x = placeOf(who, gap); e.querySelector('.far').textContent = `${gap} m`; e.querySelector('.gone').setAttribute('d', `M8 50H${x.toFixed(0)}`); e.querySelector('.them').setAttribute('transform', `translate(${x.toFixed(0)} 40)`); };
export function makeHud(names) {
  let gloryOff = 0, rooty = false;
  const was = {}, set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } }, chain = $('chain'), [cs, ce, cu] = chain.children, pts = $('points').firstChild, bar = $('hype').firstChild; let shown = 0, songOff = 0, stars = 0, rival = null, noteOff = 0, hush = 0, wonOff = 0, wonLow = false, here; let marks = starMarks(null), slide = 0; const line = [], tags = [];
  const STALE = 3000, MET = { bronze: 1, silver: 2, gold: 3, platinum: 4 }, put = ({ big, small, metal, low }) => { hush = performance.now() + 2200; const e = $('shout'); e.textContent = ''; e.classList.toggle('foot', !!low); if (metal) e.append(MET[metal] > 3 ? star('fourth') : starRow(MET[metal])); e.append(big); if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); } e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
  // the goal: up for five seconds when it is new, then it folds away. A name on the left side is shown whole or not at all
  let low = 99, phew = 0;
  let aimed = '', aimLeft = 0, sigLeft = 0; const FIVE = 5, tag = ({ t, word, low }) => { const e = $('won1'), b = document.createElement('b'); b.textContent = word; e.hidden = true; void e.offsetWidth; e.replaceChildren(b, t); e.hidden = false; wonOff = performance.now() + (low ? 3200 : 4000); wonLow = low; if (low && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth * 0.42)) { e.hidden = true; wonOff = 0; } };
  // A long trick name gets smaller rather than run into the rider; past that it takes two lines.
  let pen = null, size0 = 0, sizeAt = 0; function fit() {
    const e = $('trick'), t = e.textContent; if (!t) return; if (sizeAt !== innerWidth + innerHeight * 1e-5) { sizeAt = innerWidth + innerHeight * 1e-5; e.style.fontSize = ''; size0 = parseFloat(getComputedStyle(e).fontSize) || 40; } pen ||= document.createElement('canvas').getContext('2d'); pen.font = `italic 900 ${size0}px "Washed Heavy",sans-serif`;
    const wide = pen.measureText(t).width + t.length * size0 * 0.03, tall = innerWidth < innerHeight; const room = innerWidth * (tall ? 0.92 : document.body.classList.contains('touch') ? 0.5 : 0.36), k = Math.min(1, room / wide), two = k < 0.62; e.style.fontSize = k < 1 ? `${(size0 * (two ? Math.min(0.8, Math.max(0.5, k * 1.8)) : k)).toFixed(1)}px` : ''; e.style.maxWidth = two ? `${room}px` : ''; e.classList.toggle('two', two);
  }
  return {
    draw(run, dt) {
      const h = run.hype, c = h.chain, all = h.points + (h.risk ?? c.pot * c.mult), now = performance.now(); shown += (all - shown) * Math.min(1, dt * 7); if (Math.abs(all - shown) < 6) shown = all;
      set('p', Math.round(shown / 10) * 10, (v) => { pts.textContent = TICK(v); }); set('h', Math.round(h.hype * 100), (v) => { bar.style.transform = `scaleX(${v / 100})`; });
      if (sigLeft > 0 && h.ready) sigLeft -= dt; set('r', h.ready && sigLeft <= 0 ? '' : h.ready ? `${names().special[0].toUpperCase() + names().special.slice(1)} in the air: signature` : '', (v) => { $('ready').textContent = v; }); set('rr', h.ready, (v) => { $('hype').classList.toggle('ready', v); });
      const M = marks; for (let i = 0; i < 3; i++) set(`s${i}`, Math.round(20 * Math.max(0, Math.min(1, (all - (i ? M[i - 1] : 0)) / (M[i] - (i ? M[i - 1] : 0))))), (v) => { const e = $('marks').children[i]; e.style.setProperty('--k', v / 20); e.classList.toggle('got', v >= 20); });
      set('be', run.beers || 0, (v) => { $('beers').children[1].textContent = v; $('beers').lastChild.textContent = `${rooty ? 'root ' : ''}beer${v === 1 ? '' : 's'}`; }); set('jo', run.joints || 0, (v) => { $('joints').children[1].textContent = v; $('joints').lastChild.textContent = `joint${v === 1 ? '' : 's'}`; }); if (rival) { set('rv', Math.round(Math.min(1, all / rival.points) * 60), (v) => { $('target').querySelector('u').style.transform = `scaleX(${v / 60})`; }); set('rw', all > rival.points, (v) => { $('target').classList.toggle('won', v); $('target').firstChild.textContent = `${v ? 'Past' : 'Beat'} ${rival.name ? `${rival.name}, ` : ''}${TICK(rival.points)}`; }); }
      set('hs', now < hush, (v) => { $('top').style.opacity = $('left').style.opacity = v ? 0 : 1; $('hud').classList.toggle('loud', v); }); if (aimLeft > 0 && now > hush) { aimLeft -= dt; } set('gg', aimLeft > 0 && !!aimed, (v) => { $('goal').hidden = !v; if (v) $('goal').lastChild.textContent = aimed; }); if (noteOff && now > noteOff) { noteOff = 0; delete was.cp; delete was.cm; } set('c', (c.n > 0 && c.pot > 0) || !!noteOff, (v) => { chain.hidden = !v; }); if (c.n) noteOff = 0; if (c.n) { set('cp', c.pot, (v) => { cs.textContent = TICK(v); }); set('cm', c.mult, (v) => { ce.textContent = v > 1 ? `× ${v}` : ''; }); set('cl', Math.round(c.left * 20), (v) => { cu.style.transform = `scaleX(${Math.max(0, v / 180)})`; }); }
      set('d', Math.round(Math.max(0, Math.max(run.danger || 0, slide) - 0.25) / 0.75 * 20), (v) => { $('danger').style.opacity = v / 20 * 0.85; }); if (songOff && performance.now() > songOff) { songOff = 0; $('song').style.opacity = 0; }
    },
    reset(place, beat = null, family = false) { $('beers').firstChild.innerHTML = MUG(family); rooty = family; $('joints').firstChild.innerHTML = JOINT; $('glory').hidden = $('hunter').hidden = true; marks = starMarks(place); rival = beat; slide = 0; aimed = ''; aimLeft = 0; sigLeft = 0; tags.length = 0; wonOff = 0; low = 99; phew = 0; $('chase').className = $('hunter').className = 'threat'; $('target').hidden = !beat; $('marks').replaceChildren(...[0, 1, 2].map(() => { const e = star('hole'); e.insertAdjacentHTML('beforeend', starSvg('full')); return e; })); $('chase').hidden = true; shown = 0; noteOff = 0; hush = 0; chain.hidden = true; for (const k in was) delete was[k]; line.length = 0; $('shout').classList.remove('on'); $('shout').textContent = ''; $('trick').className = ''; $('won1').hidden = true; $('goal').hidden = true; },
    // the slide behind: metres to its front, how near that is, and what to say about it. c: { gap, near, left } or null. Calls out (returns metres) when it was right there and you got away from it
    chase(c, words = '', { fell = false } = {}) {
      const on = !!c && Number.isFinite(c.gap); set('ch', on, (v) => { behind($('chase'), v ? 'avalanche' : ''); }); if (!on) { slide = 0; low = 99; return 0; } const e = $('chase'), gap = Math.max(0, c.gap), now = performance.now(); slide = Math.max(0, Math.min(1, 1.05 - gap / 45)); let shave = 0;
      if (fell) low = 99; else if (gap < 9) low = Math.min(low, gap); else if (low < 9 && gap > low + 5) { shave = Math.max(1, Math.round(low)); low = 99; phew = now + 1700; }
      set('cg', Math.round(gap), (v) => near(e, 'avalanche', v)); set('cn', gap < 8 && !fell, (v) => e.classList.toggle('now', v)); set('cp1', now < phew, (v) => e.classList.toggle('phew', v));
      set('ct', now < phew && !shave ? was.ct : shave ? `Close call. ${shave} m` : words, (v) => { e.lastElementChild.textContent = v; }); return shave;
    },
    // The yeti or the beach crew at your back. c: { kind, gap } or null. The avalanche goes before them.
    hunter(c) {
      const on = /^(yeti|crew)$/.test(c?.kind) && Number.isFinite(c.gap) && !was.ch; set('hu', on ? c.kind : '', (v) => { behind($('hunter'), v); }); if (!on) return; const e = $('hunter'), gap = Math.max(0, c.gap);
      set('hg', Math.round(gap), (v) => near(e, c.kind, v)); set('hj', c.leap ? 'Jump' : '', (v) => { e.lastElementChild.textContent = v; }); set('hn', !!c.leap || gap < 9, (v) => e.classList.toggle('now', v));
    },
    // The host at the lip with a drink held out. d: { at } points reached, or null when it is over
    glory(d) { const e = $('glory'); e.hidden = !d; if (!d) return; const fam = document.body.classList.contains('family'); e.firstChild.innerHTML = MUG(fam); e.querySelector('b').textContent = fam ? 'Glory root beer' : 'Glory beer'; e.querySelector('span').textContent = `${d.at ? `${TICK(d.at)} points. ` : ''}Jump past the host and grab it`; gloryOff = performance.now() + 9000; },
    // t: the one thing to go for, '' for nothing. The same one is not shown twice.
    target(t) { if (!t) { if (aimLeft > 0) aimLeft = 0; return; } if (t !== aimed) { aimed = t; aimLeft = FIVE; delete was.gg; } },
    // a small word on the left. low: a place name, dropped when anything else is being said
    goal(t, word = 'Goal', low = false) { const now = performance.now(), busy = wonOff > now; if (low && (busy || now < hush || $('trick').textContent)) return; if (busy && !wonLow) { if (tags.length < 3) tags.push({ t, word, low, at: now }); return; } tag({ t, word, low }); },
    fit, signature(secs) { sigLeft = secs; delete was.r; }, // how long the key for it is spelled out; after that only the mark
    // The avalanche goes before everything: whatever was waiting or up is dropped.
    clear() { line.length = 0; tags.length = 0; wonOff = 0; $('won1').hidden = $('glory').hidden = true; noteOff = 0; aimLeft = 0; hush = 0; $('shout').classList.remove('on'); $('shout').textContent = ''; },
    note(t) { noteOff = performance.now() + 1500; delete was.cp; delete was.cm; cs.textContent = t; ce.textContent = ''; cu.style.transform = 'scaleX(0)'; },
    get shouting() { return performance.now() < hush; },
    next(clear) { const now = performance.now(); if (gloryOff && now > gloryOff) { gloryOff = 0; $('glory').hidden = true; } if (wonOff && now > wonOff) { wonOff = 0; $('won1').hidden = true; } while (tags.length && now - tags[0].at > 5000) tags.shift(); if (!wonOff && tags.length && now > hush) tag(tags.shift()); while (line.length && now - line[0].at > STALE) line.shift(); if (line.length && clear && performance.now() > hush + 150) put(line.shift()); if (hush && performance.now() > hush) { hush = 0; $('shout').classList.remove('on'); $('shout').textContent = ''; } }, // big words wait for each other, and for a trick name to be read
    get waiting() { return line.length; },
    shout(big, small = '', { now = false, metal = '', low = false } = {}) { const q = { big, small, metal, low, at: performance.now() }; if (metal) for (let i = line.length; i--;) if (line[i].metal) line.splice(i, 1); if (now) { line.length = 0; put(q); } else line.push(q); },
    song(s) { const e = $('song'); e.hidden = !s; if (!s) return; e.children[1].textContent = s.title; e.children[2].textContent = s.by; e.style.opacity = 1; songOff = performance.now() + 5000; },
    pulse(sig, k = 0) { const e = $('trick'); e.style.setProperty('--slam', 1.3 + 0.9 * k); e.className = sig ? 'sig' : ''; void e.offsetWidth; e.classList.add('hit'); },
  };
}

// A star with five ridges, struck from metal. 'full' gold, 'fourth' black steel, 'dent' the place in the snow where one goes, 'hole' an outline over the ride.
const PTS = Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? 20.5 : 47; return [50 + q * Math.cos(a), 53 + q * Math.sin(a)].map((v) => v.toFixed(1)).join(' '); }), LINE = `M${PTS.join('L')}z`;
const METAL = { full: ['#fff3bd', '#ffd257', '#f0a723', '#b5690c', '#5c3403'], fourth: ['#8795a5', '#3b4652', '#222a33', '#0f141a', '#ffcf4a'] };
export function starSvg(kind = 'full') {
  if (kind === 'hole') return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${LINE}" fill="#12121422" stroke="#5b5e66" stroke-width="5" stroke-linejoin="round"/></svg>`;
  if (kind === 'dent') return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${LINE}" fill="#8ea6b8" stroke="#8ea6b8" stroke-width="7" stroke-linejoin="round"/><path d="${LINE}" transform="translate(2 4)" fill="#b4c7d5" stroke="#b4c7d5" stroke-width="3" stroke-linejoin="round"/></svg>`;
  const m = METAL[kind] || METAL.full, tone = [1, 3, 2, 3, 3, 1, 2, 0, 2, 0]; return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${LINE}" fill="${m[4]}" stroke="${m[4]}" stroke-width="8" stroke-linejoin="round"/>${PTS.map((q, i) => `<path d="M50 53L${q}L${PTS[(i + 1) % 10]}z" fill="${m[tone[i]]}" stroke="${m[tone[i]]}" stroke-width=".7"/>`).join('')}<path d="${LINE}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}
export function star(kind) { const e = document.createElement('i'); e.className = `st ${kind}`; e.innerHTML = starSvg(kind); return e; }
export function starRow(n, fourth = false, of = 3) { const e = document.createElement('span'); e.className = 'stars'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n} of ${of} stars`); for (let i = 0; i < of; i++) e.append(star(i < n ? 'full' : 'hole')); if (fourth) e.append(star('fourth')); return e; }
// Snow thrown up round something that has just been stamped down.
export function puffs(box, e, n = 18, turn = 0) {
  const q = e.getBoundingClientRect(), p = box.getBoundingClientRect(), cx = q.left - p.left + q.width / 2, cy = q.top - p.top + q.height / 2; for (let k = 0; k < n; k++) { const b = document.createElement('i'), a = k / n * Math.PI * 2 + turn, d = q.width * (0.8 + 0.5 * ((k * 7) % 5) / 4); b.className = 'puff'; b.style.left = `${cx}px`; b.style.top = `${cy}px`; box.append(b); const w = b.animate([{ transform: `translate(${Math.cos(a) * d * 0.45}px,${Math.sin(a) * d * 0.45}px) scale(${1 + (k % 3) * 0.5})`, opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 26}px) scale(.2)`, opacity: 0 }], { duration: 520 + (k % 4) * 90, easing: 'cubic-bezier(.1,.7,.4,1)' }); w.onfinish = () => b.remove(); }
}
// The end of a ride: the score climbs and each star lands in the snow as it is passed. Returns { skip() }, which puts everything where it belongs at once.
export function stampStars({ points, marks, fourth = false, still = false, onStar = () => {}, onNumber = () => {}, onDone = () => {} }) {
  const plate = $('disc'), box = $('wonbox'), n = marks.slice(0, 3).filter((m) => points >= m).length, seq = stampStars.seq = (stampStars.seq || 0) + 1; plate.replaceChildren(...[0, 1, 2].map(() => star('dent'))); plate.setAttribute('aria-label', `${n} of 3 stars`); let at = 0, over = false;
  const land = (i, quiet) => { const black = i === 3; if (black) plate.append(star('dent')); const e = plate.children[i]; e.insertAdjacentHTML('beforeend', starSvg(black ? 'fourth' : 'full')); if (quiet) return; const g = e.lastChild; g.animate([{ transform: `translateY(-46vh) scale(3.4) rotate(${i * 50 - 80}deg)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'scale(.93)', offset: 0.86 }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.5,0,.9,.6)' });
      setTimeout(() => { if (seq !== stampStars.seq) return; onStar(i + 1); box.animate([{ transform: 'none' }, { transform: `translate(${i % 2 ? 7 : -7}px,9px) rotate(${i % 2 ? 0.7 : -0.7}deg)` }, { transform: 'translate(3px,-4px)' }, { transform: 'none' }], { duration: 240 }); puffs(box, e, 18, i); }, 220); };
  const end = () => { if (over) return; over = true; while (at < n + (fourth ? 1 : 0)) land(at++, true); $('pts').textContent = TICK(points); onNumber(points); onDone(); };
  if (still || !points) { end(); return { skip() {}, get over() { return true; } }; }
  // one leg for each star it reaches, one more for what is left over
  const stops = [0, ...marks.slice(0, n), ...(points > (marks[n - 1] || 0) ? [points] : [])], legs = stops.length - 1, LEG = 620; let ms = -250, was = 0; const run = (now) => { if (over || seq !== stampStars.seq) return; ms += was ? Math.min(60, now - was) : 0; was = now; const u = Math.max(0, ms) / LEG, k = Math.min(legs - 1, Math.floor(u)), f = Math.min(1, u - k), e = k === legs - 1 ? 1 - (1 - f) ** 3 : f * (1.4 - 0.4 * f), v = stops[k] + (stops[k + 1] - stops[k]) * Math.min(1, e); $('pts').textContent = TICK(Math.round(v / 10) * 10); onNumber(v); while (at < n && u >= at + 0.72) land(at++, false); if (u >= legs) { over = true; $('pts').textContent = TICK(points); onNumber(points); if (fourth) { at++; setTimeout(() => { if (seq === stampStars.seq) land(3, false); }, 420); } onDone(); return; } requestAnimationFrame(run); }; $('pts').textContent = '0'; requestAnimationFrame(run); return { skip: end, get over() { return over; } };
}
export function reels(n, of = 5) { const e = document.createElement('div'); e.className = 'dots'; for (let i = 0; i < of; i++) { const d = document.createElement('i'); if (i < n) d.className = 'on'; e.append(d); } return e; }
// The signs beside every run in North America: how hard a zone is, in the shapes everybody knows.
export const HARDER = Object.keys(RATE), ratingOf = (m) => (m?.park ? 'park' : RATE[m?.rating] ? m.rating : 'blue');
export function rateTag(m, on = false) { const r = ratingOf(m), e = document.createElement('span'); e.className = 'rated'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${RATE[r][0]}. ${RATE[r][1]}`); e.innerHTML = mark(r, on); return e; }

// The leaderboard's rows. Names come from strangers: they are only ever set as text. mine(row) lights a row.
export function boardRows(el, scores, mine = () => false, only = () => true) {
  let place = 0; const rows = scores.map((q, i) => { if (!i || q.points < scores[i - 1].points) place = i + 1; return [place, q, i]; }).filter((o) => only(o[2])); // equal scores share a place
  el.replaceChildren(...rows.map(([n, q, i], k) => { const li = document.createElement('li'); if (k && rows[k - 1][2] < i - 1) li.className = 'gap'; if (mine(q)) { li.classList.add('mine'); li.setAttribute('aria-current', 'true'); } for (const [c, t] of [['at', n], ['who', q.name], ['how', q.trick || ''], ['pts', TICK(q.points)]]) { const e = document.createElement('span'); e.className = c; e.textContent = t; li.append(e); } return li; }));
}
export const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
// Letters to pick with a controller, for any box that wants a name. onDone gets nothing: the box already holds the word.
export function letterPad(root, box, max, onDone) {
  const say = root.querySelector('.typed'), grid = root.querySelector('.letters'), put = (v) => { box.value = [...v].slice(0, max).join(''); box.dispatchEvent(new Event('input', { bubbles: true })); say.textContent = box.value || ' '; }, back = () => put([...box.value].slice(0, -1).join(''));
  const key = (t, f, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = cls; b.addEventListener('click', f); return b; }; put(box.value); grid.replaceChildren(...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].map((c) => key(c, () => put(box.value + c))), key('Space', () => put(`${box.value} `), 'wide'), key('Delete', back, 'wide'), key('Done', onDone, 'wide done')); return { back };
}
