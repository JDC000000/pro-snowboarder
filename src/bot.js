// Scripted riders: for the tests and for the attract screen.
import { EXACT as Math } from './exact.js';
import { wrap } from './physics.js';
import { shape, railById } from './rails.js';

const blank = () => ({ steer: 0, tuck: 0, brake: 0, crouch: 0, grab: 0, tweak: 0, spin: 0 });
const n = [0, 1, 0];

function steerTo(s, x, z) {
  const want = Math.atan2(x - s.p[0], z - s.p[2]), head = Math.atan2(s.v[0], s.v[2]), e = wrap(want - head);
  return Math.max(-1, Math.min(1, -e * 2.2)); // + yaw is left, + steer is right
}

// Rides the hero line and does the trick planned at each feature.
export function heroBot(tricks = true) {
  const inp = blank(); let i = 0, plan = null, slid = 0, on = null, idea = null, spinOut = 0; // slid: how many rails so far, so each one gets a different trick
  function slideIt(s, terrain) {
    const L = shape(railById(terrain, s.railId)).len, left = (L - s.railU) / Math.max(2, s.railV); if (on !== s.railId) { on = s.railId; idea = !tricks || s.wall ? null : L < 8 ? { spin: slid % 2 ? -1 : 1 } : [{ spin: 1 }, { spin: -1, out: 1 }, { spin: 1, press: -1 }, { out: -1 }, { spin: -1 }][slid % 5]; slid++; }
    if (!idea) return inp; if (idea.spin && s.railT > 0.06 && left > (idea.out ? 0 : 0.2)) inp.spin = idea.spin; if (idea.press && s.railT > 0.3 && left > 0.35) inp[idea.press > 0 ? 'tuck' : 'brake'] = 1;
    if (idea.out && L > 9 && left < 0.55 && left > 0.09) { inp.crouch = 1; inp.brake = 0; if (!idea.spin) inp.spin = left < 0.28 ? idea.out : 0; spinOut = idea.spin || idea.out; } return inp;
  }
  return (s, terrain) => {
    const line = terrain.heroLine, z = s.p[2];
    inp.steer = inp.tuck = inp.brake = inp.crouch = inp.grab = inp.tweak = 0;
    inp.spin = 0; if (!line) return inp;
    if (s.mode === 'rail') return slideIt(s, terrain);
    if (on) on = null; if (s.mode === 'air' && spinOut) { if (s.airT < 0.22) inp.spin = spinOut; else spinOut = 0; return inp; }
    if (s.mode === 'air') {
      if (plan && plan.grab) { // let go in time to land
        const early = s.ttl > 0.22;
        if (early) { inp.grab = plan.grab; inp.tweak = plan.tweak || 0; }
      }
      return inp;
    }
    if (s.mode !== 'ground') return inp;
    while (i < line.length - 1 && z > line[i].z + 1) { i++; plan = null; }
    const w = line[i], d = w.z - z, vz = Math.max(4, s.v[2]), wild = terrain.mountain?.quick && !terrain.mountain.park, pz = z + Math.max(9, Math.min(wild ? 34 : 24, vz * 0.95)); // the line itself, a second ahead
    const px = wild ? terrain.lineX(pz) + (w.x - terrain.lineX(w.z)) * Math.max(0, 1 - d / 40) : d < 11 ? w.x + (terrain.lineX(z + 14) - terrain.lineX(w.z)) : terrain.lineX(pz), Z = wild ? pz : d < 11 ? z + 14 : pz;
    inp.steer = steerTo(s, px, Z);
    if (s.speed > 19 * (terrain.mountain?.quick || 1) && d > 40) inp.brake = 1;
    const p = tricks && w.plan;
    if (p) {
      const eta = d / vz;
      if (p.slash && eta < 0.5 && s.speed > 9) { inp.brake = 1; inp.steer = -1; }
      const crouch = 0.06 + Math.max(0.56 * p.pop, 0.5 * (p.wind || 0) + (p.wind ? 0.15 : 0));
      if (p.pop !== undefined && eta < crouch && eta > 0.05) {
        plan = p; inp.crouch = 1; inp.brake = 0;
        inp.steer = p.wind ? (eta < 0.5 * p.wind + 0.21 ? -p.dir : 0) : inp.steer * 0.3;
      }
    }
    return inp;
  };
}

// A person: sees the way about a second ahead, acts a quarter of a second late, wobbles, turns with keys that are on or off, and jumps near the flags.
// way: a line of terrain.routes to take instead of the main one. help: the game leaning the board toward the line when no key is held (Full steering help).
export function humanBot(rnd, { late = 0.25, wobble = 0.16, tricks = true, help = 0.4, way = null, max = 19 } = {}) {
  const inp = { ...blank(), flip: 0, special: 0 }; let next = 0, wob = 0, was = '', idea = 0, key = 0, off = 0; const wait = [];
  return (s, terrain) => {
    const z = s.p[2], X = (q) => (way && q > way.z0 && q < way.z1 ? way.lineX(q) : terrain.lineX(q)); inp.brake = inp.crouch = inp.grab = inp.tweak = inp.spin = 0;
    if (s.t > next) { next = s.t + 0.5 + rnd() * 0.6; wob = (rnd() - 0.5) * 2 * wobble; off = (rnd() - 0.5) * 0.24; }
    if (s.mode === 'air') { if (was !== 'air') idea = rnd() < 0.7 ? 1 + Math.floor(rnd() * 6) : 0; was = s.mode; inp.steer = 0; const all = s.airT + s.ttl; if (tricks && idea && all > 0.9 && s.airT > 0.2 && s.ttl > 0.38) { inp.grab = idea; inp.tweak = 1; if (idea % 3 === 0 && s.airT < 0.5) inp.spin = 1; } wait.length = 0; return inp; }
    was = s.mode; if (s.mode !== 'ground') { inp.steer = 0; return inp; }
    const Z = z + Math.max(10, s.v[2] * 1.0), e = wrap(Math.atan2(X(Z) - s.p[0], Z - z) + wob - Math.atan2(s.v[0], s.v[2])); wait.push([s.t, Math.abs(e) > 0.13 ? -Math.sign(e) * (Math.abs(e) > 0.34 ? 1 : 0.6) : 0, s.speed > max * (terrain.mountain?.quick || 1)]); while (wait.length > 1 && wait[1][0] <= s.t - late) wait.shift(); key = wait[0][1]; inp.brake = wait[0][2] && !key ? 1 : 0; inp.steer = key; inp.key = key;
    const f = terrain.features.find((q) => /lip|cliff|hip|crevasse/.test(q.type) && q.kind !== 'sidehit' && q.z > z - 1 && Math.abs(X(q.z) - (q.lipX ?? q.x)) < 7), eta = f ? (f.z - z) / Math.max(4, s.v[2]) : 9; if (eta < 0.62 + off && eta > 0.05 + off * 0.4) { inp.crouch = 1; inp.brake = 0; if (key) inp.steer = key * 0.4; }
    if (!inp.steer && !inp.brake && help) { const a = z + 16 + s.speed * 0.7; inp.steer = Math.max(-help, Math.min(help, -1.6 * wrap(Math.atan2(X(a) - s.p[0], a - z) - Math.atan2(s.v[0], s.v[2])))); }
    return inp;
  };
}

// Rides the line, leaves it for one film reel, and carries on down.
export function reelBot(pick, { max = 16 } = {}) {
  const inp = { ...blank(), flip: 0, special: 0, own: 1 };
  return (s, terrain) => {
    inp.steer = inp.brake = inp.crouch = inp.tuck = 0; if (s.mode !== 'ground') return inp;
    const z = s.p[2], via = pick.via || [pick.x, pick.z], left = via[1] - z, on = left < 0 || left > 130; let x = terrain.lineX(z + 16), Z = z + 16; if (!on) { x = via[0]; Z = pick.kind === 'rail' ? Math.min(via[1], Math.max(z + 9, via[1] - 34)) : via[1]; if (Z < z + 9) Z = z + 9; } else if (pick.via && left < 0 && z < pick.z) x = pick.x;
    inp.steer = steerTo(s, x, Z); if (s.speed > max) inp.brake = 1; for (const f of terrain.features) if ((f.type === 'crevasse' || f.creek) && f.z > z && f.z - z < 20) { const eta = (f.z - z) / Math.max(4, s.v[2]); if (eta < 0.55 && eta > 0.02) { inp.crouch = 1; inp.brake = 0; } } if (pick.via && left > 0) { const eta = left / Math.max(4, s.v[2]); if (eta < 0.55 && eta > 0.02) { inp.crouch = 1; inp.brake = 0; } } return inp;
  };
}

// Points it downhill on any mountain. No waypoints.
export function fallLineBot({ pops = true, max = 20 } = {}) {
  const inp = blank(); let hold = 0;
  return (s, terrain) => {
    inp.steer = inp.tuck = inp.brake = inp.crouch = 0;
    if (s.mode !== 'ground') return inp;
    let best = -Infinity, bx = 0; const z = s.p[2] + 24; // steepest clear way down
    for (let a = -4; a <= 4; a++) {
      const x = s.p[0] + a * 5; let v = -terrain.height(x, z) - Math.abs(a) * 0.5 - Math.max(0, Math.abs(x) - 170) * 0.2;
      for (let k = 1; k <= 6; k++) if (terrain.hitTree(s.p[0] + (x - s.p[0]) * k / 6, s.p[1] - 20, s.p[2] + k * 4, 1.5)) v -= 12;
      if (v > best) { best = v; bx = x; }
    }
    inp.steer = steerTo(s, bx, z);
    if (s.speed > max) inp.brake = 1;
    if (pops) {
      const T = 0.45, y = terrain.height(s.p[0] + s.v[0] * T, s.p[2] + s.v[2] * T), dropping = s.p[1] + s.v[1] * T - y > 1.2;
      if ((dropping || hold > 0) && hold < 0.35 && !inp.brake) { inp.crouch = 1; hold += 1 / 120; } else hold = 0;
    }
    return inp;
  };
}
export const stillBot = () => () => blank();
export const leftBot = () => () => ({ ...blank(), steer: -1 });
export const makeBot = (name) => ({ hero: () => heroBot(), heroNoTricks: () => heroBot(false), fallLine: () => fallLineBot(), fallLineNoTricks: () => fallLineBot({ pops: false, max: 14 }), still: stillBot, left: leftBot }[name]());
