// The last jump, looked at again: the one thing that would have brought the most extra points on it. It changes the jump, asks the real scoring what that would have paid, and says the best of it in one line.
// It only reads: every sum is done on copies. No page, no three.js.
import { makeHype, key, shape, sizeOf } from './hype.js';
import { scoreTrick } from './score.js';
import { CFG, SHIFTY } from './config.js';

export const LONGEST = 46; const SPIN = CFG.spinKey, fits = (t, deg) => t.airTime >= deg * Math.PI / 180 / SPIN + 0.35; // a turn that fits: held at the slow rate, with time to line up after it
// What this jump would have brought, with everything that was going at its take-off: its own points and what the multiplier puts on top.
export function pay(t, book) { const h = makeHype(() => {}); h.load(book); const was = h.points + h.risk; h.trick(scoreTrick({ ...t, score: 0 }), t.t1 || 0); return h.points + h.risk - was; }
// The same jump as if nothing like it had been done yet on this ride
const unseen = (book, t) => { const id = key(t), sh = shape(t); return { ...book, seen: { ...book.seen, [id]: 0 }, kinds: { ...book.kinds, [sh]: 0 }, chain: { ...book.chain, seen: book.chain.seen.filter((q) => q !== id && q !== `~${sh}`) } }; };
const isBig = (t) => (t.rail ? t.score >= 12 : sizeOf(t) > 0.3), held = (t) => (t.combo ? t.comboHold : t.grabHold), full = (t) => 0.6 * t.airTime;
// Every change that would have been possible on this very jump, with what it brings; the best first. book: the points game as it stood at the take-off (hype.save()). dropped: the multiplier that ran out since the jump before, or 0.
export function weigh(t, book, { dropped = 0 } = {}) {
  const now = pay(t, book), out = [], add = (kind, o, b = book) => { const gain = pay({ ...t, ...o }, b) - now; if (gain > 0) out.push({ kind, gain }); }, any = t.grab || t.spin || t.flips, clean = t.landing === 'clean', id = key(t), sh = shape(t), air = !t.rail;
  const tidy = { landing: 'clean', late: false, headErr: Math.min(t.headErr, 8), impact: Math.min(t.impact, 9), finishedEarly: true };
  if (!clean) add('rough', tidy); else if (t.late) add('hands', { late: false });
  if ((book.seen[id] || 0) > 0) add('same', {}, unseen(book, t)); // the same points, had it been a new trick
  if (dropped > 1) add('chain', {}, { ...book, chain: { ...book.chain, pot: 0, n: 3, mult: dropped, left: 4, held: 0, last: '', seen: Object.keys(book.seen) } });
  if (t.rail) { if (/^(50-50|nose press|tail press)$/.test(t.rail.name)) add('across', { rail: { ...t.rail, name: 'backside boardslide' } }); if (!t.rail.out && !t.flips) add('out', { spin: 180, rail: { ...t.rail, out: 180 } }); }
  if (air && !t.sig) {
    if (!t.grab && t.airTime > 0.7) add('bare', { grab: 2, grabHold: Math.min(full(t), t.airTime - 0.4), grabStart: 0.2 * t.airTime, tweakAvg: 0 });
    if (t.grab && held(t) < full(t) * 0.8) { const h = Math.min(full(t), Math.max(held(t), t.airTime - 0.4 - 0.15)); if (h > held(t) + 0.1) add('short', t.combo ? { comboHold: h } : { grabHold: h, grabStart: Math.min(t.grabStart, 0.3 * t.airTime) }); }
    else if (t.grab && t.grab !== SHIFTY && t.grabStart > 0.4 * t.airTime) add('slowhand', { grabStart: 0.3 * t.airTime });
    if (t.grab && t.grab !== SHIFTY && held(t) > 0.6 && t.tweakAvg < 0.4) add('tweak', { tweakAvg: 0.7 });
    if (!t.spin && !t.flips && fits(t, 180)) add(fits(t, 360) ? 'straight' : 'half', { spin: fits(t, 360) ? 360 : 180, dir: 'bs', finishedEarly: true });
    if (t.spin >= 180 && t.spin <= 540 && !t.flips && fits(t, t.spin + 180)) add('more', { spin: t.spin + 180, finishedEarly: true });
    if (t.spin && !t.flips && (book.kinds[sh] || 0) > 1 && !(book.kinds['flip-1'] > 1) && t.airTime > 1.4) add('worn', { flips: 1, flipDir: -1, spin: 0, finishedEarly: true });
    if (t.popped === false && t.airTime > 0.5) add('pop', { popped: true, own: 3 }); else if (t.overdue) add('overdue', { overdue: false });
    if ((t.hops || 0) > 1.5) add('hops', { hops: 0 }); if ((t.fidget || 0) > 1) add('busy', { fidget: 0 }); if (t.slowedBefore) add('brake', { slowedBefore: false }); if (t.reversals) add('steady', { reversals: 0 });
    if (clean && !t.late && !t.spot && (t.spin >= 180 || t.flips) && t.popped !== false && (t.fidget || 0) < 2) add('timed', { spot: true });
  }
  if (!any && air && !out.length) out.push({ kind: 'bare', gain: 10 }); out.sort((a, b) => b.gain - a.gain); const i = out.findIndex((q) => q.kind === 'same'); if (i > 0 && out[i].gain > 0.6 * out[0].gain) out.unshift(...out.splice(i, 1)); // another half turn on a worn trick pays because it is another trick: that is said first, and the half turn after it
  return { now, list: out };
}
// Why a jump did not hold: what the hands were doing, which way the board pointed, how hard the snow was.
export function fault(t, why = '') {
  if (why === 'tree') return 'tree'; if (why === 'crevasse') return 'gap'; const turn = t.flips || t.spin; // a tree in the way, a hole that was not cleared
  if (t.late) return turn ? 'letgo' : 'hands'; if (t.headErr > CFG.cleanErrDeg) return t.spin ? 'aim' : 'point'; if (t.impact > CFG.cleanImpact) return 'flat'; return t.landing === 'bail' ? t.airTime < 1.2 ? 'lowflip' : 'flip' : t.flips ? 'flip' : 'hands';
}
// The words. k: the names of the controls for the thing in the player's hands; T: two thumbs. Three or so for each, and one too long for its key is passed over.
const SAY = {
  same: () => ['try a different trick next time', 'that trick is worn. Try a new one', 'same again pays less. Mix it up'],
  worn: () => ['that spin is worn. Try a backflip', 'you spin a lot. Flip one for a change', 'swap the spin for a backflip next time'],
  bare: (k, T) => [T ? 'hold a grab spot while you are up there' : `hold ${k.grab} up there to grab`, "grab while you're up there", 'empty hands. Grab the board next time'],
  short: () => ['hold that grab longer', 'hang on to that grab a bit longer', 'longer grabs pay more. Keep hold'],
  slowhand: () => ['go for the grab sooner', 'grab it right after the lip', 'an earlier grab pays more'],
  tweak: (k, T) => [T ? 'left thumb down tweaks the grab' : `add ${k.tweak} to tweak that grab`, 'tweak that grab, it pays more', 'a little tweak on that grab next time'],
  straight: (k, T) => ['that jump had time for a spin', T ? 'swipe and hold up there to spin' : /stick/.test(k.spinR) ? 'the right stick spins you. Plenty of air' : `hold ${k.spinR} up there for a spin`, 'all that air and no spin? Try one'],
  half: () => ['a half turn would have fit in there', 'turn it half round next time', 'add half a turn to that one'],
  more: () => ['there was room for another half turn', 'keep that spin going a bit longer', 'one more half turn would have fit'],
  pop: (k, T) => [T ? 'hold the right side, let go at the lip' : `hold ${k.pop}, let go at the lip`, 'jump at the lip, it pays double', 'you rolled off that one. Jump next time'],
  overdue: (k, T) => ['let go right at the lip, not after', T ? 'lift your right thumb at the lip' : `let go of ${k.pop} at the lip`, 'you jumped late. Let go a touch sooner'],
  small: () => ['save that one for a bigger jump', 'little hops pay little. Go find a jump', 'that trick needs a bigger take-off'],
  hops: () => ['less hopping between jumps pays more', 'save your legs for the real jumps', 'too much hopping. Wait for the lip'],
  busy: () => ['pick one move and stick with it', 'too busy up there. Do less, hold it', 'one grab, one way round. Then hold it'],
  brake: () => ['stay off the brakes before the jump', 'carry your speed right to the lip', 'brake early, then let it run'],
  steady: () => ['steer less while you are in the air', 'quiet steering up there pays more', 'pick a line at the lip and leave it'],
  timed: () => ['stop the spin just before landing: +20%', 'let go just before landing for +20%', 'time the let-go right and it pays +20%'],
  chain: () => ['slash between jumps to keep it going', 'the multiplier ran out. Slash to hold it', 'a slash on the way keeps the multiplier'],
  across: () => ['turn the board across the rail', 'go sideways on that rail for more', 'a boardslide pays more than that'],
  out: () => ['spin off the end of the rail', 'turn half round as you leave the rail', 'add a half turn on the way off'],
  letgo: (k, T, t) => (t.flips ? ['let go of the flip sooner', 'stop the flip well before you land', 'flip early, then let go'] : ['stop the spin just before you land', 'let go of the spin a touch sooner', 'spin early, then let go and land']),
  hands: () => ['let go of the grab before you land', 'hands off the board before the snow', 'drop the grab a touch sooner'],
  aim: () => ['finish the spin before you land', 'land with the board pointing downhill', 'let the spin come round, then land it'],
  point: () => ['point the board where you are going', 'land with the board pointing downhill', 'keep the board straight for the landing'],
  flat: () => ['that was hard snow. Land on the slope', 'aim for the slope, not the flat', 'land where it is steep, it is softer'],
  flip: () => ['let the flip come all the way round', 'start the flip right after the lip', 'finish the flip before you touch down'],
  lowflip: () => ['that needed more air. Go bigger', 'jump at the lip, then start the trick', 'keep that one for a bigger jump'],
  tree: () => ['look past the trees, aim for the gap', 'trees win. Pick a gap early', 'steer a little in the air to miss trees'],
  gap: () => ['more speed, and jump at the edge', 'go in fast and jump right at the edge', 'do not brake before the big hole'],
};
export const KINDS = Object.keys(SAY);
const ENDS = [". That's the recipe", '. More of that', '. Lovely stuff'];
export function lines(kind, k, touch = false, t = {}) { return SAY[kind](k, touch, t).map((q) => `Hint: ${q}`).filter((q) => q.length <= LONGEST); }
// What made a good one good, only what is true of it: the three that say the most.
export function praise(t, book) {
  const l = []; if (!book.seen[key(t)]) l.push('new trick'); if (t.spot) l.push('perfect timing'); if (t.flips > 1 || t.spin >= 720) l.push('big rotation'); if (t.grab && !t.rail && held(t) >= full(t) * 0.8) l.push('long grab'); if (!t.rail && t.airTime > 2) l.push('huge air'); if (t.rail && t.rail.len >= 14) l.push('long slide'); if (t.landing === 'clean') l.push('clean'); return l.length > 3 ? [...l.slice(0, 2), 'clean'] : l;
}
export function makeAdvice() {
  const said = {}; let last = '';
  const turn = (id, l) => l[(said[id] = (said[id] ?? -1) + 1) % l.length];
  return {
    fresh() { last = ''; }, // a new ride. Which words come next is kept, so they differ from ride to ride too
    // t: the trick as it was landed. book: see weigh. names, touch: the controls. why: what the fall was blamed on. Returns { kind, text, gain }
    about(t, book, { names = {}, touch = false, why = '', dropped = 0 } = {}) {
      const give = (kind, gain) => { last = kind; return { kind, gain, text: turn(kind, lines(kind, names, touch, t)) }; };
      if (t.landing === 'bail') return give(fault(t, why), 0);
      const { now, list } = weigh(t, book, { dropped }), big = isBig(t); let l = list; if (!big && !t.rail && (t.grab || t.spin || t.flips)) l = [{ kind: t.popped === false ? 'pop' : (t.hops || 0) > 1.5 ? 'hops' : 'small', gain: 1000 }, { kind: 'small', gain: 999 }, ...list.filter((q) => q.kind !== 'pop' && q.kind !== 'hops')]; // a hop pays next to nothing, whatever is done on it
      const top = l[0], good = praise(t, book); if (big && t.landing === 'clean' && t.score >= (t.rail ? 30 : 50) && !book.seen[key(t)] && good.length > 1 && (!top || top.gain < 0.3 * now)) { last = 'good'; const s = good.join(', '), w = s[0].toUpperCase() + s.slice(1); return { kind: 'good', gain: 0, text: turn('good', ENDS.map((e) => w + e).filter((q) => q.length <= LONGEST)) || w }; }
      const worth = l.filter((q) => q.gain >= 20), pick = worth.find((q) => q.kind !== last) || worth[0] || top; // never the same twice running while there is another true one
      if (!pick) return { kind: 'fine', gain: 0, text: turn('fine', ['Nice and clean. Now go bigger', 'Clean one. Take it somewhere bigger', 'Good. Same again, only bigger']) };
      return give(pick.kind === 'rough' ? fault(t) : pick.kind === 'worn' && last === 'worn' ? 'same' : pick.kind, pick.gain);
    },
  };
}
