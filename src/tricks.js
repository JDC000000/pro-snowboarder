// Watches one air and writes it up as a trick record.
import { EXACT as Math } from './exact.js';
import { CFG, GRABS, SHIFTY } from './config.js';
import { scoreTrick } from './score.js';

const GN = GRABS.length, zeros = () => new Array(GN).fill(0);
export function makeTrickWatch() {
  let letT = -9, turning = false, on = null, fidget = 0, lastGrab = 0, lastSpin = 0, lastFlip = 0; // on: the rail this trick has been on; fidget: how often the hands changed their mind
  let t0 = 0, y0 = 0, from = false, grabs = zeros(), grabAt = zeros(), reversals = 0, last = 0, calm = 0, tweakSum = zeros(), slowed, high = 0, seq = [], spunAt = -1, out = null; const up = [0, 1, 0];
  return {
    begin(s) {
      t0 = s.t; y0 = s.p[1]; from = s.switch; grabs = zeros(); grabAt = zeros(); on = null; out = s.outOf || null; s.outOf = null; fidget = 0; lastGrab = 0; lastSpin = 0; lastFlip = 0; reversals = 0; last = 0; calm = 0;
      letT = -9; turning = false; high = 0; tweakSum = zeros(); seq = []; spunAt = -1; slowed = s.brakeAgo < 1.5;
    },
    step(s, inp, dt, terrain) {
      if (terrain) { terrain.normal(s.p[0], s.p[2], up); high = Math.max(high, (s.p[1] - (terrain.rim || terrain.height)(s.p[0], s.p[2])) * up[1]); } // how far off the snow, square to it: a pop on flat snow makes about a metre
      if (spunAt < 0 && Math.abs(s.spunTotal) > 0.35) spunAt = s.airT;
      if (s.grab) { if (!grabs[s.grab]) { grabAt[s.grab] = s.airT; seq.push(s.grab); } grabs[s.grab] += dt; tweakSum[s.grab] += s.tweak * dt; }
      if (inp.grab && inp.grab !== lastGrab) { if (lastGrab) fidget++; lastGrab = inp.grab; } const q = Math.sign(inp.spin || 0), f = Math.sign(inp.flip || 0); if (q) { if (lastSpin && q !== lastSpin) fidget++; lastSpin = q; } if (f) { if (lastFlip && f !== lastFlip) fidget++; lastFlip = f; }
      { const on1 = !!(inp.spin || inp.flip); if (turning && !on1) letT = s.t; turning = on1; }
      const d = Math.sign(inp.steer); if (d) { if (last && d !== last) reversals++; last = d; }
      calm = Math.abs(s.spinRate) < 1 ? calm + dt : 0;
    },
    rail(s) { on = { type: s.railType, time: 0, len: 0, on: s.railOn, onDir: s.onDir, side: s.railSide, from, flips: s.railFlips, flipDir: s.railFlipDir, air: s.t - t0, kind: { flat: 0, nose: 0, tail: 0, slide: 0, noseslide: 0, tailslide: 0, wall: 0 }, way: 0, swaps: 0, hit: s.railHit, grab: 0 }; for (let i = 1; i < GN; i++) if (grabs[i] > (on.grab ? grabs[on.grab] : 0.12)) on.grab = i; grabs.fill(0); grabAt.fill(0); tweakSum.fill(0); },
    slide(s, dt) { // what the board is doing on it, second by second
      const a = Math.abs(s.turn) > 0.95, way = Math.sign(s.turn), k = s.wall ? 'wall' : a ? (s.press > 0.5 ? 'noseslide' : s.press < -0.5 ? 'tailslide' : 'slide') : s.press > 0.5 ? 'nose' : s.press < -0.5 ? 'tail' : 'flat';
      on.kind[k] += dt; on.time += dt; on.len += Math.abs(s.railV) * dt; if (a) { if (on.way && way !== on.way) on.swaps++; on.way = way; }
    },
    off(s, goofy) { const r = on; r.leave = s.turn; r.name = railName(r, goofy); return { type: r.type, name: r.name, time: r.time, len: r.len }; },
    get railed() { return !!on; }, get start() { return t0; },
    end(s, result, goofy = false) { // null when the air was too short to mean anything
      const airTime = on ? s.t - t0 : s.airT; if (on ? on.time < 0.04 : airTime < CFG.minAir) return null;
      let g = 0; for (let i = 1; i < GN; i++) if (grabs[i] > (g ? grabs[g] : 0)) g = i;
      const held = on ? [] : seq.filter((i) => grabs[i] >= 0.45).slice(0, 3), combo = held.length > 1 ? held : null; // a hand moved on purpose from one grab to the next
      const flat = on && Math.abs(on.leave || 0) < 0.8, turned = on ? (flat ? Math.round(Math.abs(s.spunTotal + (on.leave || 0)) / Math.PI) * 180 : Math.round(Math.abs(s.spunTotal) / Math.PI * 2) * 90) : 0; // off a rail: a quarter turn back to straight is no trick
      const spin = on ? Math.floor(turned / 180) * 180 : Math.round(Math.abs(s.spunTotal) / Math.PI) * 180;
      const left = s.spunTotal > 0; // nose turning left: frontside for a regular rider going forward, backside for a goofy one
      const tr = {
        t0, t1: s.t, airTime, drop: Math.max(0, y0 - s.p[1]), spin, flips: s.land.flips, flipDir: s.land.flipDir, sig: s.land.sig, late: s.land.late, dir: spin ? (left !== from !== goofy ? 'fs' : 'bs') : null,
        popped: s.popped, ...(s.overdue && { overdue: true }), own: s.popped ? s.own : 0, ...(out && !on && { butter: out }), high, grab: g, grabHold: g ? grabs[g] : 0, grabStart: g ? grabAt[g] : 0, tweakAvg: g ? tweakSum[g] / grabs[g] : 0,
        landing: result, headErr: s.land.headErr, impact: s.land.impact, finishedEarly: s.land.sig || spin === 0 || calm >= 0.15, reversals,
        slowedBefore: slowed, switchIn: from, switchOut: result === 'bail' ? from : s.switch, speedOut: result === 'bail' ? 0 : Math.hypot(...s.v),
        ...(on && { rail: { type: on.type, name: on.name, len: on.len, time: on.time, on: on.on, onDir: on.onDir, out: turned >= 180 ? turned : 0, gap: on.air, swaps: on.swaps, flips: on.flips, flipDir: on.flipDir, grab: on.grab, air: s.airT } }),
        cork: s.corkT > 0.2 && spin >= 360, fidget: Math.max(0, fidget - (combo?.length === 3 ? 1 : 0)), holds: Object.fromEntries(seq.map((i) => [i, grabs[i]])), ...(combo && { combo, comboHold: combo.reduce((n, i) => n + grabs[i], 0), grabStart: grabAt[combo[0]] }),
        spot: !on && !turning && s.popped && (spin >= 180 || !!s.land.flips) && s.t - letT >= 0.2 && s.t - letT <= 0.75, // let go just in time: seen coming and set down
        lateTurn: !on && !s.land.sig && s.popped && spin >= 180 && airTime > 1.1 && spunAt > airTime * 0.45, score: 0, parts: null,
      };
      return scoreTrick(tr);
    },
  };
}

// Which way round a slide is, the way riders say it. The chest shows down the line in a backside boardslide and a frontside lipslide.
// Lipslide: the tail came over the rail first, which depends on the side it was jumped from. way > 0: the leading end points left.
function railName(r, goofy) {
  const k = r.kind; if (k.wall > 0) { if (k.wall > r.time * 0.6) return r.time < 0.3 ? 'bonk' : 'wallride'; }
  if (r.time < 0.32 && r.len < 5 && k.nose + k.tail > 0.02) return k.nose > k.tail ? 'nose bonk' : 'tail bonk'; // a stamp on it in passing
  let best = 'flat'; for (const q in k) if (q !== 'flat' && k[q] >= Math.min(0.25, r.time * 0.35) && (best === 'flat' || k[q] > k[best])) best = q; // what you did counts over what you did not
  if (best === 'flat' || best === 'wall') return '50-50'; if (best === 'nose') return 'nose press'; if (best === 'tail') return 'tail press';
  const chest = (r.way > 0) !== r.from !== goofy, lip = best === 'slide' && r.side && r.on <= 90 && r.side === r.way, back = best === 'tailslide' || lip ? !chest : chest;
  return `${back ? 'backside' : 'frontside'} ${lip ? 'lipslide' : best === 'slide' ? 'boardslide' : best}`;
}

// What to call an air while it is still going: turns only once they are worth a name.
export function airName(s) {
  if (s.sig) return SIGNED(Math.abs(s.sig.flip) / Math.PI / 2); const half = Math.floor((Math.abs(s.spunTotal) + 0.45) / Math.PI) * 180, turns = Math.abs(s.flip) / Math.PI / 2;
  return [turns > 0.35 ? `${turns > 2.35 ? 'TRIPLE ' : turns > 1.35 ? 'DOUBLE ' : ''}${s.flip < 0 ? 'BACKFLIP' : 'FRONT FLIP'}` : '', half && Math.abs(s.cork) > 0.5 ? corkWord(half) : '', half ? String(half) : '', NAMES[s.grab]].filter(Boolean).join(' ');
}

// The signature trick has a name of its own, one for a single and one for a double.
const SIGNED = (flips) => (flips > 1.5 ? 'HAIR OF THE DOG' : 'LAST CALL'), corkWord = (spin) => (spin >= 1260 ? 'TRIPLE CORK' : spin >= 900 ? 'DOUBLE CORK' : 'CORK');
const NAMES = ['', 'METHOD', 'INDY', 'TAIL GRAB', 'NOSE GRAB', 'MUTE', 'STALEFISH', 'JAPAN', 'MELON', 'ROCKET', 'CRAIL', 'CHICKEN SALAD', 'ROAST BEEF', 'SEATBELT', 'TRUCK DRIVER', 'BLOODY DRACULA', 'NUCLEAR', 'SHIFTY'];
export function trickName(t) {
  if (t.snow) return t.snow.name; if (t.sig && t.flips) return SIGNED(t.flips); const out = [], cab = t.switchIn && !t.rail && !t.flips && !t.butter && t.spin && t.dir === 'fs'; // switch frontside is a cab
  if (t.switchIn && !cab) out.push('SWITCH');
  if (t.butter) out.push(t.butter.nose > 0 ? 'NOSE BUTTER TO' : 'TAIL BUTTER TO');
  if (t.rail) { // 270 on, backside boardslide, to 270 out
    const r = t.rail, q = [r.grab ? `${NAMES[r.grab]} TO` : '', r.flips ? (r.flipDir < 0 ? 'BACKFLIP TO' : 'FRONT FLIP TO') : r.on >= 180 ? `${r.on} ON TO` : r.gap > 1.1 ? 'GAP TO' : '', r.name.toUpperCase(), r.swaps ? 'SWITCH-UP' : ''], o = [t.flips ? (t.flipDir < 0 ? 'BACKFLIP' : 'FRONT FLIP') : '', r.out ? String(r.out) : '', t.flips && !r.out || r.out ? 'OUT' : '', t.grab ? NAMES[t.grab] : ''].filter(Boolean);
    return [...out, ...q, ...(o.length ? ['TO', ...o] : [])].filter(Boolean).join(' ');
  }
  const many = ['', '', 'DOUBLE', 'TRIPLE'][t.flips || 0] || '', off = t.flips && t.spin >= 180;
  const layout = t.flips && t.grab === SHIFTY, side = t.dir === 'fs' ? 'FRONTSIDE' : 'BACKSIDE'; if (t.lateTurn) out.push('LATE');
  if (off) { if (t.flipDir > 0 && t.dir === 'bs' && t.spin === 540 + 720 * (t.flips - 1)) out.push(many, 'MCTWIST', t.flips > 1 ? String(t.spin) : ''); else out.push(many, side, t.flipDir < 0 ? 'RODEO' : 'MISTY', String(t.spin)); }
  else if (t.flips) out.push(many, layout ? 'LAYOUT' : '', t.flipDir < 0 ? 'BACKFLIP' : 'FRONT FLIP');
  else if (cab && t.spin === 180) out.push('HALF CAB');
  else if (t.spin) out.push(cab ? 'CAB' : side, ...(t.cork ? [corkWord(t.spin)] : []), String(t.spin));
  if (t.combo && !layout) out.push(t.combo.map((g) => NAMES[g]).join(' TO ')); else if (t.grab && !layout) out.push(NAMES[t.grab]);
  if (!t.spin && !t.grab && !t.flips) out.push(t.drop > 9 && t.cliff !== false ? 'CLIFF DROP' : 'STRAIGHT AIR');
  if (t.revert) out.push('TO REVERT');
  return out.filter(Boolean).join(' ');
}

// A trick done on the snow, written up like the others so the chain, the list and the names know it. d comes from the rider: { kind, nose, spin, time, from }.
export function snowTrick(s, d) {
  const name = `${d.from ? 'SWITCH ' : ''}${d.kind === 'drag' ? 'HAND DRAG' : `${d.nose > 0 ? 'NOSE' : 'TAIL'} BUTTER${d.spin ? ` ${d.spin}` : ''}`}`;
  return scoreTrick({ t0: s.t - d.time, t1: s.t, airTime: 0, drop: 0, spin: 0, flips: 0, flipDir: 0, dir: null, sig: false, late: false, popped: true, high: 0, grab: 0, grabHold: 0, grabStart: 0, tweakAvg: 0, landing: 'clean', headErr: 0, impact: 0, finishedEarly: true, reversals: 0, slowedBefore: false, switchIn: d.from, switchOut: s.switch, speedOut: s.speed, cork: false, fidget: 0, snow: { ...d, name }, score: 0, parts: null });
}
