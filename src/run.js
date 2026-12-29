// One ride: rider + trick watch + recorder + running totals. Used the same way by the game, the bots and the tests.
import { EXACT as Math } from './exact.js';
import { CFG, STEP } from './config.js';
import { newRider, step, setBack, EV } from './physics.js';
import { makeTrickWatch } from './tricks.js';
import { snowTrick } from './tricks.js'; import { sizeOf } from './hype.js'; // RIDING
import { makeRecorder, MAXT } from './recorder.js';
import { scoreRun } from './score.js';
import { makeHype } from './hype.js';
import { slabReach, makeSlide, BURY, nearPay } from './slabpath.js';
import { chaserOf, planHunts, makeHunt, REACH } from './chase.js';
import { hash01 } from './rng.js';
import { placePicks, reach } from './picks.js';
import { drinksOf, takes, reachOf, NEAR, gloryBelongs, namedBy, capsAt, PAY } from './beers.js';
import { medalFor, starMarks } from './goals.js';

const blank = Object.freeze({ steer: 0, tuck: 0, brake: 0, crouch: 0, grab: 0, tweak: 0, spin: 0, flip: 0, special: 0 });
const WAIT = 75; // whoever is still above the slide after this long is met by it anyway
const SPILL = 2.5; // hopping about on flat snow more than this and half of what he picks up ends in the snow
const HOPS = 5; // most pops off flat snow that are held against the next trick; one is forgotten every six seconds
const HUNTED = 3.2; // with the crew or the yeti behind it goes back at least this far
const GAP = 1.4; // a rewind goes to the last calm moment at least this long before the trouble
// The last take-off before the line, as the banners count them.
export const lastJump = (terrain) => terrain.features?.filter((q) => !q.side && /lip|cliff|hip|table|kick|jump|step|gap|quarter|crevasse|creek/.test(q.type)).at(-1) || null;
const LAST = 250; // for setting the last one down clean
export function makeRun(terrain, { goofy = false, slab = false, snow, found = [], kind = 0, tryNo = 0, chaser = slab, family = false, ending = '' } = {}) { // ending: how the party at the finish goes, written on the tape with the line (finale-acts.js)
  // chaser: whether the crew and the yeti may come too. family: every joint is a root beer worth the same // kind 1: the first slide of a player's life. tryNo: how many times this mountain has been ridden, so the slide is not the same twice
  const s = newRider(terrain, snow), rec = makeRecorder(), watch = makeTrickWatch(), tricks = [];
  const stats = { ground: 0, fast: 0, slow: 0, stops: 0, slashes: 0, bails: 0, down: 0, turned: 0 };
  const quickEnough = terrain.mountain?.kind === 'park' ? 8 : 12; // a park is ridden slower
  let k = 0, top = 0, topAt = 0, stopped = false, doneAt = 0;
  rec.push(s); rec.event('dropin', 0); const hype = makeHype((type, t, info) => rec.event(type, t, info)), saves = []; let saveAt = 0, slide = null, slid = false, buriedAt = 0, trouble = 0, fell = false, near = null, nearAt = 0, gone = [], quick = 0, quickAt = 0, over = false, medal = '', work = 0, tapOn = false, tapAt = -9, tapGap = 9, still = null, wide = null, pit = 0, edgeT = 0, fellZ = null, fellAt = -99, idle = 0, hops = 0, hopAt = -9, climb = 0, atSlab = null, chased = 99, pack = null, plans = null, hunts = 0, atHunt = null; const tryOf = terrain.mountain?.daily || /^daily/.test(terrain.mountain?.id || '') ? 0 : tryNo | 0, dice = Math.round((terrain.mountain?.seed || 0) % 9973) * 31 + tryOf + 1; // near: a tree just missed, paid for once it is safely behind
  const run = {
    s, snow: s.snow, rec, tricks, stats, terrain, goofy, hype, family: !!family, beers: 0, joints: 0, bikinis: 0, mushrooms: 0, glories: 0, glory: null, taken: new Set(), over: false, end: '', lost: 0, kept: 0, tryNo, finished: false, escaped: false, chase: null, chaser: null, rewinds: 0, danger: 0, linger: 2, get sinceLine() { return run.finished ? s.t - doneAt : -1; }, picks: placePicks(terrain), found: [...found], get got() { return rec.events.filter((e) => e.type === 'pick').map((e) => e.data.id); }, get worked() { return work; }, last: null, // last: newest event name, for sound and spray
    step(inp) {
      if (run.over) return;
      const was = s.mode, fire = inp.special && hype.ready && s.mode === 'air' && !s.sig, asked = inp.special; if (!fire) inp.special = 0; // the signature needs a full meter
      { const on = !!(inp.pump || inp.tweak); if (on && !tapOn) { tapGap = s.t - tapAt; tapAt = s.t; } tapOn = on; } // how long since the button before this one, on the snow or in the air
      const keys = inp.brake || inp.crouch || inp.tuck || inp.grab || inp.spin || inp.flip; idle = inp.own ?? (keys || Math.abs(inp.steer) > 0.01) ? 0 : idle + STEP; if (s.mode !== 'bail' && (inp.own ?? (keys || Math.abs(inp.steer) > 0.41))) work += STEP; // the game's own nudge toward the line is not riding. own: the game may say so itself
      if (inp.pump && inp.own === undefined && s.mode !== 'bail') { idle = 0; work += STEP; } // RIDING: pumping is riding
      let ev = step(s, inp, terrain, STEP); inp.special = asked; if (fire && s.sig) { hype.spend(); rec.event('signature', s.t); }
      if (chaser && plans === null) plans = kind > 0.5 ? [] : planHunts(chaserOf(terrain.mountain), { slabZ: small || slabZ > 1e4 ? Infinity : slabLow, finishZ: terrain.finishZ, dice, yeti: !!terrain.mountain?.yeti });
      if (chaser && !hunting() && s.mode === 'ground' && s.speed > 2 && !(slide && slide.state === 'on')) wake();
      if (slab && !slid && !hunting() && slabZ < 1e4 && s.mode === 'ground' && (s.p[2] > slabZ && s.speed > 2 || s.t > WAIT && s.p[2] < terrain.finishZ - 200)) { slid = true; slide = makeSlide(terrain, s, CFG, { kind, small, seed: dice }); rec.event('slab', s.t, slide.data); }
      if (s.pumpDid || s.did) snowy(); // RIDING: pumps, butters, reverts, hand drags
      if (slide) hunt(inp, ev); else run.danger = 0;
      if (pack) chaseOn(inp);
      if (buriedAt) { if (++k % 2 === 0) rec.push(s); if (s.t - buriedAt >= BURY) { slide.data.end = slide.age; run.over = true; run.chase = run.chaser = null; if (topAt) rec.event('topspeed', topAt, { speed: top }); } return; }
      if (fell) { fell = false; ev = EV.BAIL; }
      if (s.mode === 'air' || s.mode === 'rail') { if (alive() && slide.age > 3) chased = Math.min(chased, Math.max(0, slide.gap)); } else if (ev === EV.NONE) chased = 99;
      if (was === 'air') watch.step(s, inp, STEP, terrain);
      if (was === 'air' && s.mode === 'air' && s.popped && s.airT < 0.7) { const e = rec.events.findLast((q) => q.type === 'takeoff'); if (e && !e.data.popped) { e.data.popped = true; e.data.late = true; } } // the pop came a moment after the lip
      if (was === 'rail' && s.mode !== 'bail') watch.slide(s, STEP);
      if (s.kink > 0.04 && s.mode === 'rail') rec.event('kink', s.t, { k: Math.min(1, s.kink * 3) });
      if (ev === EV.RAIL) {
        let t = null; if (was === 'air' && watch.railed) { const L = s.land; L.headErr = 0; L.impact = s.railHit; L.flips = 0; L.late = false; L.held = false; L.sig = false; t = watch.end(s, 'clean', goofy); if (t) { tricks.push(t); score(t); } } // one rail straight to the next: the first one counts
        if (was !== 'air' || t) watch.begin(s); watch.rail(s); rec.event('rail', s.t, { id: s.railId, type: s.railType, hit: s.railHit, trick: t });
      } else if (ev === EV.RAILOFF) { rec.event('railoff', s.t, { ...watch.off(s, goofy), trick: null }); const e = rec.events[rec.events.length - 1].data; e.trick = e.name; if (s.popped) rec.event('takeoff', s.t, { popped: true, rail: true }); }
      else if (ev === EV.RESET) back(s.resetWhy);
      else if (ev === EV.BRUSH) { rec.event('brush', s.t, { speed: s.speed }); if (was === 'air') watch.begin(s); near = null; }
      else if (ev === EV.TAKEOFF) { up = [s.p[0], s.p[2]]; watch.begin(s); rec.event('takeoff', s.t, { popped: s.popped }); }
      else if (ev === EV.LAND) { const t = watch.end(s, s.land.result, goofy); if (s.popped && (t ? sizeOf(t) < 0.3 && !t.rail : s.airT < 0.9)) { hops = Math.min(HOPS, hops + 1); hopAt = s.t; } if (t && up) t.cliff = terrain.features.some((f) => f.type === 'cliff' && up[1] > f.z - 16 && up[1] < f.z + 16); if (t) { tricks.push(t); score(t); praise(t); } lastCall(t); named(s.land.result); over = false; if (slide) { const clean = s.land.result === 'clean'; if (s.airT > 0.6 || !clean) slide.note(clean ? 'clean' : 'sketchy'); if (slide.landed(s.airT, clean)) out('jump'); } if (hunting()) tricked(t); rec.event('land', s.t, { impact: s.land.impact, result: s.land.result, trick: t }); }
      else if (ev === EV.BAIL) { if (was === 'rail' && watch.railed) watch.off(s, goofy); slide?.note('bail'); pack?.note('bail'); const t = was === 'air' || was === 'rail' ? watch.end(s, 'bail', goofy) : null; near = null; over = false; if (t) tricks.push(t); stats.bails++; fellAt = s.t; fellZ = s.bailWhy === 'crevasse' ? (terrain.hole(s.p[0], s.p[2])?.z ?? s.p[2]) : null; const lose = hype.fall(); trouble = was === 'air' ? (watch.railed ? watch.start : s.t - s.airT) : was === 'rail' ? watch.start : s.t; rec.event('bail', s.t, { why: s.bailWhy, trick: t, ...lose }); }
      else if (ev === EV.SLASH) { stats.slashes++; slide?.note('slash'); hype.slash(s.t); if (hunting()) { pack.note('slash'); if (pack.kind === 'crew') off(pack.scare(1 + (s.slash.speed > 17 ? 1 : 0), 7, s.p[0], s.p[2], 'slash'), 'slash'); } rec.event('slash', s.slash.t, { speed: s.slash.speed }); }
      else if (ev === EV.FINISH) { doneAt = s.t; run.finished = true; hype.bank(s.t); rec.event('finish', s.t, ending ? { ending } : null); }
      if (slid && !atSlab) atSlab = { points: hype.points, best: hype.best, longest: hype.longest }; // what the slide cannot take
      hops = Math.max(0, hops - STEP / 6); hype.step(STEP, s); if (k % 6 === 0) thrills(); if (s.mode !== 'bail') { collect(); if (s.mode !== 'done') drink(); } glorious(); rescue(inp);
      const m = medalFor(hype.points, terrain.mountain); if (m !== medal) { medal = m; rec.event('medal', s.t, { medal: m, points: hype.points }); }
      if (s.mode === 'ground' && s.t >= saveAt && s.speed > 3 && !alive() && !terrain.hole?.(s.p[0], s.p[2])) { saveAt = s.t + 0.25; saves.push(snap()); if (saves.length > 80) saves.shift(); }
      if (s.mode === 'ground') {
        const down = Math.abs(Math.atan2(s.v[0], s.v[2])) < 35 * Math.PI / 180;
        stats.ground += STEP; if (s.speed > quickEnough && down) stats.fast += STEP; if (Math.abs(s.edge) > 0.25 && s.speed > 6) stats.turned += STEP; if (s.skid > 0.3) stats.slow += STEP;
        if (s.speed < 1.5) { if (!stopped && s.t > 3) stats.stops++; stopped = true; } else if (s.speed > 4) stopped = false;
        if (s.speed > top) { top = s.speed; topAt = s.t; }
      }
      if (s.mode === 'rail') { stats.ground += STEP; stats.fast += STEP; stats.turned += STEP; }
      stats.down = Math.max(stats.down, s.p[2] / terrain.finishZ);
      if (++k % 2 === 0) rec.push(s);
      if (s.mode === 'done' && s.t - doneAt > run.linger) run.finish(); else if (s.t >= MAXT) { if (!run.finished) run.end = 'time'; run.finish(); }
    },
    // Back to a calm moment before the last fall, or three seconds back. Not while the avalanche is alive, and never back into it. With somebody behind only after a fall; then they stand where they stood too, and keep their hands to themselves for a moment. Returns { from, to } in run seconds, or null.
    get canRewind() { return !run.over && !run.finished && !alive() && (!hunting() || s.mode === 'bail') && !buriedAt && run.rewinds < 3 && saves.length > 0 && s.t > 3; },
    rewind() {
      if (!run.canRewind) return null; const from = s.t, hot = !!pack && (hunting() || pack.state === 'caught') && from - fellAt < 5, before = Math.min(s.t - 1, hot ? fellAt - HUNTED : 1e9, s.mode === 'bail' || s.t - trouble < 5 && trouble ? trouble - GAP : s.t - 3); while (saves.length > 1 && (saves[saves.length - 1].s.t > before || hot && saves[saves.length - 1].hot)) saves.pop();
      if (fellZ !== null && from - fellAt < 5) while (saves.length > 1 && saves[saves.length - 1].s.p[2] > fellZ - 48) saves.pop(); // a hole needs a run-up
      const q = saves[saves.length - 1]; Object.assign(s, structuredClone(q.s)); if (fellZ !== null && from - fellAt < 5 && s.speed < 17) { const k = 17 / Math.max(1, s.speed); s.v[0] *= k; s.v[1] *= k; s.v[2] *= k; s.speed = 17; } fellZ = null; fellAt = -99; still = null; wide = null; pit = 0; edgeT = 0; rec.count = q.count; rec.events.length = q.events; tricks.length = q.tricks; Object.assign(stats, q.stats); idle = 0; chased = 99; tapAt = -9; tapGap = 9; hopAt = -9; ({ hops, k, top, topAt, stopped, slid, work, medal, atSlab } = q); if (slide && q.slide) slide.load(q.slide); pack = q.pack; if (pack) { pack.load(q.packed); if (hunting()) pack.ease(); } hunts = q.hunts; atHunt = q.atHunt; run.chaser = null; run.escaped = q.escaped; sober(q); run.danger = 0; trouble = 0; near = null; over = false; quick = 0; hype.load(q.hype); saveAt = s.t + 0.25; run.rewinds++; return { from, to: s.t };
    },
    finish() {
      if (run.over) return; run.over = true; run.end ||= run.finished ? 'finish' : 'stop'; run.chase = run.chaser = null; if (pack && pack.data.end === undefined) pack.data.end = pack.age + 0.3; if (slide && slide.data.end === undefined) slide.data.end = slide.age + 0.3; if (buriedAt) return; hype.bank(s.t);
      // the camera keeps rolling for a moment after the rider calls it, so a late landing still has its ride-away. Not scored.
      for (let i = 0, q = blank; i < 180 && s.mode === 'ground' && s.t < MAXT; i++) { const e = step(s, q, terrain, STEP); if (s.mode === 'air' || s.mode === 'bail' || e === EV.FINISH) break; if (++k % 2 === 0) rec.push(s); }
      if (topAt) rec.event('topspeed', topAt, { speed: top }); },
    get score() { return scoreRun(tricks, stats); },
    get topSpeed() { return top; },
  };
  const alive = () => !!slide && slide.state === 'on', slabZ = (terrain.slabZ ?? (terrain.mountain?.kind === 'trees' ? 1010 : Infinity)) + (kind > 0.5 ? 0 : 25 - 118 * ((hash01(dice - tryOf) + tryOf * 0.618) % 1)), // it lets go somewhere in 120 m
    slabLow = (terrain.slabZ ?? Infinity) + (kind > 0.5 ? 0 : -93), small = terrain.mountain?.kind === 'trees'; // the trees only ever let go of a little one
  const tell = (type, info) => { if (type === 'dodged') hype.bonus(earn(info.by === 'yeti' ? 200 : 100), s.t, 'dodge'); rec.event(type, s.t, info); };
  function out(how) { // clear of it. The seconds spent right in front of it are paid now, and only now
    slide.state = 'out'; run.escaped = true; run.chase = null; saves.length = 0; const won = earn(small ? 500 : (how === 'side' ? 400 : 600) + 1400 * Math.max(0, 1 - slide.close / 16), 8), surf = earn(Math.min(4000, slide.risk), 8); hype.bonus(won, s.t); hype.bonus(surf, s.t, 'surf'); rec.event('escaped', s.t, { points: won + surf, surf, secs: slide.surf, close: slide.close, how, small });
  }
  function hunt(inp, ev) {
    const was = alive(), end = slide.step(STEP, s, inp, tell, idle); run.danger = was && s.mode !== 'done' ? slabReach(rec, s.t, s.p) : Math.max(0, run.danger - STEP * 0.5); if (!was) return;
    if (s.mode === 'done') { if (slide.gap > 0) out('line'); return; }
    if (end === 'caught' && small) { slide.state = 'out'; run.chase = null; saves.length = 0; if (s.mode !== 'bail') { knock(); fell = true; } return; } // a sluff takes your feet, not your life
    if (end === 'caught') { const lose = hype.wipe(atSlab, starMarks(terrain.mountain).filter((v) => v <= hype.points).at(-1) || 0); run.lost = lose.lost; run.kept = lose.kept; medal = medalFor(hype.points, terrain.mountain); if (s.mode !== 'bail') stats.bails++; knock(); run.end = 'buried'; buriedAt = s.t; run.danger = 1; rec.event('bail', s.t, { why: 'slab', trick: null, ...lose }); rec.event('buried', s.t, { x: s.p[0], z: s.p[2], ...lose, points: hype.points, surf: slide.surf, dur: BURY }); Object.assign(run.chase || {}, { gap: 0, near: 1 }); return; }
    if (end) return out(end);
    const f = slide.data.fingers.at(-1); run.chase = { gap: Math.max(0, slide.gap), near: slide.near, speed: slide.v, left: Math.max(0, slide.life - slide.age), level: slide.level, surf: slide.surf, pay: earn(Math.min(4000, slide.risk), 8), life: slide.life, habit: slide.data.habit, small, quiet: slide.age < 1.1, tongue: f && slide.age < f.t + 3.6 ? { side: Math.sign(f.lat), in: Math.max(0, f.t - slide.age), hit: slide.inFinger } : null };
  }
  // ---- the crew and the yeti ----
  const gentle = terrain.mountain?.id === 'seymour' || !terrain.mountain?.daily && tryNo < 2; // where new riders start, and the first two rides of any zone
  const hunting = () => !!pack && pack.state === 'on';
  function wake() { while (hunts < plans.length && s.p[2] > plans[hunts].zEnd - 120) hunts++; const P = plans[hunts]; if (!P || s.p[2] < P.z || s.p[2] > terrain.finishZ - 200) return; hunts++; pack = makeHunt(terrain, s, CFG, { ...P, gentle }, dice * 7 + hunts); atHunt = { points: hype.points, best: hype.best, longest: hype.longest }; rec.event('chaser', s.t, pack.data); }
  function chaseOn(inp) {
    const was = hunting(), end = pack.step(STEP, s, inp, tell, idle); if (!was) return;
    if (s.mode === 'done') { pack.quit(); return shaken('line'); }
    if (end === 'caught' && pack.how === 'steal') { // the gentle kind: a hand on the shoulder, and some of your speed is gone
      run.chaser = null; run.danger = 0; if (s.mode !== 'rail') { s.v[0] *= 0.6; s.v[1] *= 0.6; s.v[2] *= 0.6; s.speed *= 0.6; } rec.event('caught', s.t, { by: 'crew', how: 'steal', soft: true, x: s.p[0], z: s.p[2], lost: 0, kept: 0, points: hype.points, secs: pack.age }); return;
    }
    if (end === 'caught' && pack.kind === 'crew') { // tagged: everybody in a heap. The open chain goes, nothing else does
      const lose = { lost: hype.risk - Math.round(hype.risk / 20) * 10, kept: Math.round(hype.risk / 20) * 10 }, down = s.mode === 'bail', h = Math.hypot(s.v[0], s.v[2]) || 1, go = Math.min(h, 4 + h * 0.35); near = null; run.danger = 0; run.chaser = null;
      if (!down) { s.mode = 'bail'; s.bailT = 0.3; s.bailWhy = 'crew'; s.flip = 0; s.cork = 0; s.sig = null; s.grab = 0; s.wind = 0; s.hold = 0; s.slide = 0; s.v[0] *= go / h; s.v[2] = h > 1 ? s.v[2] * go / h : 2; s.v[1] = 1; s.p[1] += 0.12; fell = true; } // a short one: up again in a second
      rec.event('caught', s.t, { by: 'crew', how: pack.how, x: s.p[0], z: s.p[2], ...(down ? { lost: 0, kept: 0 } : lose), points: hype.points, secs: pack.age }); return;
    }
    if (end === 'caught') {
      const floor = starMarks(terrain.mountain).filter((v) => v <= hype.points).at(-1) || 0, lose = hype.wipe(atHunt, floor); medal = medalFor(hype.points, terrain.mountain); near = null; run.danger = 0; run.chaser = null; /* the fall itself is counted when it lands in the tape, a step later */
      const h = Math.hypot(s.v[0], s.v[2]) || 1, ux = h > 1 ? s.v[0] / h : 0, uz = h > 1 ? s.v[2] / h : 1, go = Math.max(15, h + 5); s.mode = 'bail'; s.bailT = -0.35; s.bailWhy = 'yeti'; s.flip = 0; s.cork = 0; s.sig = null; s.grab = 0; s.wind = 0; s.hold = 0; s.slide = 0; s.v[0] = ux * go; s.v[2] = uz * go; s.v[1] = s.v[1] * 0.6 + 6; s.p[1] += 0.2; // swatted down the hill
      fell = true; rec.event('caught', s.t, { by: 'yeti', how: pack.how, x: s.p[0], z: s.p[2], ...lose, points: hype.points, secs: pack.age }); return;
    }
    if (end) return shaken(end);
    run.chaser = { kind: pack.kind, gap: Math.max(0, pack.gap), near: pack.near, left: pack.left ?? 1, of: pack.data.n ?? 1, secs: Math.max(0, (plans[hunts - 1]?.life ?? 25) - pack.age), side: Math.sign((pack.x ?? s.p[0]) - s.p[0]), leap: !!pack.leap, reach: pack.reach ? Math.max(0, REACH - (pack.age - pack.reach.t)) : 0 }; run.danger = Math.max(run.danger, pack.near * (pack.kind === 'yeti' ? 0.75 : 0.35));
  }
  function shaken(how) { run.chaser = null; run.danger = 0; saves.length = 0; const yeti = pack.kind === 'yeti', won = earn((yeti ? 500 : 300) + (yeti ? 900 : 400) * Math.max(0, 1 - pack.close / 14) + (how === 'scattered' ? 500 : how === 'speed' || how === 'air' ? 300 : 0), 6); hype.bonus(won, s.t, yeti ? 'yeti' : 'crew'); rec.event('chasergone', s.t, { kind: pack.kind, how, points: won, close: pack.close, secs: pack.age, knocked: pack.knocked || 0 }); }
  function off(n, how) { if (n > 0) { rec.event('scatter', s.t, { n, how, left: pack.left }); hype.bonus(earn(150 * n, 1), s.t, 'crew'); } } // each one shaken off pays
  function tricked(t) { // a landing with them behind: a clean big one leaves the crew cheering where they stand, and may lose the yeti
    const clean = s.land.result === 'clean', did = t && (t.grab || t.spin || t.flips); if (!clean) pack.note('sketchy');
    if (pack.kind === 'crew') { if (clean && did && s.airT > 0.8 && (t.score >= 45 || t.spin >= 180 || t.flips)) off(pack.scare(1 + (t.score >= 75 || t.spin >= 540 || t.flips && t.spin >= 180 || t.sig ? 1 : 0), 22, s.p[0], s.p[2]), 'trick'); } /* hops with a hand on the board do not impress them */ else if (pack.landed(s.airT, clean)) shaken('air');
  }
  const knock = () => { s.mode = 'bail'; s.bailT = 0; s.bailWhy = 'slab'; s.flip = 0; s.cork = 0; s.sig = null; s.grab = 0; s.wind = 0; s.hold = 0; s.slide = 0; if (small) s.bailWhy = 'sluff'; else { const h = Math.hypot(s.v[0], s.v[2]), go = Math.max(9, slide.v * 0.8, h), k = h > 2 ? go / h : 0; s.v[0] = k ? s.v[0] * k : 0; s.v[2] = k ? s.v[2] * k : go; s.v[1] += 2.4; s.p[1] += 0.12; } }; // the front throws him downhill, whatever he was doing
  const snowy = () => { // RIDING: what the board did on the snow this step
    if (s.pumpDid && s.landAgo < 0.22 && tapGap > 0.6) stomp(); // one press, on time: hammering never is
    if (s.pumpDid) { rec.event('pump', s.t, { k: s.pumpDid }); hype.pump(s.pumpDid, s.t); s.pumpDid = 0; } const d = s.did; s.did = null; if (!d) return;
    if (d.kind === 'revert') { const e = rec.events.findLast((q) => q.type === 'land'), t = e && s.t - e.t < 1.5 ? e.data.trick : null, real = t && t.score > 0 && (t.grab || t.spin || t.flips); if (real) t.revert = true; rec.event('revert', s.t, { points: hype.revert(real ? t : null, s.t), dir: d.dir }); return; }
    const t = snowTrick(s, d); tricks.push(t); const was = hype.points; score(t); rec.event(d.kind, s.t, { name: t.snow.name, points: hype.points - was, did: t }); };
  const score = (t) => { const gap = Math.min(chased, alive() ? Math.max(0, slide.gap) : 99), k = small ? 1 : nearPay(gap); chased = 99; if (k > 1 && t.score > 0) t.near = k; if (hops > 1.5 && !t.rail && !t.snow) t.hops = hops; if (work > 0.25) hype.trick(t, s.t); }; // near: landed with the slide this close
  const earn = (n, need = 1.5) => Math.round(n * Math.min(1, work / need) / 10) * 10; // nothing is paid for standing on the board
  const back = (why) => { rec.event('reset', s.t, { x: s.p[0], z: s.p[2], why }); near = null; still = null; wide = null; pit = 0; edgeT = 0; climb = 0; saveAt = s.t + 0.5; };
  function collect() { if (work < 0.3) return; const got = reach(run.picks, s.p); if (got && !rec.events.some((e) => e.type === 'pick' && e.data.id === got.id)) { rec.event('pick', s.t, { id: got.id, of: run.picks.length }); if (!run.found.includes(got.id)) hype.bonus(earn(300, 0.5), s.t, 'reel'); } }
  // ---- beers, joints, bikinis, the giant mushrooms, the glory beer and the jumps with a name ----
  const last = lastJump(terrain), drinks = drinksOf(terrain), arm = reachOf(terrain), pay = (n) => { hype.points += n; return n; }; let caps = new Set(); let from = 0, round = 0, owed = 0, up = null; // from: the first one still ahead. round: thousands passed. owed: how many are still to come. up: where the last take-off was
  function drink() {
    while (from < drinks.length && drinks[from].z < s.p[2] - 6) from++;
    const spill = hops > SPILL && s.t - hopAt < 2.5; for (let i = from; work > 0 && i < drinks.length && drinks[i].z < s.p[2] + 3; i++) { const q = drinks[i]; if (run.taken.has(q) || !takes(q, s.p, NEAR * arm)) continue; run.taken.add(q); const type = family && q.type === 'joint' ? 'beer' : q.type; run[`${type}s`]++; rec.event(type, s.t, { id: q.id, points: pay(earn(PAY[q.type] * (spill ? 0.5 : 1), 1e-6)), ...(spill && { spilt: true }) }); }
    const g = run.glory; if (g && !g.taken && takes(g, s.p, 3.2 * arm)) { g.taken = true; g.t1 = s.t; run.beers++; run.glories++; rec.event('gloryBeer', s.t, { n: g.id, points: pay(earn(PAY.glory, 1e-6)) }); }
    const m = capsAt(terrain, s.p); if (m >= 0 && !caps.has(m) && work > 1) { caps.add(m); run.mushrooms++; rec.event('mushroom', s.t, { id: m, points: pay(PAY.mushroom) }); } // once for each patch
  }
  function glorious() { // one stands on the line ahead each time another thousand is passed, never two at once
    const n = Math.floor(hype.points / 1000), g = run.glory; if (n > round) { owed = Math.min(3, owed + n - round); round = n; }
    if (g && (g.taken ? s.t > g.t1 + 0.8 : s.p[2] > g.z + 9)) { if (!g.taken) rec.event('gloryGone', s.t, { n: g.id }); run.glory = null; }
    falls(); if (k % 6 === 0 && s.mode === 'ground') passed();
    if (!owed || run.glory || k % 12 || s.mode !== 'ground' && s.mode !== 'air' || s.mode === 'air' && s.ttl > 0.5) return; if (alive() || run.finished) return;
    const p = gloryBelongs(terrain, s, dice + round); if (!p) return; owed--; run.glory = { id: round, ...p, t0: s.t, taken: false }; rec.event('glory', s.t, { n: round, ...p });
  }
  function call(q, k) { if (!q || rec.events.some((e) => e.type === 'named' && e.data.name === q.name)) return; rec.event('named', s.t, { name: q.name, points: pay(earn(PAY.named * k, 1)) }); }
  function named(result) { const at = up; up = null; if (at && result !== 'bail' && s.airT > 0.5) call(namedBy(terrain, at, s.p), result === 'clean' ? 1 : 0.6); }
  function falls() { for (const q of terrain.scenes || []) if (q.type === 'champagne' && s.p[2] >= q.z && s.p[2] < q.z + 3 && Math.abs(s.p[0] - q.x) < 5) call({ name: 'Champagne Falls' }, 1); }
  function passed() { for (const q of terrain.named || []) { const end = q.z + Math.max(8, q.len || 0) + 4; if (!/lip|cliff|hip/.test(q.type) && s.p[2] > end && s.p[2] < end + 24 && Math.abs(s.p[0] - q.x) < (q.wide || 10) + 14 && s.t - fellAt > 4) call(q, 0.6); } } // a pipe or a row of bumps is ridden, not jumped
  const sober = (q) => { run.taken = new Set(q.taken); caps = new Set(q.caps); run.beers = q.beers; run.joints = q.joints; run.bikinis = q.bikinis; run.mushrooms = q.mushrooms; run.glories = q.glories; run.glory = q.glory && { ...q.glory }; ({ from, round, owed } = q); up = null; }; // wound back: what was drunk since then stands there again
  // Nobody stays stuck: in a hole, going nowhere, or riding along the edge of the map, the rider is set back on the line.
  function rescue(inp) {
    if (s.mode !== 'ground' || s.p[2] > terrain.finishZ - 14) { if (s.mode === 'done' || s.mode === 'air' && s.airT > 0.9 || s.mode === 'rail') { still = null; wide = null; pit = 0; } return; } const b = terrain.bounds, x = s.p[0], z = s.p[2];
    const at = x < b.x0 + 16 || x > b.x1 - 16; edgeT = at ? edgeT + STEP : 0; if (at && edgeT >= 2 && edgeT < 2 + STEP) rec.event('bounds', s.t, { in: 1.5 });
    const tries = !inp.brake && (Math.abs(inp.steer) > 0.41 || inp.tuck || inp.crouch), waits = !!inp.brake; if (!still || Math.hypot(x - still[0], z - still[1]) > 4) still = [x, z, s.t, 0]; else if (tries || !waits) still[3] += STEP; if (!wide || Math.hypot(x - wide[0], z - wide[1]) > 16) wide = [x, z, s.t]; if (waits && s.speed < 0.5) wide[2] += STEP;
    climb = s.v[2] < 0 ? climb + STEP : Math.max(0, climb - STEP * 0.4); // round and round uphill is stuck too
    const deep = s.speed < 1.5 && [0, 0.6, -0.6].every((u) => [1.5, 3, 4.5, 6, 9].some((v) => terrain.height(x + u * v, z + v) > s.p[1] - 0.05)); pit = deep ? pit + STEP : 0; // the ground rises whichever way he points
    const why = edgeT > 3.5 ? 'bounds' : pit > 1.5 ? 'hole' : still[3] > 2.5 || s.t - wide[2] > 9 || climb > 2.5 ? 'stuck' : ''; if (!why) return;
    hype.bank(s.t); setBack(s, terrain, why, z + (why === 'bounds' ? 0 : 6 + 14 * rec.events.filter((e) => e.type === 'reset' && s.t - e.t < 15).length)); back(why);
  }
  // small rewards for riding on the edge: each is paid as it happens, on top of the chain
  function praise(t) {
    const did = t.grab || t.spin || t.flips || t.rail, clean = t.landing === 'clean', kept = t.fidget < 3;
    if (over && t.landing !== 'bail') hype.bonus(earn(300, 0.3), s.t, 'gap'); if (!clean || !kept) return;
    if (!t.rail && sizeOf(t) < 0.25) return; // RIDING: a jump off flat snow is not stomped, however high
    if (t.airTime > 2.3 && !t.rail && did && (t.fidget || 0) < 2 && !(t.hops > 2.5)) hype.bonus(Math.round((150 + (t.airTime - 2.3) * 300) / 50) * 50, s.t, 'air');
  }
  // the legs pushed out just as the board touches down: a fresh press of the pump, never one held through the landing
  function stomp() {
    const t = tricks.at(-1); if (!t || t.stomped || t.snow || t.rail || t.landing !== 'clean' || s.t - t.t1 > 0.5 || !(t.grab || t.spin || t.flips) || t.popped === false || t.overdue || t.late || t.airTime <= 1 || t.fidget >= 3 || sizeOf(t) < 0.25) return;
    t.stomped = true; hype.bonus(Math.max(100, Math.round((hype.lastBase || 0) * 0.025) * 10), s.t, 'stomped');
  }
  function lastCall(t) { // the last jump of the hill, jumped or with something in it, and set down clean: once a ride
    if (!t || t.rail || t.landing !== 'clean' || !(t.airTime > 0.8) || t.popped === false && !(t.grab || t.spin || t.flips) || !up || !last || up[1] < last.z - 14 || up[1] > last.z + 20 || Math.abs(up[0] - (last.lipX ?? last.x)) > (last.wide || 8) + 3 || rec.events.some((e) => e.type === 'bonus' && e.data.kind === 'last')) return;
    hype.bonus(earn(Math.max(LAST, t.grab || t.spin || t.flips ? Math.round((hype.lastBase || 0) / 10) * 10 : 0), 4), s.t, 'last'); // what is done on it counts twice
  }
  function thrills() {
    const on = s.mode === 'ground', air = s.mode === 'air'; if (air && !over && terrain.hole?.(s.p[0], s.p[2])) over = true; // over a crevasse: counts when it is landed
    if (near && s.t - nearAt > 0.4) { if (on || air) hype.bonus(earn(100), s.t, 'tree'); gone.push(near); if (gone.length > 24) gone.shift(); near = null; }
    if ((on || air) && !near && s.speed > 11 && s.t - nearAt > 1.4) { const q = terrain.hitTree(s.p[0], s.p[1], s.p[2], 1.1); if (q && !gone.includes(q)) { near = q; nearAt = s.t; } }
    if (on && s.speed > 27.8) { quick += 0.05; if (quick > 1.5 && s.t > quickAt) { hype.bonus(earn(250, 4), s.t, 'speed'); quickAt = s.t + 12; quick = 0; } } else if (on) quick = 0;
  }
  const snap = () => ({ hops, taken: [...run.taken], caps: [...caps], beers: run.beers, joints: run.joints, bikinis: run.bikinis, mushrooms: run.mushrooms, glories: run.glories, glory: run.glory && { ...run.glory }, from, round, owed, work, medal, atSlab, hunts, atHunt, hot: hunting() && !!(pack.reach || pack.leap || pack.kind === 'yeti' && pack.gap < 7), pack, packed: pack?.save(), s: structuredClone(s), count: rec.count, events: rec.events.length, tricks: tricks.length, stats: { ...stats }, k, top, topAt, stopped, slid, slide: slide?.save(), escaped: run.escaped, hype: hype.save() });
  return run;
}

export function rideBot(terrain, bot, opt) { // whole ride, no drawing
  const run = makeRun(terrain, opt);
  while (!run.over) run.step(bot(run.s, terrain));
  return run;
}
