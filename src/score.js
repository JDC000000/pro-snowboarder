// Style score. A held, tweaked grab and a clean ride-away count most; spin counts least.
import { EXACT as Math } from './exact.js';
import { CFG } from './config.js';
const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const SPIN = { 0: 0.5, 180: 0.7, 360: 0.9, 540: 1, 720: 0.9, 900: 0.7, 1080: 0.75, 1260: 0.8, 1440: 0.9 };

// A slide: which one, how long it was held, how you got on and how you left. A short rail done well still pays.
const SLIDE = { '50-50': 0.24, bonk: 0.24, 'nose bonk': 0.36, 'tail bonk': 0.36, wallride: 0.46, 'nose press': 0.46, 'tail press': 0.46, boardslide: 0.50, lipslide: 0.60, noseslide: 0.58, tailslide: 0.62 };
function scoreRail(t) {
  const r = t.rail, base = SLIDE[r.name] ?? SLIDE[r.name.split(' ').pop()] ?? 0.4, held = 0.62 + 0.38 * c01(r.len / 14), landing = c01(1 - t.headErr / 45) * 0.6 + (1 - c01(t.impact / 13)) * 0.4;
  const extra = 0.09 * Math.min(3, Math.max(0, r.on - 90) / 90) + 0.10 * Math.min(3, Math.max(0, r.out - 90) / 90) + 0.16 * ((r.flips || 0) + (t.flips || 0)) + (t.grab ? 0.10 * c01(t.grabHold / 0.4) : 0) + (r.grab ? 0.08 : 0) + 0.10 * Math.min(2, r.swaps) + (t.switchIn ? 0.05 : 0) + 0.08 * c01((r.gap - 0.6) / 1.2) + (r.type === 'log' ? 0.05 : 0);
  t.parts = { grab: t.grab ? c01(t.grabHold / 0.6) : 0, landing, size: c01(r.len / 14), control: c01(1 - 0.25 * t.reversals), spin: c01(extra) };
  t.score = 100 * (t.landing === 'clean' ? 1 : t.landing === 'sketchy' ? 0.5 : 0) * c01((base * held * c01(0.3 + r.time / 0.3) + extra) * (0.8 + 0.2 * landing)); return t;
}

// On the snow: a butter is worth how far round it went and how long it was held, a hand drag how long the hand stayed down. Smaller than anything off a jump.
function scoreSnow(t) {
  const d = t.snow, k = c01(t.speedOut / 11), v = d.kind === 'drag' ? 0.10 + 0.12 * c01((d.time - 0.6) / 1.4) : (d.nose < 0 ? 0.14 : 0.12) + 0.09 * Math.min(4, d.spin / 180) + 0.10 * c01(d.time / 1.4) + (t.switchIn ? 0.04 : 0);
  t.parts = { grab: 0, landing: 1, size: 0, control: k, spin: c01(d.spin / 540) }; t.score = 100 * v * (0.35 + 0.65 * k); return t;
}

export function scoreTrick(t) {
  if (t.rail) return scoreRail(t);
  if (t.snow) return scoreSnow(t);
  const TASTE = [0, CFG.tasteMethod, CFG.tasteIndy, CFG.tasteTail, CFG.tasteNose, CFG.tasteMute, CFG.tasteStale, CFG.tasteJapan, CFG.tasteMelon, CFG.tasteRocket, CFG.tasteCrail, CFG.tasteChicken, CFG.tasteRoast, CFG.tasteSeatbelt, CFG.tasteTruck, CFG.tasteDracula, CFG.tasteNuclear, CFG.tasteShifty];
  const taste = t.combo ? Math.min(1, t.combo.reduce((n, g) => n + TASTE[g], 0) / t.combo.length + 0.04 * (t.combo.length - 1)) : TASTE[t.grab]; // two hands' worth in one air: the time adds up, and a little on top
  const grab = taste * c01((t.combo ? t.comboHold : t.grabHold) / (0.6 * t.airTime)) * (0.6 + 0.4 * c01(t.tweakAvg)) * (t.grabStart <= 0.4 * t.airTime ? 1 : 0.8);
  const landing = c01(1 - t.headErr / 45) * 0.5 + (1 - c01(t.impact / (13 + 0.5 * Math.min(14, Math.max(0, (t.drop || 0) - 4))))) * 0.3 + c01(t.speedOut / 15) * 0.2; // a big drop is allowed to land heavier
  const size = Math.pow(c01(t.airTime / 2.7), 0.8) * 0.7 + c01(t.drop / 12) * 0.3;
  const control = c01(1 - 0.25 * t.reversals - (t.finishedEarly ? 0 : 0.3) - (t.slowedBefore ? 0.3 : 0) - (t.popped === false ? 0.2 : 0));
  const spin = c01((SPIN[t.spin] ?? 0.5) + 0.3 * Math.min(2, t.flips || 0) + (t.switchIn || t.switchOut ? 0.1 : 0) + (t.butter ? 0.15 : 0) + (t.cork ? 0.1 : 0)) * (t.grab ? 1 : t.flips ? 0.8 : 0.5);
  const gate = t.landing === 'clean' ? 1 : t.landing === 'sketchy' ? 0.5 : 0;
  const W = CFG.wGrab + CFG.wLand + CFG.wSize + CFG.wControl + CFG.wSpin;
  const real = 0.3 + 0.7 * c01((t.airTime - CFG.minAir) / (CFG.fullAir - CFG.minAir)); // a hop with a grab is still a hop
  t.parts = { grab, landing, size, control, spin };
  t.score = 100 * gate * (t.late && gate === 1 ? 0.92 : 1) * real * (t.grab || t.spin || t.flips ? 1 : CFG.plainAir) * (CFG.wGrab * grab + CFG.wLand * landing + CFG.wSize * size + CFG.wControl * control + CFG.wSpin * spin) / W;
  return t;
}

// Line and flow only count in full for a rider who did something on the way, and for the part of the face ridden.
// stats: { ground, fast, slow, stops, slashes, bails, down, turned } gathered while riding, times in seconds
export function scoreRun(tricks, stats) {
  const best = tricks.filter((t) => t.score > 0).sort((a, b) => b.score - a.score);
  const top = best.slice(0, 3).reduce((s, t) => s + t.score, 0) / 300;
  const g = Math.max(stats.ground, 0.01), did = best.filter((t) => t.grab || t.spin || t.flips || t.rail || t.snow).length + 0.5 * Math.min(stats.slashes, 3);
  const rode = 0.15 + 0.85 * c01((stats.turned ?? g) / g / CFG.turnShare), earned = (0.25 + 0.75 * Math.min(1, did / 3)) * c01(stats.down) * rode, line = earned * c01(stats.fast / g), flow = earned * c01(1 - stats.slow / g - 0.1 * stats.stops);
  const variety = Math.min(1, new Set(best.slice(0, 5).map((t) => `${t.combo ? t.combo.join('+') : t.grab}|${t.spin}|${t.dir}|${t.flips || 0}${t.rail ? t.rail.name : t.snow ? t.snow.name : ''}`)).size / 4), slash = Math.min(1, stats.slashes / 3);
  const W = CFG.rTricks + CFG.rLine + CFG.rFlow + CFG.rVariety + CFG.rSlash;
  const raw = 100 * (CFG.rTricks * top * (0.5 + 0.5 * c01(stats.down * 2)) * (0.75 + 0.25 * rode) + CFG.rLine * line + CFG.rFlow * flow + CFG.rVariety * variety + CFG.rSlash * slash) / W;
  return { score: Math.max(0, raw - CFG.bailCost * stats.bails), parts: { tricks: top, line, flow, variety, slash }, bails: stats.bails, rode, best: best[0] || null };
}

// Three things that went right and one honest line.
export function verdict(tricks, run) {
  const top = tricks.filter((t) => t.score > 0).sort((a, b) => b.score - a.score).slice(0, 3), avg = (k) => (top.length ? top.reduce((s, t) => s + t.parts[k], 0) / top.length : 0);
  const did = top.some((t) => t.grab || t.spin || t.flips || t.rail || t.snow) ? 1 : 0, good = [
    [avg('grab') * 1.2, 'HELD IT.'], [avg('landing') * did, 'RODE AWAY CLEAN.'], [avg('size') * 1.25 * did, 'WENT BIG.'],
    [run.parts.line, 'STAYED IN THE FALL LINE.'], [run.parts.flow * 0.92, 'NEVER STOPPED MOVING.'], [run.parts.variety * 0.95, 'MIXED IT UP.'], [run.parts.slash * 0.9, 'THREW SOME SNOW.'], [top.filter((t) => t.rail).length * 0.6, 'SLID IT RIGHT.'],
  ].filter((g) => g[0] > 0.35).sort((a, b) => b[0] - a[0]).slice(0, 3).map((g) => g[1]);
  let bad = '';
  if (run.bails) bad = run.bails > 1 ? `WENT DOWN ${run.bails} TIMES.` : 'ONE SLAM IN THERE.';
  else if (!top.length) bad = 'NOTHING OFF THE GROUND.';
  else if (!did) bad = 'NOT ONE GRAB.';
  else if (top.some((t) => t.slowedBefore)) bad = 'SPEED CHECKED BEFORE THE LIP.';
  else if (top.some((t) => !t.grab && !t.rail && !t.snow)) bad = 'HANDS WERE EMPTY.';
  else if (top.some((t) => t.landing === 'sketchy')) bad = 'HAND DOWN ON A LANDING.';
  else if (top.some((t) => !t.rail && !t.snow) && avg('grab') < 0.7) bad = 'HOLD THE GRAB LONGER.';
  else if (run.rode < 0.8) bad = 'NOT MUCH TURNING.';
  else if (run.parts.line < 0.5) bad = 'TOO MANY TURNS ACROSS THE HILL.';
  else if (run.parts.variety < 0.6) bad = 'SAME TRICK TWICE.';
  else if (run.parts.slash === 0) bad = 'NOT ONE SLASH.';
  return { good: good.length ? good : ['DROPPED IN.'], bad };
}
