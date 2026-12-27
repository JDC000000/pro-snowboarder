// Every tunable number. DEFAULTS never changes; CFG is the live copy the tuning panel edits.
// Units: metres, seconds, radians unless a name says otherwise.
export const DEFAULTS = Object.freeze({
  // riding
  g: 9.81,
  edgeMaxDeg: 60,        // full lean
  edgeRate: 10,          // how quickly the board rolls edge to edge
  edgeRateFast: 7.5,       // same, above 20 m/s
  turnWide: 60,          // turn radius with a hint of edge
  turnIn: 0.55,          // how hard a new turn swings the board in before the edge is over (rad/s)
  turnTight: 8,          // turn radius at full edge
  gripMax: 12,           // most sideways pull an edge can hold (m/s2)
  gripFlat: 2.5,          // sideways slip killed on a flat base (1/s)
  gripEdge: 14,          // extra with a set edge
  carveKeep: 0.85,       // share of slip energy a clean carve gives back
  skidLoss: 3.0,         // slowdown while the edge is overloaded (m/s2)
  fallSeek: 2.5,         // how much a flat board turns to the fall line (1/s)
  mu: 0.045,             // glide friction
  muTrees: 0.06,
  drag: 0.0066,
  dragTuck: 0.0048,
  brake: 10,             // speed check (m/s2)
  brakeTurn: 1.1,        // how much you can redirect in a slide (rad/s)
  legs: 0.3,             // bumps the knees soak up before the board leaves the snow (m)
  compress: 0.02,        // speed lost per m/s pushed into the slope
  // pop and air
  popMin: 0.9,
  popMax: 6.5,           // full pop on flat snow: about 2 m off the ground
  popLip: 5.5,           // full pop off a take-off that throws the rider anyway
  popRail: 4.0,          // full pop with a rail to land on right ahead
  popCharge: 0.55,       // seconds of crouch for full pop
  popLate: 0.25,         // grace after riding off a lip
  popOver: 0.7,          // share of a full charge a jump gives that was held right through the lip
  windWait: 0.15,        // a turn shorter than this while crouched is a correction, not a wind-up (s)
  windTime: 0.5,         // seconds of held turn for a full wind-up
  spinMax: 7.0,          // spin from a full wind-up (rad/s)
  spinAdd: 2.5,          // extra spin from steering in the air (rad/s2)
  spinBrake: 7,          // opening up to stop a spin (rad/s2)
  spinCap: 9,
  spinKey: 6.4,          // spin while Q or E is held (rad/s)
  spinFast: 9.0,         // the same once he has pulled in tight: a spin held on keeps winding up (rad/s)
  spinWait: 0.40, spinRamp: 0.60, // seconds of holding before it starts to, and how long it takes
  twinTap: 0.32,         // two taps of a grab closer than this ask for its cousin (s)
  corkMax: 1.15,         // how far off its axis a held cork tips the rider (rad)
  spot: 9,               // how hard the rider lines up a landing with no key held (0 = off)
  spotTime: 0.4,         // seconds before touch-down the final line-up starts
  planTime: 1.5,         // seconds before touch-down the rider starts timing a spin to land square
  airDrag: 0.005,
  airSteer: 2.6,         // sideways nudge from steering in the air (m/s2)
  magnet: 0.95,          // let go of a spin this close to straight and it lines itself up (rad)
  landGain: 1.6,         // most speed a clean landing on a down slope hands back (m/s)
  carveGive: 0.8,        // speed a full, clean carve gives back when it is let run (m/s)
  pump: 0.012,           // speed gained per m/s of ground pushing up while tucked
  // the pump button
  pumpGive: 1.9,        // speed one perfect pump adds (m/s)
  pumpFlat: 0.44,        // share of it a pump on plain snow gives
  pumpTop: 27,           // no pump adds anything above this speed (m/s)
  pumpRest: 0.85,        // seconds the legs need before the next one counts in full
  // on the snow
  butterSpin: 4.6,       // how fast the board turns in a butter (rad/s)
  butterDrag: 0.7,       // what a butter costs (m/s2)
  pitchFollow: 3,        // board noses down to match the flight path (1/s)
  grabReach: 0.15,
  tweakTime: 0.3,
  // landing
  cleanErrDeg: 20,
  cleanImpact: 12,
  sketchErrDeg: 45,
  sketchImpact: 20,
  landLoss: 0.02,
  sketchKeep: 0.75,
  bailTime: 1.6,
  bailSlow: 8,
  bailSpeed: 3,
  upSpeed: 5.9,          // back on the feet after a fall, already sliding this fast (m/s)
  minAir: 0.35,          // shorter airs are not tricks
  // rails
  railCatch: 0.75,       // how far beside a rail the board still finds it (m)
  railPull: 1.7,         // how far off a jump may be aimed and still be drawn in (m)
  railEase: 0.22,        // seconds to settle onto the line
  // style score weights
  wGrab: 0.30, wLand: 0.25, wSize: 0.20, wControl: 0.15, wSpin: 0.10,
  tasteMethod: 1.0, tasteIndy: 0.80, tasteTail: 0.85, tasteNose: 0.85, tasteMute: 0.88, tasteStale: 0.95, tasteJapan: 0.985, tasteMelon: 0.84, tasteRocket: 0.95, tasteCrail: 0.95,
  tasteChicken: 0.93, tasteRoast: 0.95, tasteSeatbelt: 0.95, tasteTruck: 0.96, tasteDracula: 0.985, tasteNuclear: 0.97, tasteShifty: 0.60,
  rTricks: 0.45, rLine: 0.25, rFlow: 0.15, rVariety: 0.10, rSlash: 0.05, bailCost: 8,
  plainAir: 0.3,         // share of the score a drop with no grab and no spin keeps
  fullAir: 1.2,          // airs shorter than this score less, however good the grab (s)
  turnShare: 0.12,       // share of the ride spent on an edge for full line and flow
  popRest: 0.12,         // legs need this long after a landing before the next pop (s)
  // chase camera
  camBack: 4.7, camUp: 1.25, camStiff: 8, camFov: 50, camFovFast: 64, camRoll: 0.18,
  // film. Measured on the song: 102 BPM, first beat at 0.250 s. Bass is strongest on beats 1, 5, 9...,
  // so every cut sits on an odd beat, one of the two strong beats of the bar.
  bpm: 102, phase: 0.250, downbeat: 1,
});
export const CFG = { ...DEFAULTS };
export const STEP = 1 / 120;
export const GRABS = ['none', 'method', 'indy', 'tail', 'nose', 'mute', 'stalefish', 'japan', 'melon', 'rocket', 'crail', 'chicken salad', 'roast beef', 'seatbelt', 'truck driver', 'bloody dracula', 'nuclear', 'shifty'];
// Tap a grab twice and hold the second time: the hand goes for its harder cousin. Shifty is the one with no hands: the board thrown across and brought back.
export const COUSIN = { 1: 11, 2: 12, 3: 13, 8: 14, 9: 15, 10: 16 }, SHIFTY = 17;
// What the snow is like. Every number is a share of the packed one, so packed is exactly the ride the tests know.
const PACKED = { mu: 1, drag: 1, gripMax: 1, gripFlat: 1, gripEdge: 1, edge: 1, brake: 1, skid: 1, pop: 1, legs: 1, compress: 1, clean: 1, hard: 1, wash: 1, deep: 0.35, turnIn: 1, air: 1 };
export const SNOWS = [
  { id: 'powder', name: 'Deep powder', about: 'Slow, quiet and soft. Land anything', ...PACKED, mu: 1.5, drag: 1.18, gripMax: 0.85, gripFlat: 0.75, gripEdge: 0.6, edge: 0.72, brake: 0.85, skid: 1.25, pop: 0.94, legs: 1.7, compress: 0.5, clean: 1.45, hard: 1.5, wash: 0.5, deep: 1, turnIn: 1.3 },
  { id: 'packed', name: 'Packed', about: 'A bit of everything', ...PACKED },
  { id: 'spring', name: 'Spring slush', about: 'Sticky and forgiving. Carry your speed', ...PACKED, mu: 2.3, drag: 1.06, gripMax: 1.12, gripFlat: 1.5, edge: 0.88, brake: 1.25, skid: 1.4, pop: 0.96, legs: 1.25, compress: 0.8, clean: 1.25, hard: 1.25, wash: 0.7, deep: 0.6 },
  { id: 'ice', name: 'Hard and fast', about: 'Quick, loud and slippery. Land it soft', ...PACKED, mu: 0.45, drag: 0.92, gripMax: 0.66, gripFlat: 0.4, gripEdge: 0.4, edge: 1.15, brake: 0.55, skid: 0.6, pop: 1.04, legs: 0.85, compress: 1.2, clean: 0.76, hard: 0.8, wash: 1.6, deep: 0.05 },
].map(Object.freeze);
export const snowOf = (v) => (v && typeof v === 'object' ? v : SNOWS.find((q) => q.id === v) || SNOWS[v ?? 1] || SNOWS[1]);
// A fast hill (quick in terrain.js: 1.4 is two fifths faster): wax and a hard, rolled surface. Less wind and drag on the snow and in the air, and a landing costs less of the speed. heavy: how much more the snow holds the board back than that, which slows everybody alike; quick alone hardly touches a rider who never brakes.
export const snowAt = (terrain, v) => { const W = snowOf(v), q = terrain?.mountain?.quick; return q ? { ...W, drag: W.drag / (q * q) * (terrain.mountain.heavy || 1), air: W.air / (q * q) * (terrain.mountain.heavy || 1), wash: W.wash * 0.5, compress: W.compress * 0.5, clean: W.clean * 1.15 } : W; };
const KEY = 'video-part-tune';

export function applyTune(obj) {
  for (const k in obj) if (k in DEFAULTS && Number.isFinite(obj[k])) CFG[k] = obj[k];
}
export function loadTune() {
  try { applyTune(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* storage may be blocked */ }
}
export function changedTune() {
  const o = {};
  for (const k in DEFAULTS) if (CFG[k] !== DEFAULTS[k]) o[k] = CFG[k];
  return o;
}
export function saveTune() {
  try { localStorage.setItem(KEY, JSON.stringify(changedTune())); } catch { /* fine */ }
}
export function resetTune() { Object.assign(CFG, DEFAULTS); saveTune(); }
