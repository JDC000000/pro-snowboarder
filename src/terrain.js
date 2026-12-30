// The face: one height grid that feeds both the physics and the mesh. No three.js here.
// Downhill is +z, up is +y. Seen by the rider looking downhill, +x is on the left. A heading is radians from straight down, + to the left.
// Every mountain is one long flowing line: legs that run straight on a heading, joined by wide banked turns. The hill is tilted to the line,
// so the way down is the way the line goes, and every feature is laid along it.
import { EXACT as Math } from './exact.js';
import { mulberry32, makeNoise, hashText } from './rng.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

export const CELL = 1.5; // metres between two points of the net that is both ridden and drawn
const BROAD = 2; // the bare shape of the hill is worked out on every second point and drawn through a curve: it has nothing smaller in it
const FINISH = 1420, LEN = 1500;

// ---- the line ----
// Legs: [z where it ends, heading in degrees]. The turns between are eased over up to 34 m each side.
function pathOf(X) { // X: x at every metre of z. Returns the same questions for any way down
  const n = X.length, T = new Float64Array(n), S = new Float64Array(n), K = new Float64Array(n);
  for (let i = 0; i < n; i++) T[i] = Math.atan((X[Math.min(n - 1, i + 1)] - X[Math.max(0, i - 1)]) / (Math.min(n - 1, i + 1) - Math.max(0, i - 1)));
  for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(1, X[i] - X[i - 1]);
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 5), b = Math.min(n - 1, i + 5); K[i] = (T[b] - T[a]) / (S[b] - S[a]); }
  const of = (A) => (z) => { const g = clamp(z, 0, n - 1.0001), i = g | 0; return A[i] + (A[i + 1] - A[i]) * (g - i); };
  return { x: of(X), head: of(T), arc: of(S), bend: of(K), X, zAt(s) { let a = 0, b = n - 1; while (b - a > 1) { const c = (a + b) >> 1; if (S[c] <= s) a = c; else b = c; } return a + (s - S[a]) / (S[b] - S[a]); } };
}
function trace(legs) {
  const n = LEN + 1, X = new Float64Array(n), head = (z) => { let a = legs[0][1]; for (let i = 0; i < legs.length - 1; i++) { const b = legs[i][0], w = Math.min(34, 0.5 * Math.min(b - (i ? legs[i - 1][0] : -40), legs[i + 1][0] - b)); a += (legs[i + 1][1] - legs[i][1]) * smooth(-w, w, z - b); } return Math.tan(a * DEG); };
  for (let i = 1; i < n; i++) X[i] = X[i - 1] + head(i - 0.5);
  const off = X[FINISH] / (FINISH - 60); for (let i = 0; i < n; i++) X[i] -= off * clamp(i - 40, 0, FINISH - 60); // the finish is always under the start
  return pathOf(X);
}
// The other way at a fork: it carries straight on where the main line turns, and meets it again at the next turn.
function fork(main, q) { const X = main.X.map((x, z) => x + q.side * q.off * smooth(q.z0, q.z0 + 85, z) * (1 - smooth(q.z1 - 85, q.z1, z))); return pathOf(X); }

// ---- what can lie on it ----
// rise: how high the lip stands. run: how long the ramp is. wide: half its width. Everything not named here is worked out in add().
const KIND = {
  lip: { type: 'lip', rise: 2.7, run: 15, wide: 12 }, hip: { type: 'hip', rise: 2.6, run: 15, wide: 13 }, spine: { type: 'lip', rise: 3.6, run: 20, wide: 15 }, windlip: { type: 'lip', rise: 3.1, run: 24, wide: 17 },
  stepup: { type: 'lip', rise: 2.6, run: 15, wide: 11 }, stepdown: { type: 'lip', rise: 1.7, run: 12, wide: 13 }, roadgap: { type: 'lip', rise: 2.4, run: 14, wide: 11 }, catdrop: { type: 'cliff', rise: 0.9, run: 10, wide: 16 },
  cliff: { type: 'cliff', rise: 4.6, run: 28, wide: 20 }, waterfall: { type: 'cliff', rise: 5.4, run: 26, wide: 11 }, roof: { type: 'lip', rise: 2.9, run: 21, wide: 6.5 }, creek: { type: 'lip', rise: 1.8, run: 12, wide: 9, gap: 9, deep: 2.6, creek: true },
  crevasse: { type: 'crevasse', rise: 2.3, run: 15, wide: 48, gap: 9, deep: 20, skew: 0.1 }, table: { type: 'lip', rise: 2, run: 15, wide: 9, table: true }, booter: { type: 'lip', rise: 4.6, run: 21, wide: 12, table: true, big: true },
  roll: { type: 'lip', rise: 0.9, run: 16, wide: 17 }, choke: { type: 'cliff', rise: 3.4, run: 17, wide: 11 }, serac: { type: 'cliff', rise: 4.8, run: 22, wide: 16 }, knife: { type: 'knife', rise: 5, run: 0, wide: 2.8, len: 96, deep: 15 }, icewall: { type: 'icewall', rise: 11, run: 0, wide: 9, len: 74 },
  pillows: { type: 'pillows', rise: 1.6, run: 12, wide: 7, n: 5 }, rollers: { type: 'rollers', rise: 1.35, run: 0, wide: 15, n: 3, step: 24 }, pipe: { type: 'gully', rise: 5, run: 0, wide: 15, len: 120 }, bowl: { type: 'bowl', rise: 8, run: 0, wide: 34, len: 130 }, sidehit: { type: 'windlip', rise: 4.2, run: 34, wide: 14, side: true }, 
  // version 7. sheer: metres of cliff below the lip, in `steps` steps `tread` apart, `band` half as wide as the whole cliff, the hill catching up between `hold` and `out` metres
  drop: { type: 'cliff', rise: 0.7, run: 13, wide: 14, sheer: 7, band: 34, steps: 1, tread: 5, hold: 34, out: 150, kind: 'cliff' }, quarter: { type: 'lip', rise: 5, run: 10.5, wide: 15, deck: 4, gap: 5 }, slabs: { type: 'rock', rise: 0, run: 0, wide: 15, len: 62, sheer: 6 }, chute: { type: 'cliff', rise: 1.6, run: 14, wide: 9, sheer: 5, band: 11, steps: 1, tread: 3, hold: 30, out: 110, kind: 'choke' },
  tunnel: { type: 'tunnel', rise: 0, run: 0, wide: 8, len: 42 }, slalom: { type: 'berms', rise: 0, run: 0, wide: 10, len: 180 },
};
const NAME = { lip: 'Kicker', hip: 'Hip', spine: 'Spine', windlip: 'Wind lip', stepup: 'Step-up', stepdown: 'Step-down', roadgap: 'Road gap', catdrop: 'Cat track drop', cliff: 'Cliff', waterfall: 'Frozen waterfall', roof: 'Roof', creek: 'Creek gap', crevasse: 'Crevasse', table: 'Table', booter: 'Big booter', pillows: 'Pillows', rollers: 'Rollers', pipe: 'Half-pipe gully', bowl: 'Bowl', sidehit: 'Side hit', tunnel: 'Ice tunnel', slalom: 'Banked slalom', roll: 'Blind roll-over', choke: 'Chockstone', serac: 'Ice step', knife: 'Knife edge', icewall: 'Ice wall', quarter: 'Quarter pipe', slabs: 'Rock ride', drop: 'Cliff', chute: 'Chute' };
const G = (pop, grab, tweak = 0) => ({ pop, grab, tweak }), S = (deg, dir, grab) => ({ pop: 1, wind: deg > 180 ? 0.36 : 0.2, spin: deg, dir, grab }), AT = (kind, z, plan, shape) => ({ kind, z, plan, shape });
// Things to slide: [type, shape, z, metres beside the line, length, height]. hero: the scripted rider takes it. way: on which fork, counted from 1
const jib = (type, shape, z, off, len, high, o) => ({ type, shape, z, off, len, high, ...o }), hero = { hero: true };

// The five zones, from the easiest to the hardest. rating: the sign at the top. chaser: who comes after you. crew: the ladies on boards. Every named jump lies on the main way, in this order.
// base: height of the finish. lift: a chairlift, past the line at that place. scenes: [type, where along the line, metres to the left, length].
const L = (kind, z, name, plan, shape) => AT(kind, z, plan, { name, ...shape });
const HILLS = [
  { id: 'x-games', name: 'X Games', short: 'Rails, jumps, quarter pipes, one huge pipe', about: 'Only a snowboard park. Rails, three big jumps, quarter pipes and a superpipe, all under lights', rating: 'blue', park: true, quick: 1.6, gate: 9, chaser: null, seed: 21, kind: 'park', base: 0, mood: 'floodlit', snow: 'packed', slab: null,
    zones: [['Start ramp', 'park', 66, 27], ['Rail section', 'park', 280, 20.5], ['Jump line', 'park', 720, 23.5], ['Quarter pipes', 'park', 845, 21], ['Superpipe', 'pipe', 1024, 20.5], ['Last hit', 'park', 1500, 21]],
    legs: [[60, 0], [300, 6], [720, -5], [845, 8], [1024, -4], [1210, -13], [1400, 8], [1500, 0]], scenes: [['cheer', 386, 15, 14], ['cheer', 386, -15, 14], ['champagne', 1074, 0, 12], ['mushrooms', 1028, 11.2, 16], ['sofa', 1293, 0, 5]],
    items: [L('table', 322, 'Jump One', G(1, 1, 1), { rise: 4.8, run: 26, wide: 12, crisp: true }), L('table', 468, 'Jump Two', S(360, 1, 2), { rise: 5.6, run: 28, wide: 13, crisp: true }), L('table', 615, 'Jump Three', G(1, 1, 1), { rise: 6.6, run: 31, wide: 14, crisp: true }), L('quarter', 768, 'Quarter Pipe', G(0.3, 4), { rise: 5.1, run: 31, arc: 0.5, fall: 10, land: 76, ease: 160 }), L('pipe', 858, 'Superpipe', { slash: 1 }, { len: 158, rise: 6.7, wide: 12, groomed: true }), AT('lip', 1062, G(0.3, 1), { rise: 1.4, run: 12, wide: 8 }), L('quarter', 1158, 'Second Quarter', S(180, 1, 2), { rise: 5.2, run: 29, arc: 0.5, fall: 8, land: 70, ease: 140 }), L('booter', 1282, 'Last Jump', G(1, 1, 1), { rise: 6, run: 27, wide: 14, crisp: true })],
    forks: [{ z0: 86, z1: 306, off: 24, name: 'Tech rails', safe: 'Big rails', items: [], jibs: [jib('rail', 'kink', 176, 0, 18, 0.7), jib('wall', 'flat', 226, 0, 9, 0.9)] }, { z0: 1026, z1: 1262, off: 26, name: 'Rail garden', safe: 'Last quarter', items: [], jibs: [jib('box', 'kink', 1118, 0, 14, 0.5), jib('rail', 'down', 1166, 0, 18, 0.7)] }],
    jibs: [jib('box', 'flat', 92, 0, 11, 0.45, hero), jib('rail', 'flat', 92, 7, 12, 0.5), jib('rail', 'down', 92, -7, 14, 0.6), jib('rail', 'down', 142, 0, 17, 0.6, hero), jib('rail', 'kink', 142, -8, 18, 0.6), jib('rail', 'kink', 194, 0, 18, 0.6, hero), jib('box', 'down', 194, -8, 13, 0.5), jib('rail', 'down', 244, 0, 15, 0.6, hero), jib('box', 'flat', 244, -8, 11, 0.5), jib('rail', 'flat', 1074, 13, 13, 0.6)] },
  { id: 'seymour', name: 'Seymour', short: 'Night laps above the city', about: 'Snow-loaded trees, a mega quarter pipe, and Vancouver switched on below', rating: 'blue', quick: 1.55, gate: 9, chaser: 'crew', seed: 33, kind: 'trees', base: 0, open: [176, 470, 24, 0], mood: 'dusk', snow: 'powder', slab: null,
    zones: [['City view', 'clearing', 270, 23], ['The hemlocks', 'trees', 460, 23], ['Mega quarter', 'park', 600, 23], ['The front face', 'ridge', 830, 27.5], ['Whiskey woods', 'trees', 1050, 24], ['Sunrise', 'clearing', 1500, 21]],
    legs: [[60, 0], [272, 3], [474, -17], [640, 9], [820, -15], [1050, 14], [1325, -12], [1410, 3], [1500, 0]], scenes: [['cheer', 268, 13, 12], ['cheer', 268, -13, 12], ['mushrooms', 676, -11.6, 18], ['champagne', 1126, 0, 12]],
    items: [L('stepdown', 170, 'City Hit', G(1, 1, 1), { rise: 4.3, run: 23, wide: 15, fall: 5 }), AT('pillows', 304, null, { n: 3 }), AT('lip', 392, S(180, 1, 2), { rise: 2.6, run: 18, wide: 11 }), L('quarter', 526, 'the Mega Quarter Pipe', G(0.3, 4), { rise: 6.6, run: 25, arc: 0.62, wide: 18, fall: 9, land: 76, ease: 160 }), L('drop', 712, 'the Front Face', G(1, 1, 1), { sheer: 8, band: 50, rise: 3.5, run: 24, wide: 16, fall: 5 }), L('stepup', 936, 'the Whiskey Jump', S(360, 1, 2), { rise: 4.4, run: 23, wide: 14, fall: 6 }), AT('lip', 1114, G(0.3, 1), { rise: 1.5, run: 13, wide: 9 }), L('booter', 1222, 'Tequila Sunrise', G(1, 1, 1), { rise: 5.6, run: 25, wide: 15 })],
    forks: [{ z0: 262, z1: 512, off: 34, name: 'Old logs', safe: 'Hemlocks', items: [AT('lip', 398, null, { wide: 8, rise: 2.2 })], jibs: [jib('log', 'down', 340, 0, 13, 0.6)] }, { z0: 806, z1: 1106, off: 36, name: 'Last call', safe: 'The woods', items: [AT('stepup', 944, null, { wide: 9 })], jibs: [jib('log', 'down', 1052, 0, 13, 0.6)] }],
    jibs: [jib('log', 'down', 1054, 0, 12, 0.6, hero), jib('box', 'flat', 1350, 0, 11, 0.5, hero)] },
  { id: 'callahan', name: 'Callahan', short: 'Cornices over an empty valley', about: 'A wide blue bowl behind Whistler. Caps, cornices and nobody else', rating: 'black', quick: 1.42, heavy: 2.15, gate: 9, chaser: 'crew', seed: 4, kind: 'freeride', base: 0, mood: 'bluebird', snow: 'powder', slab: 1050,
    zones: [['The cap', 'ridge', 262, 33], ['The cornice', 'bowl', 510, 36], ['Lucky side', 'powder', 860, 30], ['The gap', 'ridge', 1130, 27], ['Valley floor', 'shore', 1500, 21]],
    legs: [[50, 0], [256, -14], [494, 19], [676, -21], [872, 19], [1066, -17], [1390, 9], [1500, 0]], scenes: [['cheer', 606, -13, 12], ['mushrooms', 476, 11.2, 18], ['sofa', 905, 0, 5], ['champagne', 1142, 0, 12]],
    items: [L('drop', 150, 'the Cap', G(0.8, 1, 1), { sheer: 6, band: 30, rise: 3.8, run: 25, wide: 15, ragged: 1.6, cornice: true, fall: 5 }), L('drop', 356, 'the Cornice', G(0.8, 1, 1), { sheer: 11, band: 78, rise: 4.2, run: 33, wide: 21, curl: 1, ragged: 1.2, hold: 46, out: 185, fall: 5 }), AT('hip', 556, S(180, 1, 2), { rise: 3.2, run: 20, fall: 7, land: 76, ease: 160 }), L('windlip', 750, "Lucky's Lip", G(1, 1, 1), { rise: 5, run: 30, fall: 9, land: 78, ease: 160 }), L('roadgap', 948, "Jon's Gap", G(1, 1, 1), { rise: 4, run: 21, wide: 14, fall: 7, land: 66, ease: 140 }), AT('stepdown', 1130, G(0.8, 2), { rise: 2.4, run: 16, wide: 14 }), AT('booter', 1290, G(1, 1, 1), { rise: 5, run: 24, wide: 14 })],
    forks: [{ z0: 254, z1: 510, off: 40, name: 'Shark fin', safe: 'The cornice', items: [AT('cliff', 378, null, { rise: 7, wide: 16 })] }, { z0: 660, z1: 892, off: 40, name: 'Unlucky side', safe: 'Lucky side', items: [AT('cliff', 776, null, { rise: 6, wide: 15 })] }],
    jibs: [jib('log', 'down', 1226, 0, 12, 0.6, hero)] },
  { id: 'peak-chair', name: 'Whistler Peak Chair', short: 'Air Jordan, with the whole chair watching', about: 'The cliffs under the chair. Everyone can see you, and Black Tusk can too', rating: 'double', quick: 1.42, heavy: 2.05, gate: 9, chaser: 'crew', seed: 47, kind: 'freeride', base: 0, mood: 'clearing', snow: 'packed', slab: 1080, lift: { z: 550, off: 17 }, benches: [[56, 114, 23], [117, 153, 28, 3]],
    zones: [['Under the chair', 'cliffs', 330, 41], ['The faces', 'cliffs', 640, 36], ['the Coffin', 'gully', 866, 38], ['The front face', 'cliffs', 1040, 37], ['Frog Hollow', 'gully', 1150, 29], ['The bumps', 'ridge', 1500, 25]],
    legs: [[50, 0], [234, 3], [378, -16], [500, 17], [626, 3], [862, -8], [1052, 12], [1172, -14], [1390, 6], [1500, 0]],
    walls: [[738, 862, 9, 20, 34]], scenes: [['champagne', 672, 0, 12], ['cheer', 592, 15, 12], ['mushrooms', 1166, 11.2, 16], ['sofa', 1384, 12, 5]],
    items: [L('drop', 118, 'Air Jordan', G(0.1, 1, 1), { sheer: 4.5, band: 40, rise: 0.5, run: 12, hold: 400, out: 420, ragged: 0.7 }), AT('drop', 152, G(0.7, 1, 1), { name: 'Air Jordan, second drop', part: true, sheer: 13, band: 58, lay: -12, rise: 0.7, run: 7, steps: 2, tread: 2.5, hold: 100, out: 240, ragged: 1.3, fall: 5 }), L('drop', 280, 'the Waterfall', G(0.8, 3, 1), { sheer: 13, band: 44, steps: 3, tread: 2.8, rise: 1.8, run: 17, icy: 1, ragged: 1.5, hold: 46, out: 170 }), L('drop', 412, "Maury's", G(0.8, 1, 1), { sheer: 9, band: 30, rise: 2.6, run: 20, wide: 15 }), L('stepup', 530, 'Tower 27', S(360, 1, 2), { rise: 3, run: 18 }), L('lip', 650, 'Lone Pine', G(1, 1, 1), { rise: 3.6, run: 21, fall: 8, land: 76, ease: 150 }), L('chute', 768, 'the Coffin', G(0.8, 2), { sheer: 5.5, rise: 2.3, run: 19, wide: 11, band: 13, hold: 70, out: 150, fall: 1.5, land: 70, ease: 150 }), L('slabs', 886, 'the Front Face Rock Ride', null, { len: 56, sheer: 7 }), L('drop', 984, 'El Jefe', G(0.8, 1, 1), { sheer: 11, band: 34, rise: 3, run: 22, hold: 50, out: 160, wide: 15 }), L('pipe', 1088, 'Frog Hollow', null, { len: 70, rise: 5.5 }), L('rollers', 1188, 'the Musical Bump', null, { n: 3, step: 25, rise: 1.0 }), AT('booter', 1300, S(360, -1, 2), { rise: 5, run: 24 })],
    forks: [{ z0: 362, z1: 560, off: 40, name: 'Exhibition', safe: "Maury's way", items: [AT('cliff', 440, null, { rise: 8, wide: 15 })] }, { z0: 904, z1: 1144, off: 40, name: 'Straight down', safe: 'El Jefe', items: [AT('cliff', 1010, null, { rise: 8, wide: 14 })] }], jibs: [] },
  { id: 'backcountry', name: 'Whistler Backcountry', short: 'No lifts, no signs, no one', about: 'Ribs, cliffs and wind lips behind the last chair. The yeti lives here', rating: 'double', quick: 1.38, heavy: 2.15, gate: 9, chaser: 'crew', yeti: true, seed: 11, kind: 'alaska', base: 0, mood: 'sunset', snow: 'powder', slab: 1000,
    zones: [['Hollywood', 'cliffs', 262, 40], ['The perfect field', 'spines', 560, 35], ['The big ones', 'cliffs', 800, 37], ['The forum', 'ridge', 1010, 31], ["Glory's", 'spines', 1160, 29], ['The way home', 'shore', 1500, 21]],
    legs: [[45, 0], [264, -16], [446, 19], [590, -19], [786, 17], [938, -17], [1078, 15], [1240, -15], [1400, 3], [1500, 0]], scenes: [['mushrooms', 268, 11.2, 18], ['cheer', 440, 14, 12], ['champagne', 762, 0, 12], ['mushrooms', 1230, 11.2, 18]],
    items: [L('drop', 142, 'Hollywood Cliffs', G(0.8, 1, 1), { sheer: 12, band: 84, steps: 2, tread: 2.4, rise: 2.4, run: 19, ragged: 1.6, hold: 48, out: 175, wide: 16 }), L('booter', 324, 'the Perfect Jump', S(360, 1, 2), { rise: 6.2, run: 29, wide: 16 }), L('lip', 490, 'the Tickler', G(0.8, 2), { rise: 2, run: 14, wide: 12, fall: 7, land: 72, ease: 150 }), L('drop', 634, 'the Pulverizer', G(1, 1, 1), { sheer: 10, band: 44, rise: 5, run: 27, wide: 16, hold: 60, out: 185, ragged: 0.8, fat: 5.5, cornice: true }), AT('lip', 750, G(0.3, 1), { rise: 1.0, run: 12, wide: 9 }), L('stepdown', 852, 'the Forum Step Down', S(180, 1, 2), { rise: 3.8, run: 21, wide: 15, fall: 3 }), L('windlip', 984, "Glory's Forever", G(1, 1, 1), { rise: 5.2, run: 32, fall: 7, land: 76, ease: 160 }), L('chute', 1128, 'Titty Shoot', G(0.8, 2), { sheer: 8, band: 16, domes: 13, rise: 3.2, run: 21, wide: 12, hold: 62, out: 150, fall: 1.5, land: 62, ease: 150 }), AT('booter', 1290, G(1, 1, 1), { rise: 5, run: 24 })],
    forks: [{ z0: 430, z1: 700, off: 40, name: 'Serac alley', safe: 'The Pulverizer', items: [AT('cliff', 550, null, { rise: 8, wide: 15 })] }, { z0: 772, z1: 1090, off: 38, name: 'Hanging wall', safe: "Glory's", items: [AT('cliff', 900, null, { rise: 7, wide: 15 }), AT('spine', 1010, null, { wide: 10 })] }], jibs: [] },
];
// What is each mountain's own: the way it ends, the thing you remember, and its flags [main, second, how they are cut: 0 feather, 1 pennant, 2 tall banner].
const OWN = { 'x-games': ['truss', 'none', [0xff2f8a, 0x19c8e8, 2]], seymour: ['logs', 'none', [0xff6a1f, 0x7b2ff0, 0]], callahan: ['steps', 'none', [0x12b3ff, 0xfff1d8, 0]], 'peak-chair': ['ribs', 'none', [0xff2a5f, 0xffffff, 1]], backcountry: ['lychgate', 'none', [0x7b2ff0, 0xffa81a, 2]], 'last-light': ['bulbs', 'church', [0xff6414, 0x0d86c9, 0]], 'broken-stairs': ['steps', 'viaduct', [0xffb80a, 0x23282b, 1]], 'the-far-teeth': ['ribs', 'ship', [0xff2f86, 0xffffff, 1]], 'second-shift': ['truss', 'wheel', [0x10c4ea, 0xff3fa0, 2]], 'needle-and-thread': ['logs', 'oldtree', [0xffc21a, 0x7a1f16, 0]], 'the-undertaker': ['lychgate', 'sexton', [0x6a22c8, 0xf2ead8, 2]], lake: ['boats', 'lighthouse', [0xe0203c, 0xf0e2c4, 2]] }; // lake: only days have it
export function ownOf(m) { let o = OWN[m?.id]; if (!o) { const k = { alaska: 'the-far-teeth', park: 'second-shift', trees: 'needle-and-thread' }[m?.kind] || ['last-light', 'broken-stairs', 'lake'][(m?.seed || 0) % 3]; o = OWN[k]; } return { finish: o[0], mark: o[1], flags: o[2] }; }
export const MOUNTAINS = HILLS;
// Names people here give to places on a run that had none: a roll, a ledge, the second hit of a set, a cliff on the harder way. [name, z, way (0 the main one, counted from 1), metres to the left].
// Only the signs read them. They are not in `named`: they pay nothing, count for nothing and are never written down, and the hill is the same with or without them.
export const LABELS = {
  'peak-chair': [['West Bowl', 440, 1], ['the Hopper', 933], ['Cushy Tushy', 1010, 2], ['Frog Hollow Hit', 1107, 2], ['Pleasure Pillow', 1225], ['Pillow Island', 1250], ['Cat Track Gap', 1300]],
  backcountry: [['Musical Bumps', 112], ['the Waterfall', 550, 1], ['Double Trouble', 671], ['the Floater', 704], ['Pitter Patter', 750], ['the Step Down', 842, 2], ["Smack 'em Dack 'em", 900, 2], ['the Trickster', 1010, 2], ['the Decline Gap', 1290]],
};
// The first ride of a new player: big snowy trees, the city lights below.
export const FIRST_RIDE = 'seymour', firstHill = () => HILLS.findIndex((m) => m.id === FIRST_RIDE);
// Older versions saved another mountain: a number in versions 4 and 5, a name in version 6. Each now opens the zone that is most like it; none, or nonsense, gives the first ride.
export const HEIR = { 'second-shift': 'x-games', 'last-light': 'seymour', grouse: 'seymour', 'needle-and-thread': 'seymour', 'broken-stairs': 'callahan', 'the-undertaker': 'peak-chair', 'the-far-teeth': 'backcountry' };
export const movedHill = (was) => { const old = typeof was === 'string' ? was : ['last-light', 'broken-stairs', '', 'the-far-teeth', 'second-shift', 'needle-and-thread'][was], i = HILLS.findIndex((m) => m.id === (HEIR[old] || old)); return i < 0 ? firstHill() : i; };

// How hard a mountain is, from what lies on it: how steep the steepest part is, what must be jumped, how close the trees and the walls stand. The signs hang where the riders of tests/v6-hills.test.mjs fall.
export const RATINGS = ['green', 'blue', 'black', 'double'];
export const hardness = (m) => Math.max(...m.zones.map((q) => q[3])) / 10 + 0.35 * m.items.filter((q) => /cliff|waterfall|choke|serac|drop|chute|slabs/.test(q.kind)).length + 0.25 * m.items.filter((q) => q.kind === 'crevasse').length + (m.kind === 'trees' ? 1.7 : 0) + (m.walls ? 1 : 0);
export const ratingOf = (m) => { if (m.rating && HILLS.includes(m)) return m.rating; const h = hardness(m); return RATINGS[h < 2.6 ? 0 : h < 4.3 ? 1 : h < 7 ? 2 : 3]; };

// One mountain a day, the same for everyone: the date picks the kind, the legs, what lies on them and the name.
const NAMES = { freeride: [['Cold', 'Long', 'Crooked', 'Quiet', 'Borrowed', 'Late', 'Second', 'Hollow'], ['Shoulder', 'Staircase', 'Letter', 'Morning', 'Ladder', 'Wing', 'Goodbye', 'Signal']], alaska: [['Iron', 'Blind', 'Hanging', 'Paper', 'Salt', 'Thunder', 'Glass', 'Widow'], ['Choir', 'Organ', 'Teeth', 'Curtain', 'Harbour', 'Spire', 'Antlers', 'Ribs']], park: [['Overtime', 'Payday', 'Lunch Break', 'Last Chair', 'Loading Dock', 'Side Door', 'Back Lot', 'Corner Shop'], ['Laps', 'Line', 'Session', 'Special', 'Shuffle', 'Rotation', 'Club', 'Yard']], trees: [['Hush', 'Owl', 'Lantern', 'Moss', 'Splinter', 'Whisper', 'Fox', 'Timber'], ['Alley', 'Maze', 'Hollow', 'Crossing', 'Corridor', 'Woods', 'Trail', 'Hall']] };
const SAY = { freeride: 'Big linked turns, wind lips and cliffs', alaska: 'Spines, and holes to clear', park: 'Tables that grow, a pipe and a plaza', trees: 'One flowing way through old forest' };
const DAY = { // what each leg may hold: an air to open it, and something else to close it. Zones: [name, kind, open, close]
  freeride: { pitch: [35, 34, 29, 27, 23, 20], zones: [['Top ridge', 'spines', ['spine', 'windlip', 'lip'], ['rollers', 'lip']], ['Benches', 'cliffs', ['cliff', 'stepdown'], ['spine', 'hip']], ['The gully', 'gully', ['waterfall', 'stepup'], ['pipe', 'bowl']], ['Glade', 'trees', ['hip', 'creek', 'stepup'], ['pillows', 'log']], ['Cat road', 'road', ['roadgap', 'windlip'], ['catdrop', 'spine']], ['Village', 'village', ['roof', 'stepdown'], ['booter']]] },
  alaska: { pitch: [44, 42, 37, 32, 26, 20], zones: [['The ribs', 'spines', ['crevasse'], ['spine', 'stepdown']], ['Glacier', 'glacier', ['crevasse'], ['cliff', 'stepdown']], ['Broken ice', 'glacier', ['crevasse'], ['tunnel', 'spine']], ['Ice gully', 'gully', ['waterfall', 'cliff'], ['pipe']], ['Moraine', 'ridge', ['crevasse', 'stepup'], ['windlip', 'spine']], ['Fjord', 'shore', ['stepdown', 'stepup'], ['booter']]] },
  park: { pitch: [17, 17.4, 17, 17, 15.5, 15], zones: [['Warm-up', 'park', ['box'], ['rail']], ['Jump line', 'park', ['table'], ['table']], ['Pipe', 'pipe', ['hip', 'table'], ['pipe']], ['Rail garden', 'park', ['rail', 'box'], ['stepup', 'table']], ['Plaza', 'village', ['roof', 'hip'], ['rail', 'rollers']], ['Last hit', 'park', ['box', 'rail'], ['booter']]] },
  trees: { pitch: [26, 25, 25, 25, 23, 20], zones: [['Old growth', 'trees', ['lip', 'windlip'], ['log', 'pillows']], ['The creek', 'creek', ['creek'], ['log', 'pillows']], ['Pillow field', 'pillows', ['stepup', 'hip'], ['pillows']], ['Log yard', 'trees', ['stepdown', 'waterfall'], ['log']], ['Saplings', 'trees', ['hip', 'lip'], ['pillows', 'log']], ['Clearing', 'clearing', ['stepdown', 'stepup'], ['booter']]] },
};
export function dailyMountain(day, again = 0) { // again: the caller rides it first, and asks for another if the scripted rider falls
  const seed = hashText(`day ${day}${again || ''}`), rnd = mulberry32(seed), of = (a) => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))], r = (a, b) => a + (b - a) * rnd(), kind = of(['freeride', 'alaska', 'park', 'trees']), P = DAY[kind], soft = { park: 0.68, alaska: 0.8 }[kind] || 1;
  const grab = () => 1 + Math.floor(rnd() * 4), trick = () => (rnd() < 0.4 ? S(rnd() < 0.3 ? 360 : 180, rnd() < 0.5 ? 1 : -1, grab()) : G(1, grab(), 1)), side = rnd() < 0.5 ? 1 : -1, legs = [[48, 0]], zones = [], items = [], jibs = [], forks = []; let was = '', z = 48, tables = 0;
  const ends = [r(240, 256), r(452, 468), r(666, 684), r(884, 902), r(1112, 1130), 1400], one = (list) => { const l = list.filter((k) => k !== was); return was = of(l.length ? l : list); };
  const put = (k, at) => { if (/^(log|rail|box)$/.test(k)) { jibs.push(jib(k, k === 'log' ? 'down' : of(['flat', 'down', 'kink']), at, 0, Math.round(r(10, 15)), r(0.5, 0.6), hero)); return; }
    const shape = k === 'crevasse' ? { side: rnd() < 0.5 ? 1 : -1, gap: items.length ? of([7, 7.5, 8]) : 6.9, wide: r(46, 62), rise: 2.7 } : k === 'cliff' ? { rise: r(4.4, 5.8) } : k === 'table' ? { rise: 1.5 + 0.6 * tables++, run: tables > 2 ? 18 : 15 } : k === 'pipe' ? { len: 84 } : k === 'bowl' ? { len: 90, rise: 6 } : k === 'rollers' ? { n: 2 } : kind === 'trees' ? { wide: 8, ...(k === 'lip' || k === 'hip' ? { rise: 2.2 } : k === 'waterfall' ? { rise: 4.4 } : {}) } : {}; // the forest leaves less room
    items.push(AT(k, at, k === 'pipe' ? { slash: 1 } : /pillows|rollers|bowl|tunnel/.test(k) ? null : /cliff|waterfall/.test(k) ? G(0.3, grab(), 1) : k === 'crevasse' ? G(0.8, grab(), 1) : k === 'catdrop' || k === 'roof' ? G(0.7, grab()) : trick(), shape)); };
  P.zones.forEach(([name, zk, open, close], i) => { const end = ends[i], deg = (i === 5 ? -r(9, 13) : (i === 4 ? r(17, 20) : r(22, 28)) * (i % 2 ? -1 : 1)) * side * soft; legs.push([end, deg]); zones.push([name, zk, i === 5 ? 1500 : end, P.pitch[i] + r(-1, 1)]); put(one(open), z + r(50, 55)); const k = one(close); if (i === 5) { jibs.push(jib(kind === 'trees' ? 'log' : 'box', 'down', z + 122, 0, 11, 0.5, hero)); put(k, 1318); } else put(k, z + r(113, 118) - (/pipe|bowl/.test(k) ? 10 : 0)); z = end; });
  legs.push([1500, 0]); for (const i of rnd() < 0.5 ? [1, 3] : [2, 4]) { const a = ends[i - 1], b = ends[i], k = kind === 'park' ? of(['stepup', 'stepdown']) : of(['cliff', 'stepup', 'windlip']); forks.push({ z0: a - 34, z1: b + 42, off: 37, name: of(['High side', 'Back door', 'Short straw', 'Old way']), safe: 'Easy way', items: [AT(k, a + 78, null, { wide: 8 })], jibs: [jib(kind === 'park' ? 'rail' : 'log', 'down', a + 146, 0, 13, 0.6)] }); }
  const W = NAMES[kind], who = { freeride: ['yeti', 'goblins', null], alaska: ['yeti', null], park: ['goblins', null, null], trees: ['goblins', 'yeti', null] }[kind], chaser = who[hashText(`chaser ${day}`) % who.length]; return { rating: ratingOf({ kind, zones, items }), chaser, id: `daily-${day}`, name: `${of(W[0])} ${of(W[1])}`, about: SAY[kind], daily: day, seed: 100 + seed % 90000, kind, ...{ freeride: { mood: 'sunset', snow: 'powder', slab: 930 }, alaska: { mood: 'bluebird', snow: 'powder', slab: 960 }, park: { mood: 'night', snow: 'packed', slab: null }, trees: { mood: 'storm', snow: 'powder', slab: null } }[kind], zones, legs, items, forks, jibs };
}

function build(t) { // normals, tree lookup and helpers shared by both sources
  const { h, nx, nz, cell, x0 } = t;
  const nrm = new Float32Array(nx * nz * 3);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const l = h[j * nx + Math.max(0, i - 1)], r = h[j * nx + Math.min(nx - 1, i + 1)];
    const u = h[Math.max(0, j - 1) * nx + i], d = h[Math.min(nz - 1, j + 1) * nx + i];
    const wx = (Math.min(nx - 1, i + 1) - Math.max(0, i - 1)) * cell, wz = (Math.min(nz - 1, j + 1) - Math.max(0, j - 1)) * cell;
    const a = -(r - l) / wx, c = -(d - u) / wz, m = 1 / Math.hypot(a, 1, c), k = (j * nx + i) * 3;
    nrm[k] = a * m; nrm[k + 1] = m; nrm[k + 2] = c * m;
  }
  t.normals = nrm;
  const maxI = nx - 1.0001, maxJ = nz - 1.0001;
  t.height = (x, z) => { // exactly the surface of the drawn triangles
    const gx = clamp((x - x0) / cell, 0, maxI), gz = clamp(z / cell, 0, maxJ);
    const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = j * nx + i;
    const b = h[k + 1], c = h[k + nx];
    if (u + v <= 1) { const a = h[k]; return a + (b - a) * u + (c - a) * v; }
    const d = h[k + nx + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  t.face = (x, z, out) => { // the exact triangle underfoot, so lips stay sharp
    const gx = clamp((x - x0) / cell, 0, maxI), gz = clamp(z / cell, 0, maxJ), i = gx | 0, j = gz | 0, k = j * nx + i;
    let X, Z; const b = h[k + 1], c = h[k + nx];
    if (gx - i + gz - j <= 1) { const a = h[k]; X = a - b; Z = a - c; } else { const d = h[k + nx + 1]; X = c - d; Z = b - d; }
    const m = 1 / Math.sqrt(X * X + cell * cell + Z * Z); out[0] = X * m; out[1] = cell * m; out[2] = Z * m; return out;
  };
  t.normal = (x, z, out) => { // smoothed
    const gx = clamp((x - x0) / cell, 0, maxI), gz = clamp(z / cell, 0, maxJ);
    const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = (j * nx + i) * 3, w = nx * 3;
    const a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, d = u * v;
    const X = nrm[k] * a + nrm[k + 3] * b + nrm[k + w] * c + nrm[k + w + 3] * d;
    const Y = nrm[k + 1] * a + nrm[k + 4] * b + nrm[k + w + 1] * c + nrm[k + w + 4] * d;
    const Z = nrm[k + 2] * a + nrm[k + 5] * b + nrm[k + w + 2] * c + nrm[k + w + 5] * d;
    const m = 1 / Math.sqrt(X * X + Y * Y + Z * Z);
    out[0] = X * m; out[1] = Y * m; out[2] = Z * m; return out;
  };
  // trees in a 12 m hash
  const H = 12, cols = Math.ceil((nx * cell) / H) + 1, buckets = new Map();
  for (const tr of [...t.trees, ...(t.solids || [])]) {
    const k = ((tr.z / H) | 0) * cols + (((tr.x - x0) / H) | 0);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(tr);
  }
  t.hitTree = (x, y, z, r) => {
    const ci = ((x - x0) / H) | 0, cj = (z / H) | 0;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const b = buckets.get(j * cols + i);
      if (b) for (let n = 0; n < b.length; n++) {
        const q = b[n], dx = q.x - x, dz = q.z - z, rr = r + 0.4;
        if (dx * dx + dz * dz < rr * rr && y < q.y + q.s * 5) return q;
      }
    }
    return null;
  };
  t.inTrees = (x, z) => { const b = buckets.get(((z / H) | 0) * cols + (((x - x0) / H) | 0)); return !!b && b.length > 1; };
  let sum = 2166136261;
  for (let i = 0; i < h.length; i += 7) sum = Math.imul(sum ^ Math.round(h[i] * 1000), 16777619);
  t.hash = sum >>> 0;
  return t;
}

function plantTrees(t, seed, keepOut, few = 1) {
  const rnd = mulberry32(seed * 7919 + 5), N = makeNoise(seed + 40), out = [], n = [0, 1, 0];
  const probe = build({ ...t, trees: [] });
  let lo = Infinity, hi = -Infinity;
  for (const v of t.h) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let z = 30; z < t.bounds.z1 - 12; z += 7) for (let x = t.bounds.x0 + 8; x < t.bounds.x1 - 8; x += 7) {
    const px = x + (rnd() - 0.5) * 6, pz = z + (rnd() - 0.5) * 6, r = rnd(), s = 0.8 + rnd() * 0.9;
    const y = probe.height(px, pz), e = (y - lo) / (hi - lo);
    if (e > 0.52) continue;
    probe.normal(px, pz, n);
    if (n[1] < Math.cos(38 * DEG)) continue;
    const dens = smooth(0.42, 0.72, N.fbm(px / 85, pz / 120, 3)) * smooth(0.52, 0.3, e) * 0.9 * smooth(0, 70 + 60 * N.noise(z / 60, x > 0 ? 9 : 2), Math.min(px - t.bounds.x0, t.bounds.x1 - px));
    if (r > dens * few || keepOut(px, pz)) continue;
    out.push({ x: px, y: y - 0.3, z: pz, s, r: rnd() * 6.28 });
  }
  const MAX = 1700; if (out.length <= MAX) return out; // thin evenly to stay inside the drawing budget
  return out.filter((_, i) => Math.floor((i + 1) * MAX / out.length) > Math.floor(i * MAX / out.length));
}


// ---- laying things on the snow ----
// Where a point lies against a way down: u metres along it from s0, w metres to its left. Bent with the line; straight for things that lie right across the hill.
const C = { u: 0, w: 0 };
function along(p, x, z, s0) {
  let dx = x - p.x(z), th = p.head(z); const reach = clamp(dx * Math.sin(th) * Math.cos(th), -60, 60), z1 = clamp(z + reach, 0, LEN); dx = x - p.x(z1); const dz = z - z1; th = p.head(z1);
  const s = Math.sin(th), c = Math.cos(th), k = dx * s + dz * c; C.u = p.arc(z1) + k - s0; C.w = dx * c - dz * s; return C;
}
function straight(f, x, z) { const X = x - (f.lipX ?? f.x), Z = z - f.z; C.u = X * f.sin + Z * f.cos; C.w = X * f.cos - Z * f.sin; return C; }
const EDGE = 1; // the ramp runs on a metre past the mark, so on a three metre net the edge is never lost between two points
const ramp = (f, u) => (u <= -f.run ? 0 : u <= EDGE ? f.rise * Math.pow(((u + f.run) / f.run), 2) : f.rise * (1 - clamp((u - EDGE) / 3, 0, 1)));
const fell = (u, deep, far, end) => -deep * smooth(0, far, u) * (1 - smooth(far, end, u)); // the snow falls away into a steeper landing
function add(f, u, w, x, z) { // height a feature adds
  const a = Math.abs(w), W = f.wide, side = 1 - smooth(W * 0.6, W * 1.3, a), soft = 1 - smooth(W * 0.6, W * 1.3 + 9, a);
  if (f.sheer && f.kind !== 'slabs') { const e = u - smooth(3, 10, a) * (1.5 * Math.sin(w * 0.37 + f.z) + 0.9 * Math.sin(w * 0.93 + f.z * 2)) * (f.ragged ?? 1), k = (1 - smooth(f.band * 0.72, f.band * 1.3, Math.abs(w - (f.lay || 0)))) * (1 - 0.30 * smooth(5, 14, a) * (0.5 + 0.5 * Math.sin(w * 0.23 + f.z))); let c = 0; for (let i = 0; i < f.steps; i++) { const s = EDGE + 0.4 + i * (f.tread + smooth(5, 12, a) * 1.6 * Math.sin(w * 0.5 + i * 2.4)); c += smooth(s, s + 2.1, e); } // broken into steps, wandering off the line, as beds of rock do
    const lip = f.curl ? side * f.rise * (u <= -f.run ? 0 : u <= EDGE ? Math.pow(((u + f.run) / f.run), 2.4) / (1 + 0.1) : 1 - clamp((u - EDGE) / 1.6, 0, 1)) + (f.curl === 2 ? 0 : f.rise * 0.8 * k * (1 - side) * (u <= -f.run ? 0 : u <= EDGE ? Math.pow(((u + f.run) / f.run), 2.4) : 1 - clamp((u - EDGE) / 1.6, 0, 1))) : side * ramp(f, u);
    const hills = f.domes ? f.domes * smooth(-34, 6, u) * (1 - smooth(20, 64, u)) * Math.sqrt(Math.max(0, 1 - Math.pow(((a - 21) / 15), 2))) : 0; // two round hills, and the way down between them
    let deep = 0; if (f.fat) { // walls of blown snow either side of the run-in, then a field of fat pillows down both sides of the landing and a few under the flight
      deep = f.fat * smooth(-46, -7, u) * (1 - smooth(-1.5, 2.5, u + 1.5 * Math.sin(w * 0.3))) * smooth(12, 19 + 2 * Math.sin(u * 0.17), a) * (1 - smooth(27, 44, a)); let top = 0;
      for (let i = 0; i < 9; i++) for (let j = -4; j <= 4; j++) { const mid = Math.abs(j) < 2, q = Math.sin(i * 12.9898 + j * 78.233 + 3) * 43758.5453, r1 = q - Math.floor(q), r2 = (r1 * 57.31) % 1; if (mid && (i > 2 || j === 0) || r1 < 0.16) continue; const pu = 11 + i * 8.6 + 4 * r2, pw = j * 7.4 + 4 * (r1 - 0.5) + (i % 2 ? 3.2 : 0), R = (mid ? 3.2 : 3.7) + 2.3 * r2, e = Math.hypot((u - pu) / R, (w - pw) / (R * (0.95 + 0.4 * r1))); if (e < 1.15) top = Math.max(top, (mid ? 1.2 : 1.8 + 2.1 * r1) * (e < 1 ? Math.pow(1 - e * e * 0.98, 0.42) : 0) * (1 - 0.6 * smooth(60, 92, u))); }
      deep += top; }
    return lip + hills + deep - k * f.sheer * c / f.steps * (1 - smooth(f.hold, f.out, u)) + (f.fall ? soft * fell(u - 3, f.fall, f.land ?? 80, f.ease ?? 165) : 0); }
  const down = (v, deep, far, end) => soft * fell(v, f.fall ?? deep, f.land ?? far, f.ease ?? end); // fall, land, ease: a longer landing for a jump that throws further
  switch (f.kind) {
    case 'table': case 'booter': { const s = f.crisp ? 1 - smooth(W * 0.88, W * 1.22, a) : 1 - smooth(W * 0.62, W * 1.35, a); if (u <= EDGE) return s * ramp(f, u); const D = f.rise * 0.9; if (u <= f.gap) return s * D; const low = D - f.long * f.steep, v = u - f.gap; return (v <= f.long ? D - v * f.steep : low * (1 - smooth(0, 70, v - f.long))) * (1 - smooth(W * (f.crisp ? 0.88 : 0.62), W * (f.crisp ? 1.22 : 1.35) + 9 * smooth(0, 24, v), a)); }
    case 'hip': { const s = u + w * 0.6 * f.lean; return side * ramp(f, s) + down(s, 5, 44, 112); } // the take-off runs across, so the landing faces the side
    case 'spine': { const d = u + w * 0.55 * f.lean, up = d <= 0 ? Math.pow(((d + f.run) / f.run), 1.35) : Math.pow((1 - d / (f.run * 0.8)), 1.35); return d < -f.run || d > f.run * 0.8 ? soft * fell(d, 3.6, 50, 110) : side * f.rise * (up || 0) + soft * fell(d, 3.6, 50, 110); } // a rib of snow lying across the way: up one side, down the other
    case 'windlip': { const d = u + 1.8 * Math.sin(w * 0.22 + f.z); return side * f.rise * (d <= -f.run ? 0 : d <= EDGE ? Math.pow(((d + f.run) / f.run), 2.6) : 1 - clamp((d - EDGE) / 4, 0, 1)) + down(d, 6, 56, 125); } // long, wandering, and steep only at the very end
    case 'stepup': return side * (ramp(f, u) - 1.1 * smooth(2, 5, u) * (1 - smooth(8, 12, u))) + soft * (2.2 * smooth(9, 15, u) * (1 - smooth(17, 62, u))) + (f.fall ? soft * fell(u - 16, f.fall, f.land ?? 80, f.ease ?? 165) : 0);
    case 'stepdown': return side * ramp(f, u) + soft * (-4.6 * smooth(1, 5, u) * (1 - smooth(40, 118, u)) - 2.5 * smooth(6, 40, u) * (1 - smooth(40, 118, u))) + (f.fall ? soft * fell(u - 5, f.fall, f.land ?? 80, f.ease ?? 165) : 0);
    case 'roadgap': case 'catdrop': { const deep = f.road, m = f.pitch, hold = 1 - smooth(62, 96, a), cut = u < 3 ? 0 : u < 12 ? -deep + (m - 0.05) * (u - 3) : (-deep + (m - 0.05) * 9) * (1 - smooth(12, 20, u)), below = down(u - 14, 4, 40, 104); return side * ramp(f, u) + hold * cut + (u > 14 ? below : 0); } // a level road cut into the hill
    case 'cliff': case 'waterfall': return side * ramp(f, u) + soft * fell(u, f.kind === 'cliff' ? 5.5 : 7, 62, 140) - side * 1.6 * smooth(1, 4, u) * (1 - smooth(4, 60, u));
    case 'roof': { const s = 1 - smooth(W - 0.5, W + 2.5, a), up = u < -f.run ? 0 : Math.pow(((u + f.run) / f.run), 1.5); return (u <= EDGE ? s * f.rise * 1.14 * up : s * f.rise * 1.14 * (1 - clamp((u - EDGE) / 2.6, 0, 1))) + soft * fell(u, 4, 40, 100); } // snow drifted up the back of a house, and off the eaves
    case 'pillows': { let s = 0; for (let i = 0; i < f.n; i++) s = Math.max(s, f.rise * (1 - smooth(0.25, 1, Math.hypot((w - (i % 2 ? 2.5 : -2.5)) / W, (u - i * 13) / 6.5)))); for (let i = 0; i < f.n; i++) for (const e of [-1, 1]) s = Math.max(s, f.rise * 1.15 * (1 - smooth(0.25, 1, Math.hypot((w - e * (13 + i % 3)) / 5.5, (u - i * 11 - 5) / 5.5)))); return s; }
    case 'rollers': { const L = f.n * f.step; return u < 0 || u > L ? 0 : side * f.rise * (0.5 - 0.5 * Math.cos(u / f.step * 2 * Math.PI)); }
    case 'pipe': { const L = f.len, on = smooth(-14, 14, u) * (1 - smooth(L - 14, L + 16, u)); if (on <= 0) return 0; const wall = a < 4 ? 0 : a < W ? Math.pow(((a - 4) / (W - 4)), 2) : 1 - 0.18 * smooth(W, W + 6, a); return on * (f.rise * wall * (1 - smooth(W + 5, W + 32, a)) - 1.4 * (1 - smooth(W - 5, W + 1, a)) + (f.groomed ? 0 : 0.9 * Math.sin(u * 0.13 + (w > 0 ? 0 : 2)) * smooth(W - 6, W, a) * (1 - smooth(W, W + 16, a)))); }
    case 'bowl': { const L = f.len, r = 1 - smooth(W * 0.35, W * 1.15, a); return r * (-f.rise * smooth(0, L * 0.42, u) * (1 - smooth(L * 0.5, L * 1.25, u))) + 1.1 * (1 - smooth(W * 0.8, W * 1.1, a)) * smooth(-14, 0, u) * (1 - smooth(0, 4, u)); }
    case 'windlip side': case 'sidehit': { const v = w * f.sideOf - 11, on = smooth(-f.run, -f.run * 0.4, u) * (1 - smooth(f.run * 0.5, f.run, u)); return v <= 0 ? 0 : on * f.rise * (v < 11 ? Math.pow((v / 11), 2) : 1 - smooth(11, 30, v)); } // a wall along the side to go up and come back off
    case 'creek': { const s = u - 1.5, ditch = -f.deep * smooth(0, 3, s) * (1 - smooth(f.gap - 3, f.gap + 11, s)) * (1 - smooth(60, 95, a)); return ditch + side * ramp(f, u); }
    case 'crevasse': return (1 - smooth(8, 15, a)) * ramp(f, u) - (1 - smooth(13, 26, a)) * 4.2 * smooth(1, 7, u) * (1 - smooth(34, 104, u)); // straight on, the far side lies lower: the kicker throws even a slow rider across
    case 'roll': return side * ramp(f, u) + down(u, 9.5, 40, 128); // nothing to see from above but the edge of the world
    case 'choke': return side * ramp(f, u) + soft * fell(u, 6.5, 46, 104) - side * 1.8 * smooth(1, 4, u) * (1 - smooth(4, 50, u)); // a boulder wedged from wall to wall, drifted over
    case 'serac': return side * ramp(f, u) + soft * fell(u, 8, 60, 132) - side * 2.2 * smooth(1, 4, u) * (1 - smooth(4, 60, u));
    case 'knife': { const L = f.len, on = smooth(-26, 16, u) * (1 - smooth(L - 12, L + 34, u)), top = f.rise + 0.9 * Math.sin(u * 0.09); return on * (top * (1 - smooth(W, W + 8, a)) - f.deep * smooth(W + 4, W + 26, a) * (1 - smooth(W + 34, W + 74, a))); } // a rib of snow two boards wide, and air on both sides
    case 'icewall': { const L = f.len, on = smooth(-16, 12, u) * (1 - smooth(L - 10, L + 20, u)), v = w * (f.lean || 1); return on * (0.30 * clamp(v, -W, W) + (v > W ? f.rise * smooth(W, W + 11, v) * (1 - smooth(W + 26, W + 60, v)) : v < -W ? -f.rise * 0.9 * smooth(W, W + 15, -v) * (1 - smooth(W + 26, W + 58, -v)) : 0)); } // across the foot of a frozen wall: it leans you toward the drop
    case 'lip': return side * ramp(f, u) + down(u, 5.5, 58, 128);
    case 'quarter': { const s = 1 - smooth(W * 0.86, W * 1.08, a), R = f.run, A = f.arc ?? 0.83, k = clamp((u + R) / (R + EDGE), 0, 1); if (u <= EDGE) return u <= -R ? 0 : s * f.rise * (1 - Math.sqrt(1 - A * k * k)) / (f.arc ? 1 - Math.sqrt(1 - A) : 0.588); return u <= f.deck ? s * f.rise : s * f.rise * (1 - smooth(0, 26, u - f.deck)) + down(u - f.deck, 6, 40, 130); } // a wall that curves up like the inside of a barrel, a deck on top, and a long way down behind
    case 'slabs': { const L = f.len, on = 1 - smooth(W * 1.1, W * 2.2, a), q = clamp(u / L, 0, 1) * 4 + 0.35 * Math.sin(w * 0.31 + f.z), j = Math.floor(q), g = q - j, back = 1 - smooth(L + 10, L + 110, u); return u < 0 ? 0 : -on * f.sheer * back * Math.min(4, j + smooth(0.35, 0.95, g)) / 4 + (u < L ? on * 0.35 * Math.sin(w * 0.9 + j * 2.1) * smooth(5, 9, a) * smooth(0, 8, u) : 0); } // worn slabs of bare rock, one below the other
  } return 0;
}
// Metres inside a crevasse from its nearest rim, or a negative number outside. The rim wanders a little; the ends pinch shut; one place holds a bridge of snow.
function inHole(f, N, x, z) {
  straight(f, x, z); const w = C.w, a = Math.abs(w - f.mid) / f.wide; if (a >= 1) return -1; const s = C.u - f.skew * w - 2.2 * (N.noise(w / 13, f.z) - 0.5) * smooth(6, 16, Math.abs(w)) - 0.9;
  const g = f.gap * (1 + 0.9 * smooth(13, 34, Math.abs(w))) * Math.min(1, 1.9 * Math.sqrt(1 - a) * (0.75 + 0.5 * N.noise(w / 21, f.z + 7)) + 0.6 * (1 - smooth(6, 16, Math.abs(w)))) * smooth(1, 0.9, a) * smooth(4.2, 7, Math.abs(w - f.bridge)); f.last = s; f.open = g; return Math.min(s, g - s);
}
// How fast a straight, plain run comes into every table, and how far it throws you, worked out from the same numbers the rider uses. All along the line, in metres of travel.
function sizeTables(features, main, prof, quick = 1, heavy = 1) {
  const TG = 9.81, base = (s) => prof(main.zAt(s)), done = features.filter((f) => !f.way && !f.side && !f.table && f.type !== 'crevasse' && f.kind !== 'creek'), H = (s) => { let y = base(s); for (const q of done) if (s > q.s - 40 && s < q.s + (quick > 1 ? 230 : 190)) y += add(q, s - q.s, 0, 0, 0); return y; }, slope = (s) => H(s) - H(s + 1); let v = 3, s = 8;
  for (const f of features.filter((q) => q.table).sort((a, b) => a.z - b.z)) {
    for (; s < f.s; s++) { const m = slope(s), c = 1 / Math.hypot(1, m), up = s > f.s - f.run ? f.rise * 2 * (s - f.s + f.run) / f.run / f.run : 0; v = Math.min(20 * quick, Math.sqrt(Math.max(25, v * v + 2 / c * (TG * ((m - up) * c - 0.05 * c) - 0.0075 * heavy / quick / quick * v * v)))); }
    const m = (base(f.s + 4) - base(f.s + 14)) / 10, k = 2 * f.rise / f.run * 0.94 - m, n = 1 / Math.hypot(1, k);
    const slow = quick > 1 ? 0.7 : 0.93, fly = (pop, floor) => { const w = v * (pop ? 1 : slow); let vx = w * n - pop * k * n, vy = w * n * k + pop * n, X = 0, Y = f.rise; while (Y > floor(X) && X < 90 * quick) { X += vx * 0.02; vy -= TG * 0.02; if (quick > 1) { const k = 0.005 * heavy / quick / quick * Math.hypot(vx, vy) * 0.02; vx -= vx * k; vy -= vy * k; } Y += vy * 0.02; } return X; }, deck = (X) => f.rise * 0.9 - m * X;
    f.speed = v; f.gap = CELL * Math.max(2, Math.floor((fly(0, deck) - 1.4) / CELL)); f.steep = Math.max(0.08, Math.tan(Math.min(30, 21 + f.gap * 0.45) * DEG) - m);
    f.far = fly(4, (X) => (X < f.gap ? deck(X) : deck(X) - (X - f.gap) * f.steep)); f.long = CELL * Math.ceil((f.far - f.gap + 5) / CELL); f.sweet = (fly(0, (X) => (X < f.gap ? deck(X) : deck(X) - (X - f.gap) * f.steep)) + f.far) / 2;
    v *= 0.94; s = f.sweet + f.s; done.push(f);
  }
}
const lengthOf = (f) => (f.kind === 'rollers' ? f.n * f.step : f.kind === 'pillows' ? f.n * 13 : f.len || (f.gap ? f.gap + 6 : 14));

export function makeTerrain(seed = 1, mountain = HILLS[firstHill()]) {
  const { kind } = mountain, cell = CELL, nx = Math.round(519 / cell) + 1, nz = LEN / cell + 1, x0 = -260, h = new Float32Array(nx * nz), N = makeNoise(seed), main = trace(mountain.legs), lineX = main.x;
  const zones = mountain.zones.map(([name, zk, z1, pitch], i, a) => ({ name, kind: zk, z0: i ? a[i - 1][2] : 0, z1, z: z1, pitch }));
  const forks = mountain.forks.map((q) => { const before = main.head(q.z0 - 10), side = q.off < 0 ? -(Math.sign(before) || 1) : Math.sign(before) || 1, f = { ...q, side, off: Math.abs(q.off) }; f.path = fork(main, f); return f; }), ways = [main, ...forks.map((q) => q.path)];
  const prof = new Float64Array(nz); { const pitch = (z) => { let p = 16 + (zones[0].pitch - 16) * smooth(0, 46, z); for (let i = 1; i < zones.length; i++) p += (zones[i].pitch - zones[i - 1].pitch) * smooth(-34, 34, z - zones[i - 1].z1); for (const [a, b, deg, soft = 10] of mountain.benches || []) p += (deg - p) * smooth(a - soft, a + soft, z) * (1 - smooth(b - 5, b + 5, z)); return p + (8 - p) * smooth(1376, 1440, z); }; // benches: a stretch that lies flatter or steeper than its zone
    for (let j = 1; j < nz; j++) prof[j] = prof[j - 1] - Math.tan(pitch((j - 0.5) * cell) * DEG) * cell; const lift = (mountain.base ?? (kind === 'park' ? 230 : 0)) - prof[nz - 1]; for (let j = 0; j < nz; j++) prof[j] += lift; }
  const fall = (z) => { const g = clamp(z / cell, 0, nz - 1.0001), j = g | 0; return prof[j] + (prof[j + 1] - prof[j]) * (g - j); };
  // the features, each with where it is, which way it points and where it sends you
  const features = [], count = {}, lay = (q, way) => { const p = ways[way], k = q.shape || {}, b = KIND[q.kind], yaw = p.head(q.z), f = { ...b, ...k, kind: b.kind || q.kind, title: k.name || NAME[q.kind], called: !!k.name && !k.part && k.name !== 'bergschrund', name: k.name || `${q.kind}-${count[q.kind] = (count[q.kind] || 0) + 1}`, x: p.x(q.z), z: q.z, s: p.arc(q.z), yaw, sin: Math.sin(yaw), cos: Math.cos(yaw), way, exit: p.head(Math.min(LEN, q.z + 34)), plan: q.plan || {}, lean: p.head(Math.min(LEN, q.z + 170)) > yaw ? -1 : 1 }; // lean: a hip or a rib throws you toward the next turn
    if (way) { f.side = true; f.route = forks[way - 1].name; } if (q.kind === 'sidehit') { f.sideOf = k.side || 1; f.x += f.cos * f.sideOf * 18; f.along = p.x(q.z); }
    if (/roadgap|catdrop/.test(q.kind)) { f.pitch = (fall(q.z) - fall(q.z + 10 * f.cos)) / 10; f.road = q.kind === 'roadgap' ? 3 : 2.6; }
    if (q.kind === 'crevasse') { f.mid = (k.side || 1) * (f.wide - 21); f.side = undefined; f.bridge = -(k.side || 1) * 12.5; f.lipX = f.x; f.x += f.cos * f.mid; } f.reach = lengthOf(f); features.push(f); };
  mountain.items.forEach((q) => lay(q, 0)); forks.forEach((q, i) => q.items.forEach((o) => lay(o, i + 1))); features.sort((a, b) => a.z - b.z); sizeTables(features, main, fall, mountain.quick, mountain.heavy);
  const jumps = features.filter((f) => /lip|cliff|hip|crevasse/.test(f.type) && f.kind !== 'sidehit'), course = features.filter((f) => !f.way && f.kind !== 'sidehit'); course.forEach((f, i) => { const q = course[i + 1] || { x: lineX(FINISH), z: FINISH }; f.next = { x: q.lipX ?? q.x, z: q.z }; });
  const near = (x, z) => { let d = Math.abs(x - lineX(z)); for (const q of forks) if (z > q.z0 && z < q.z1) d = Math.min(d, Math.abs(x - q.path.x(z)) + 3); return d; }; // metres to the nearest way down
  const at = SHAPES[mountain.face || kind](null, N, seed, lineX, near), rock = mountain.walls ? crags(mountain.walls, N, main, near) : null, row = (j, fn) => { for (let i = 0; i < nx; i++) fn(j * nx + i, x0 + i * cell); }, calm = kind === 'park' ? 0 : 0.8, zoneOf = (z) => zones.find((q) => z <= q.z1) || zones[zones.length - 1];
  const bare = features.filter((f) => f.type === 'rock' || f.bare), stony = new Uint8Array(rock || bare.length ? nx * nz : 0); let far = new Float32Array(nx * nz), B = broad(at, nx, nz, x0, cell); for (let j = 0; j < nz; j++) row(j, (k, x) => { far[k] = near(x, j * cell); });
  for (let j = 0; j < nz; j++) { const z = j * cell, hx = lineX(z), th = main.head(z), tilt = Math.sin(th) * Math.cos(th), bend = main.bend(z), out = -Math.sign(bend), bank = Math.min(1.5, Math.abs(bend) / 0.013) * smooth(30, 80, z) * (1 - smooth(1370, 1420, z)), here = calm ? jumps.filter((f) => z > f.z - f.run - 48 && z < f.z + (f.gap || 0) + 75) : [], mid = here.length ? at(hx, z) : 0;
    row(j, (k, x) => { const dx = x - hx, d = Math.abs(dx), q = dx * Math.cos(th) * out; let y = B[k], m = 0;
      for (const f of here) m = Math.max(m, (1 - smooth(14, 32, Math.abs(x - ways[f.way].x(z)))) * smooth(f.z - f.run - 48, f.z - f.run, z) * (1 - smooth(f.z + (f.gap || 0) + 26, f.z + (f.gap || 0) + 70, z))); if (m) y += (mid - y) * m * calm; // take-offs and landings are smoother than the ground round them
      y += fall(z + dx * tilt * (1 - smooth(46, 120, d))); // the hill leans the way the line goes
      if (bank > 0 && q > 4) y += bank * (q < 19 ? 4.4 * Math.pow(((q - 4) / 15), 2) : 4.4 * (1 - smooth(19, 52, q))); // and stands up on the outside of every turn
      for (const f of forks) if (z > f.z0 && z < f.z1) { const g = f.path.x(z) - hx, u = Math.abs(g) > 16 ? 1 - Math.abs(dx / g - 0.5) * 2 : 0; if (u > 0) y += 3.4 * smooth(0.15, 0.95, u) * smooth(16, 32, Math.abs(g)); } // a back of snow between the two ways
      if (rock) { const c = rock(x, z); y += c; if (c > 3) stony[k] = 1; }
      h[k] = y; }); }
  const drain = (drop, skip) => { for (let j = 1; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (skip && skip[k]) continue; const u = k - nx - i, m = Math.max(h[u + Math.max(0, i - 1)], h[u + i], h[u + Math.min(nx - 1, i + 1)]) - drop; if (h[k] > m) h[k] = m; } }; drain(cell / 15); // no pits
  const busy = new Uint8Array(nx * nz), groom = new Float32Array(nx * nz), ice = new Float32Array(nx * nz);
  for (const f of features) { const p = ways[f.way], flat = /crevasse|creek|roadgap|catdrop/.test(f.kind), L = lengthOf(f), wide = flat ? 100 : Math.max(f.wide * 1.3 + 12, 40, (f.band || 0) * 1.3 + Math.abs(f.lay || 0) + 2, f.domes ? 44 : 0), road = /roadgap|catdrop/.test(f.kind), hold = /knife|icewall|pipe|bowl|rollers|pillows|creek|roadgap|catdrop|stepup|sidehit|table|booter|quarter|slabs/.test(f.kind); let run = Math.max(f.run, 16) + 8, end = /pipe|bowl|knife|icewall/.test(f.kind) ? L * 1.3 + 20 : Math.max(150, f.out || 0, f.ease || 0, mountain.quick && f.table ? f.gap + f.long + 72 : 0, f.type === 'rock' ? L + 110 : 0); const j0 = Math.max(1, Math.floor((f.z - run - wide * 0.55) / cell)), j1 = Math.min(nz, Math.ceil((f.z + end + wide * 0.4) / cell));
    for (let j = j0; j < j1; j++) row(j, (k, x) => { const z = j * cell; if (Math.abs(x - p.x(z)) > wide * 1.4 + 20) return; if (flat) straight(f, x, z); else along(p, x, z, f.s); const u = C.u, w = C.w; if (u < -run || u > end || Math.abs(w) > wide) return; h[k] += add(f, u, w, x, z); if (f.type === 'rock' && u > 2 && u < L && Math.abs(w) < f.wide * 1.8 + 3 * Math.sin(u * 0.4) && (Math.abs(w) > 3 || Math.sin(u * 0.55 + w * 0.5) > -0.2)) stony[k] = 1;
      if (u > -f.run - 6 && u < (hold ? L + 12 : 14) && Math.abs(w) < Math.max(f.wide * 1.3, 12) + 6 || road && u > 0 && u < 22) busy[k] = 1;
      if (road && u > 2.5 && u < 13) groom[k] = Math.max(groom[k], 1 - smooth(60, 90, Math.abs(w))); if (f.groomed) groom[k] = 1; if (f.kind === 'waterfall' && u > 0 && u < 8) ice[k] = Math.max(ice[k], (1 - smooth(f.wide, f.wide * 1.4, Math.abs(w))) * smooth(0, 2, u) * smooth(8, 5, u)); if (f.kind === 'serac' && u > 0 && u < 9) ice[k] = Math.max(ice[k], (1 - smooth(f.wide, f.wide * 1.5, Math.abs(w))) * smooth(0, 2, u) * smooth(9, 5, u)); if (f.kind === 'icewall' && u > -8 && u < L + 8) { const v = w * (f.lean || 1); ice[k] = Math.max(ice[k], (v > f.wide - 1 ? 1 : 0.3 * smooth(-f.wide, 0, v)) * smooth(-8, 4, u) * smooth(L + 8, L - 4, u) * (1 - smooth(f.wide + 24, f.wide + 34, v))); }
      if (f.kind === 'tunnel' && u > -4 && u < L + 4) ice[k] = Math.max(ice[k], 0.7 * smooth(3, 7, Math.abs(w)) * (1 - smooth(10, 15, Math.abs(w)))); }); }
  if (kind !== 'park') drain(cell / 12, busy); // and no hollow below a landing that holds you
  for (let n = 0; n < 3; n++) { const b = h.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, w = busy[k] || stony[k] ? 0 : smooth(17, 27, far[k]); if (w > 0) h[k] += w * ((4 * b[k] + 2 * (b[k - 1] + b[k + 1] + b[k - nx] + b[k + nx]) + b[k - nx - 1] + b[k - nx + 1] + b[k + nx - 1] + b[k + nx + 1]) / 16 - b[k]); } } // beside the way the ridges are worn round, so no edge shows the grid
  const fangs = []; for (const [z0, z1, every, off] of mountain.teeth || []) for (let z = z0, i = 0; z <= z1; z += every, i++) { const p = main, th = p.head(z), w = (i % 2 ? -1 : 1) * (off + 1.2 * N.noise(z, 5)), x = p.x(z) + w * Math.cos(th), Z = z - w * Math.sin(th), up = 5.5 + 3 * N.noise(z, 9); if (near(x, Z) < 3.6) continue; fangs.push({ x, z: Z, up: up * 0.8, wide: 1.5 + 0.7 * N.noise(z, 13), turn: th + 1.2 * (N.noise(z, 17) - 0.5), lean: 0.5 * (N.noise(z, 21) - 0.5) }); }
  const read = (H) => (x, z) => { const gx = clamp((x - x0) / cell, 0, nx - 1.0001), gz = clamp(z / cell, 0, nz - 1.0001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = j * nx + i; return u + v <= 1 ? H[k] + (H[k + 1] - H[k]) * u + (H[k + nx] - H[k]) * v : H[k + nx + 1] + (H[k + nx] - H[k + nx + 1]) * (1 - u) + (H[k + 1] - H[k + nx + 1]) * (1 - v); };
  const jibs = [...mountain.jibs.map((q) => ({ ...q, way: q.way || 0 })), ...(mountain.scenes || []).flatMap(([type, z, w = 0, len = 14], i) => (type === 'mushrooms' ? [{ ...jib('log', 'down', z, w, len, 0.8), way: 0, scene: i }] : [])), // the log that lies on giant mushrooms is a rail like any other
    ...forks.flatMap((q, i) => (q.jibs || []).map((o) => ({ ...o, way: i + 1 })))].sort((a, b) => a.z - b.z), rails = layRails(jibs, ways, h, read(h), nx, nz, x0, cell), rim = kind === 'alaska' ? h.slice() : h, holes = features.filter((f) => f.type === 'crevasse');
  if (kind === 'alaska') { const rnd = mulberry32(seed * 31 + 7); // seracs: leaning blocks of old ice beside the holes, never on the line
    for (const f of holes.slice(1)) for (let n = 0; n < 9; n++) { const s = n % 2 ? 1 : -1, z = f.z + (rnd() - 0.35) * 70, x = lineX(z) + s * (46 + rnd() * 70), w = 4 + rnd() * 6, l = 4 + rnd() * 5, up = 4 + rnd() * 7, turn = rnd() * 1.2 - 0.6, co = Math.cos(turn), si = Math.sin(turn); if (near(x, z) < 22) continue;
      for (let j = Math.max(1, ((z - 24) / cell) | 0); j < (z + 24) / cell; j++) row(j, (k, px) => { const a = (px - x) * co + (j * cell - z) * si, b = (j * cell - z) * co - (px - x) * si, q = (1 - smooth(w - 1.5, w + 2, Math.abs(a))) * (1 - smooth(l - 1.5, l + 2, Math.abs(b))); if (q > 0) { h[k] += up * q * (0.8 + 0.35 * b / l + 0.15 * a / w); ice[k] = Math.max(ice[k], q); } }); }
    for (const [z0, z1, n] of mountain.seracs || []) for (let i = 0; i < n; i++) { // a field of standing ice, leaning over the way from both sides
      const z = z0 + (z1 - z0) * (i + rnd()) / n, x = lineX(z) + (i % 2 ? 1 : -1) * (17 + rnd() * rnd() * 95), w = 3.5 + rnd() * 5, l = 3.5 + rnd() * 4.5, up = 9 + rnd() * 13, turn = rnd() * 1.6 - 0.8, co = Math.cos(turn), si = Math.sin(turn), a0 = rnd() - 0.5, foot = Math.hypot(w, l) + 5; if (near(x, z) < foot + 3) continue;
      for (let j = Math.max(1, ((z - 20) / cell) | 0); j < (z + 20) / cell; j++) row(j, (k, px) => { const a = (px - x) * co + (j * cell - z) * si, b = (j * cell - z) * co - (px - x) * si, q = (1 - smooth(w - 1, w + 1.6, Math.abs(a))) * (1 - smooth(l - 1, l + 1.6, Math.abs(b))); if (q > 0) { h[k] += up * q * (0.8 + 0.35 * b / l + 0.3 * a0 * a / w); ice[k] = Math.max(ice[k], q); } }); }
    for (const f of holes) for (let j = Math.max(1, ((f.z - 80) / cell) | 0); j < Math.min(nz, (f.z + f.gap * 2 + 110) / cell); j++) row(j, (k, x) => { // beside the line the snow sags toward the hole and the far lip stands proud: you see into it from up the hill
      inHole(f, N, x, j * cell); const a = Math.abs(C.w - f.mid) / f.wide, off = smooth(17, 27, Math.abs(C.w)) * smooth(1, 0.8, a); if (off <= 0 || a >= 1) return; const s = f.last, g = Math.max(1, f.open); h[k] += off * (s < 0 ? -6.5 * smooth(-24, -1, s) : s > g ? 4.6 * (1 - smooth(0, 40, s - g)) : -6.5 + 11.1 * s / g); });
    rim.set(h);
    for (const f of holes) for (let j = Math.max(1, ((f.z - 60) / cell) | 0); j < Math.min(nz, (f.z + f.gap * 2 + 70) / cell); j++) row(j, (k, x) => { const d = inHole(f, N, x, j * cell); if (d > -2.5 && Math.abs(C.w - f.mid) < f.wide) ice[k] = Math.max(ice[k], smooth(-2.5, 0.5, d)); if (d > 0) h[k] -= f.deep * smooth(0, 2.4, d) * (0.8 + 0.4 * N.noise(x / 9, f.z + 3)); }); }
  if (kind === 'park') for (let j = 0; j < nz; j++) row(j, (k, x) => { groom[k] = Math.max(groom[k], (1 - smooth(40, 50, Math.abs(x - lineX(j * cell)))) * smooth(0, 12, j * cell)); });
  else for (const q of zones) if (/village|road|slalom/.test(q.kind)) for (let j = Math.ceil(q.z0 / cell); j < Math.min(nz, q.z1 / cell); j++) row(j, (k, x) => { const z = j * cell; groom[k] = Math.max(groom[k], (1 - smooth(8, 15, Math.abs(x - lineX(z)))) * smooth(q.z0, q.z0 + 24, z)); }); // a street and a slalom are rolled
  const t = { seed, h, nx, nz, cell, x0, noise: N, mountain, features, zones, slabZ: mountain.slab, rails, bounds: { x0, x1: x0 + (nx - 1) * cell, z0: 0, z1: (nz - 1) * cell }, finishZ: FINISH, start: { x: 0, z: 8 }, lineX, headAt: main.head, near };
  t.routes = forks.flatMap((q, i) => [{ z0: q.z0, z1: q.z1, name: q.safe, risk: 1, lineX, fork: i, side: -q.side }, { z0: q.z0, z1: q.z1, name: q.name, risk: 2, lineX: q.path.x, headAt: q.path.head, fork: i, side: q.side }]);
  t.at = (z, w = 0, way = 0) => { const p = ways[way], th = p.head(z); return { x: p.x(z) + w * Math.cos(th), z: z - w * Math.sin(th), yaw: th }; }; // a place w metres to the left of the line
  t.heroLine = [{ x: 0, z: 40 }, ...course.map((f) => ({ x: f.lipX ?? f.x, z: f.z, feature: f.name, plan: f.plan })), ...rails.filter((r) => r.hero).flatMap((r) => [{ x: r.pts[0][0], z: r.pts[0][2], rail: r.id, plan: { pop: 0.12 } }, { x: r.pts[r.pts.length - 1][0], z: r.pts[r.pts.length - 1][2] }]), { x: lineX(1480), z: 1480 }].sort((a, b) => a.z - b.z);
  t.props = dressing(t, zones, features, forks, main); for (const q of t.props) if (/arrow|sign/.test(q.type) && (mountain.scenes || []).some(([, z]) => Math.abs(z - q.z) < 26)) { const [, z] = mountain.scenes.find(([, k]) => Math.abs(k - q.z) < 26), n = z - 38 - q.z, X = main.x(q.z); q.x += main.x(q.z + n) - X; q.z += n; } // signs stand well before a set piece, never in it
  t.clear = (mountain.scenes || []).map(([, z, w = 0, len = 10]) => { const q = t.at(z, w); return [q.x, q.z, 7 + len * 0.6]; }); if (mountain.open) for (let z = mountain.open[0]; z < mountain.open[1]; z += 14) t.clear.push([lineX(mountain.open[0]) + mountain.open[3] * (z - mountain.open[0]), z, mountain.open[2]]); // open: a gap in the trees to look through: from, to, half its width, which way it leans
  t.solids = t.props.filter((q) => /house/.test(q.type)).flatMap((q) => { const o = [], c = Math.cos(q.yaw), s = Math.sin(q.yaw); for (const a of [-3, -1.5, 0, 1.5, 3]) for (const b of [-2.4, -0.8, 0.8, 2.4]) o.push({ x: q.x + c * a * q.s + s * b * q.s, y: q.y, z: q.z - s * a * q.s + c * b * q.s, s: 1 }); return o; }); for (const q of fangs) for (const [a, b] of [[0, -0.9], [0.8, 0], [-0.8, 0], [0, 0.9]]) t.solids.push({ x: q.x + a, y: read(h)(q.x, q.z) - 5 + q.up * 0.7, z: q.z + b, s: 1, rock: true }); // low enough to jump
  const lift = mountain.lift ? { x: lineX(mountain.lift.z) + mountain.lift.off, z: mountain.lift.z } : kind === 'park' ? { x: 60 + Math.max(...Array.from({ length: 28 }, (_, i) => lineX(50 + i * 50))) } : null, hats = t.props.filter((q) => !/crowd|flagline|fence|arrow|finish|landmark/.test(q.type));
  const keep = (gap) => (x, z) => near(x, z) < gap(z) || z > 1396 || lift && Math.abs(x - lift.x) < 9 || (t.clear || []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]) || kind === 'park' && Math.abs(x - lineX(z)) < 52 || hats.some((q) => Math.abs(q.x - x) < 9 && Math.abs(q.z - z) < 9)
    || rails.some((r) => { const a = r.pts[0], b = r.pts[r.pts.length - 1], g = clamp((z - a[2]) / (b[2] - a[2]), -1.6, 2.4); return z > a[2] - 24 && z < b[2] + 26 && Math.abs(x - a[0] - (b[0] - a[0]) * g) < 5.5; })
    || features.some((f) => { if (z < f.z - 70 || z > f.z + lengthOf(f) + (mountain.quick ? 130 : 90) || Math.abs(x - f.x) > f.wide + 90) return false; const q = f.type === 'crevasse' || /road|cat/.test(f.kind) ? straight(f, x, z) : along(ways[f.way], x, z, f.s); return f.kind === 'sidehit' ? Math.abs(q.u) < f.run && q.w * f.sideOf > 0 && q.w * f.sideOf < 32 : /roadgap|catdrop/.test(f.kind) && q.u > 0 && q.u < 15 && Math.abs(q.w) < 80 || Math.abs(q.w) < (f.kind === 'pipe' ? f.wide + 5 : mountain.quick && !mountain.park ? 29 : Math.min(f.wide * 1.1 + 2, 26)) && q.u > -f.run - 4 && q.u < lengthOf(f) + (/lip|cliff|hip/.test(f.type) ? (mountain.quick && !mountain.park ? 108 : 52) : 6); });
  t.trees = kind === 'alaska' ? [] : grow(t, seed, keep, zones, N, mountain.daily ? 1.5 : 0);
  t.stones = fangs; if (rock) { const rnd = mulberry32(seed * 101 + 9); // broken rock along the foot of the walls and splinters on their shoulders
    for (const [z0, z1, foot] of mountain.walls) for (let z = z0 + 6; z < z1 - 4; z += 4.6) for (const e of [-1, 1]) { const at = (d) => ({ x: lineX(z) + e * d, z: z + (rnd() - 0.5) * 3 }); let d = foot; while (d < 26 && rock(at(d).x, z) < 3.2) d += 0.8; if (d > 25) continue; const a = at(d + 0.6), big = rnd(); if (near(a.x, a.z) < foot) continue; t.stones.push({ ...a, up: 1.6 + 3.4 * big * big, wide: 1.3 + 1.7 * rnd(), turn: main.head(z) + 1.57 + (rnd() - 0.5) * 0.7, lean: 0.4 * (rnd() - 0.5), small: true }); } }
  t.zoneAt = (x, z) => zoneOf(z).name; t.zone = (z) => zoneOf(z); build(t);
  const grid = (G) => (x, z) => { const gx = clamp((x - x0) / cell, 0, nx - 1.0001), gz = clamp(z / cell, 0, nz - 1.0001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = j * nx + i; return (G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + nx] * (1 - u) + G[k + nx + 1] * u) * v; };
  t.rocky = stony.length ? grid(stony) : null; // 1 on black walls and teeth, where no snow is painted
  t.groom = grid(groom); t.ice = grid(ice); t.rim = read(rim); // rim: the snow as it was before the holes opened
  t.hole = holes.length ? (x, z) => { for (const f of holes) if (z > f.z - 45 && z < f.z + f.gap * 2 + 55 && inHole(f, N, x, z) > 0) return f; return null; } : () => null;
  if (lift) { const y = (z) => t.height(lift.x, z), zs = []; for (let z = lift.z ? lift.z - 84 * Math.floor((lift.z - 60) / 84) : 96; z < 1370; z += 84) if (near(lift.x, z) > 8) zs.push(z); t.lift = { twentySeven: lift.z || 0, base: { x: lift.x, y: y(1404), z: 1404 }, top: { x: lift.x, y: y(36), z: 36 }, towers: zs.map((z) => ({ x: lift.x, y: y(z), z, h: 10.5 })), gap: 16, speed: 2.4 }; } else t.lift = null;
  for (const q of t.props) q.y = t.height(q.x, q.z) + (q.up || 0);
  t.named = features.filter((f) => f.called && !f.way).map((f) => ({ name: f.name, z: f.z, x: f.lipX ?? f.x, kind: f.kind, type: f.type, len: lengthOf(f), wide: f.wide, yaw: f.yaw }));
  t.labels = (HILLS.includes(mountain) && LABELS[mountain.id] || []).map(([name, z, way = 0, w = 0]) => ({ name, ...t.at(z, w, way), way, wide: features.find((f) => f.way === way && Math.abs(f.z - z) < 2)?.wide ?? 12 })).sort((a, b) => a.z - b.z);
  t.scenes = (mountain.scenes || []).map(([type, z, w = 0, len = 10, yaw = 0], i) => { const q = t.at(z, w), r = rails.find((o) => o.scene === i); return { type, x: q.x, y: t.height(q.x, q.z), z: q.z, yaw: r ? r.yaw : q.yaw + yaw, len, ...(r && { pts: r.pts, rail: r.id }) }; });
  for (const q of t.scenes.filter((o) => o.type === 'mushrooms')) for (const back of [14, 30, 46, 62]) { const z = q.z - back, x = t.lineX(z) + q.x - t.lineX(q.z); t.scenes.push({ type: 'clear', x, y: t.height(x, z), z, yaw: 0, len: 0 }); } // the giant mushrooms are to be seen from the way: no hoarding stands in front of them
  far = B = null; t.pickups = treats(t, features, forks, seed); return t; // only the shaping needed those two: what is kept of a hill lives as long as the hill
}
// The bare hill on every second point, and between them a curve through the four nearest.
function broad(at, nx, nz, x0, cell) {
  const S = BROAD, out = new Float32Array(nx * nz), cx = Math.ceil((nx - 1) / S) + 1, cz = Math.ceil((nz - 1) / S) + 1, A = new Float32Array(cx * cz); for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) A[j * cx + i] = at(x0 + i * S * cell, j * S * cell);
  const mid = (a, b, c, d) => (9 * (b + c) - a - d) / 16, R = (j, i) => { const o = Math.min(cz - 1, Math.max(0, j)) * cx, q = i >> 1; return i % 2 ? mid(A[o + Math.max(0, q - 1)], A[o + q], A[o + Math.min(cx - 1, q + 1)], A[o + Math.min(cx - 1, q + 2)]) : A[o + q]; };
  for (let j = 0; j < nz; j++) { const q = j >> 1; for (let i = 0; i < nx; i++) out[j * nx + i] = j % 2 ? mid(R(q - 1, i), R(q, i), R(q + 1, i), R(q + 2, i)) : R(q, i); } return out;
}
// How high over the snow riders really are 20 metres past the lip of each jump, and how far to the left of the line: measured from the tapes of four kinds of rider (tests/v11-looks.test.mjs rides them again).
const FLOWN = { 'x-games': { 322: [8.2, -0.7], 468: [9.4, -0.2], 615: [9.9, -0.8], 768: [11.8, -0.5], 1062: [7.2, -0.9], 1158: [12.5, 1.4], 1282: [10, -0.2] }, seymour: { 170: [17.4, -0.1], 392: [10.9, -0.4], 526: [16.8, -0.1], 712: [18.2, 0.2], 936: [9.4, -0.2], 1114: [3.9, 1.1], 1222: [11.1, 0.1] },
  callahan: { 150: [16.6, 1.6], 356: [21.1, 0.2], 556: [9, 4], 750: [14.1, 2], 948: [11.5, -0.1], 1130: [12.6, 1.6], 1290: [7.8, -0.1] }, 'peak-chair': { 118: [4.7, -1.5], 152: [19.8, -2.6], 280: [18.9, 0.8], 412: [17.2, 2.6], 530: [7.7, 0.5], 650: [11.8, -0.3], 768: [14.1, -0.1], 984: [19.4, 0.1], 1300: [8.8, -1.2] },
  backcountry: { 142: [19.8, 2], 324: [9.7, 2.4], 490: [10.4, 0.9], 634: [22.9, 0.8], 750: [6.1, 0.4], 852: [17.5, 1.1], 984: [14.5, 1.7], 1128: [17.3, 0], 1290: [7.1, -0.1] } };
// Where the drinks stand, laid out to be read from far off: a file of pints up the ramp of each jump and one in the air on the way he will fly, one over the far end of a rail, a trail that leaves the line for the giant mushrooms, and bows of three out to a bikini at the edge of the way and back.
function treats(t, features, forks, seed) {
  const out = [], put = (type, x, z, up = 0.9, room = 7) => { if (t.hole(x, z) || t.hitTree(x, -1e6, z, 1.2) || out.some((o) => Math.abs(o.z - z) < room && Math.abs(o.x - x) < 5)) return false; out.push({ id: out.length, type, x, y: t.height(x, z) + up, z }); return true; }, jumps = features.filter((f) => !f.way && /lip|cliff|hip|crevasse/.test(f.type)), quick = !!t.mountain.quick, far = quick ? 88 : 40, flown = FLOWN[t.mountain.id] || {}; // far: how much of the hill he flies over
  const over = (z, lead = 3) => jumps.some((f) => z > f.z - lead && z < f.z + far), scene = (x, z) => t.scenes.some((o) => o.type !== 'clear' && z > o.z - 8 && z < o.z + o.len + 4 && Math.abs(o.x - x) < (o.type === 'mushrooms' ? 9 : 4)), on = (type, z, w, up, lead) => { const q = t.at(z, w); return z > 60 && z < 1385 && !over(q.z, lead) && !scene(q.x, q.z) && put(type, q.x, q.z, up); };
  for (const q of t.scenes) if (q.type === 'mushrooms') { const w = q.x - t.lineX(q.z), s = Math.sign(w); [[64, 2.2], [42, 5.5], [20, 9.2]].filter(([d, k]) => on('beer', q.z - d, s * Math.min(k, Math.abs(w)))).length || on('beer', q.z - 11, s * Math.min(10, Math.abs(w))); } // breadcrumbs up to the caps
  for (const z of [70, 96]) on('beer', z, 0); // something to take within the first five seconds
  jumps.forEach((f, i) => { const m = flown[Math.round(f.z)]; if (m) put(i % 3 === 1 ? 'joint' : 'beer', t.lineX(f.z + 20) + m[1], f.z + 20, m[0] + 0.9); else put('beer', t.lineX(f.z + 7), f.z + 7, 2.6 + (t.height(f.lipX ?? f.x, f.z) - t.height(t.lineX(f.z + 7), f.z + 7))); for (const d of f.rise > 2 && (i % 2 ? !t.lift : jumps.length < 8 && !t.rails.some((r) => r.hero && r.type !== 'log')) ? [12, 25] : t.lift && jumps.length > 8 && i % 4 === 2 ? [] : [14]) on('beer', f.z - d, 0); });
  for (const r of t.rails || []) if (r.hero) { const a = r.pts[0], b = r.pts[r.pts.length - 1], u = 0.7, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u; if (!over(z)) put('beer', x, z, a[1] + (b[1] - a[1]) * u - t.height(x, z) + 1); }
  for (const f of forks) for (let i = 0; i < 4; i++) { const z = f.z0 + (f.z1 - f.z0) * (0.34 + 0.14 * i); put(['beer', 'bikini', 'joint', 'beer'][i], f.path.x(z), z, i === 1 ? 1.5 : 0.9); }
  for (let i = 0, z = 100; z < 1350; i++, z += 170) for (let k = 0; k < 30; k++) { const Z = z + k * 5, e = i % 2 ? -1 : 1, q = t.at(Z, e * 7); if (over(q.z, 10) || scene(q.x, q.z) || out.some((o) => o.type === 'bikini' && Math.abs(o.z - q.z) < 90 && Math.abs(o.x - q.x) < 14) || !put('bikini', q.x, q.z, 1.5)) continue; on(i % 3 ? 'beer' : 'joint', Z - 15, e * 3.6, 0.9, 12); if (i % 2) on('beer', Z + 15, e * 3.6, 0.9, 12); break; } // the bow
  return out.sort((a, b) => a.z - b.z).map((q, id) => ({ ...q, id }));
}
// Rails and logs on their feet, each turned to the line, with a small ramp of snow before it.
function layRails(jibs, ways, h, y0, nx, nz, x0, cell) {
  const wide = { rail: 0.1, box: 0.5, log: 0.42, wall: 0.34 }, cut = {}, out = jibs.map((j) => { const p = ways[j.way], th = p.head(j.z + j.len / 2), s = Math.sin(th), c = Math.cos(th), ax = p.x(j.z) + j.off * c, az = j.z - j.off * s, P = (u) => [ax + s * u, az + c * u], y = (u) => y0(...P(u)), a = y(0), b = y(j.len);
    const n = j.shape === 'kink' ? (j.len > 16 ? [0, 0.36, 0.64, 1] : [0, 0.5, 1]) : [0, 1], full = Math.min(0.75, j.len * 0.085), more = j.shape === 'flat' ? [0, full] : j.shape === 'kink' ? (n.length > 3 ? [0, 0.02, full, full] : [0, 0.02, full]) : [0, 0], F = n.map((u) => 0.4 + (j.len - 0.4) * u), H = n.map((u, i) => a + (b - a) * u + j.high + more[i]); let lift = 0; // ground that bulges under the middle pushes the whole thing up
    for (let i = 1; i < n.length; i++) for (let u = 0; u <= 1; u += 0.1) lift = Math.max(lift, 0.3 - (H[i - 1] + (H[i] - H[i - 1]) * u - y(F[i - 1] + (F[i] - F[i - 1]) * u))); return { j, s, c, ax, az, up: j.high + lift - 0.3, r: { id: `${j.type}-${cut[j.type] = (cut[j.type] || 0) + 1}`, type: j.type, shape: j.shape, pts: F.map((u, i) => { const [x, z] = P(u); return [x, H[i] + lift, z]; }), wide: wide[j.type], high: j.high + lift, hero: !!j.hero, way: j.way, yaw: th, scene: j.scene ?? -1 } }; });
  for (const { s, c, ax, az, up, r } of out) if (up > 0 && r.type !== 'wall') for (let q = Math.max(0, Math.floor((az - 16) / cell)); q < Math.min(nz, (az + 9) / cell); q++) for (let i = Math.max(0, Math.floor((ax - 14 - x0) / cell)); i < Math.min(nx, (ax + 14 - x0) / cell); i++) { const X = x0 + i * cell - ax, Z = q * cell - az, u = X * s + Z * c, w = Math.abs(X * c - Z * s); if (u < -9 || u > 1.6 || w > 5) continue; h[q * nx + i] += up * Math.min(1, Math.pow(((u + 9) / 8.4), 2)) * (1 - smooth(2.4, 5, w)); }
  return out.map((q) => q.r);
}
// Trees by zone: thick where the forest is, a few on the open slopes, none on a glacier or a road.
const WOOD = { trees: 1, slalom: 1, creek: 0.8, pillows: 0.9, clearing: 0.35, village: 0.10, gully: 0.10, ridge: 0.05, bowl: 0.03, spines: 0, cliffs: 0.05, ice: 0.12, road: 0.3, park: 0.10, pipe: 0.1, powder: 0.06, shore: 0.12, glacier: 0 };
function grow(t, seed, keep, zones, N, room) {
  const rnd = mulberry32(seed * 7919 + 5), out = [], far = [], probe = build({ ...t, trees: [], solids: [] }), n = [0, 1, 0], woods = t.mountain.kind === 'trees', gap = (z) => { const k = zones.find((q) => z <= q.z1)?.kind; return (k === 'trees' || k === 'slalom' || woods ? 6.8 + 2.4 * N.noise(z / 45, 71) : 13) + room + (t.mountain.quick ? (woods ? 4.4 : 2.4) : 0); }, no = keep(gap), dense = (z) => { let i = zones.findIndex((q) => z <= q.z1); if (i < 0) i = zones.length - 1; const a = WOOD[zones[i].kind] ?? 0.2, b = i ? WOOD[zones[i - 1].kind] ?? 0.2 : 0; return b + (a - b) * smooth(0, 26, z - zones[i].z0); };
  for (let z = 34; z < t.bounds.z1 - 12; z += 4.8) for (let x = t.bounds.x0 + 8; x < t.bounds.x1 - 8; x += 4.8) { const px = x + (rnd() - 0.5) * 3.8, pz = z + (rnd() - 0.5) * 3.8, r = rnd(), s = 0.62 + Math.pow(rnd(), 1.7) * 1.75, d = t.near(px, pz), k = dense(pz), clump = smooth(0.32, 0.64, N.fbm(px / 28, pz / 32 + 4, 2));
    const p = d < 24 ? 0.62 * k * (0.6 + 0.5 * clump) : d < 44 ? 0.42 * k * (0.4 + 0.8 * clump) : (0.05 + 0.13 * smooth(0.48, 0.66, N.fbm(px / 85, pz / 120, 3)) * smooth(300, 700, pz)) * (0.25 + 0.75 * clump) * (woods ? 1 : smooth(260, 620, pz)); if (r > p * smooth(24, 90, pz) || no(px, pz)) continue; probe.normal(px, pz, n); if (n[1] < 0.74) continue; const to = d < 44 ? out : far; to.push({ x: px, y: probe.height(px, pz) - 0.3, z: pz, s, r: rnd() * 6.28 });
    for (let k = rnd() < 0.55 ? 1 + Math.floor(rnd() * 3) : 0, a = rnd() * 6.28; k > 0; k--, a += 1.7 + rnd()) { const b = 1.3 + 1.5 * rnd(), X = px + Math.cos(a) * b, Z = pz + Math.sin(a) * b, S = s * (0.32 + 0.42 * rnd()); if (!no(X, Z)) to.push({ x: X, y: probe.height(X, Z) - 0.25, z: Z, s: S, r: rnd() * 6.28 }); } } // young ones stand close round the old
  const thin = (l, max) => (l.length <= max ? l : l.filter((_, i) => Math.floor((i + 1) * max / l.length) > Math.floor(i * max / l.length))), a = thin(out, 1750); return [...a, ...thin(far, 2300 - a.length)];
}
// What stands about, by zone. yaw 0 looks down the hill, + turns to the rider's left.
function dressing(t, zones, features, forks, main) {
  const { kind } = t.mountain, P = [], put = (type, x, z, yaw, s, o) => P.push({ type, x, y: 0, z, yaw, s, ...o }), by = (type, z, w, turn, s, o) => { const q = t.at(z, w); put(type, q.x, q.z, q.yaw + turn, s, o); };
  put('sign', 7, 16, 0, 1); if (kind === 'alaska') { P.pop(); put('heli', 20, 20, 0.5, 1, { up: 9 }); put('sign', -7, 14, 0, 1); }
  for (const q of forks) { const z = q.z0 + 40, a = main.x(z), b = q.path.x(z), yaw = main.head(z), s = Math.sign(b - a) || 1, m = a + s * Math.max(Math.abs(b - a) / 2, 7); put('arrow', m - s * 1.5, z + 12, yaw, 1, { to: -s, risk: 1 }); put('arrow', m + s * 1.5, z + 12, yaw, 1, { to: s, risk: 2 }); for (const [d, r] of [[-1, 1], [1, 2]]) { const Z = q.z0 + 78, p = r === 2 ? q.path : main; put('pole', p.x(Z) + s * d * 9, Z, p.head(Z), 1, { risk: r }); put('pole', p.x(Z) - s * d * 9, Z, p.head(Z), 1, { risk: r }); } } // one pair of arrows where the ways part, coloured poles at the top of each
  for (const f of features) { const F = (u, w) => ({ x: (f.lipX ?? f.x) + f.sin * u + f.cos * w, z: f.z + f.cos * u - f.sin * w });
    if (f.kind === 'crevasse' && f.name === 'bergschrund') { const q = F(-9, -f.bridge); put('flagline', q.x, q.z, f.yaw + Math.PI / 2, 1, { len: 10 }); }
    if (f.kind === 'roadgap') { const q = F(8, 25); put('snowcat', q.x, q.z, f.yaw - Math.PI / 2, 1); const e = F(8, -30); put('fence', e.x, e.z, f.yaw + Math.PI / 2, 1, { len: 24 }); }
    if (f.kind === 'catdrop') for (const w of [-32, 30]) { const q = F(8, w); put('fence', q.x, q.z, f.yaw + Math.PI / 2, 1, { len: 26 }); }
    if (f.kind === 'roof') { const q = F(4.7, 0), e = F(0.6, 0); put('front', q.x, q.z, f.yaw, 1, { wide: f.wide * 2 + 1, edge: [e.x, e.z] }); }
    if (f.kind === 'tunnel') for (let i = 0; i < 1; i++) put('tunnel', f.x, f.z, f.yaw, 1, { len: f.len, wide: 7 });
    if (f.kind === 'booter') { for (const e of [-1, 1]) { const q = F(f.gap + 8, e * 20); put('crowd', q.x, q.z, f.yaw - e * Math.PI / 2, 1, { n: kind === 'alaska' ? 5 : 14 }); const b = F(-3, e * (f.wide + 5)); put('banner', b.x, b.z, f.yaw + Math.PI / 2, 1, { len: 6 }); } } }
  for (const q of zones) { const L = q.z1 - q.z0; if (q.kind === 'village') { const end = Math.min(q.z1, 1388); let i = 0; for (let z = q.z0 + 12; z < end; z += 23, i++) for (const e of [-1, 1]) { const w = e * (19 + (i * 7 + (e > 0 ? 3 : 0)) % 5); if (forks.some((f) => z > f.z0 && z < f.z1 && e === f.side) || features.some((f) => f.kind === 'booter' && z > f.z - 6)) continue; by('house', z + (e > 0 ? 9 : 0), w, -e * Math.PI / 2, 1 + (i * 3 % 4) * 0.08, { look: (i * 5 + (e > 0 ? 2 : 0)) % 4 }); if (i % 2) by('lamp', z + 11, e * 10.5, 0, 1); } }
    if (q.kind === 'road') by('cabin', q.z0 + L * 0.72, 30, -Math.PI / 2, 1); if (q.kind === 'slalom') for (let z = q.z0 + 8, i = 0; z < q.z1 - 4; z += 15, i++) { const b = main.bend(z), e = Math.abs(b) > 0.004 ? Math.sign(b) : 0; if (e) by('pole', z, e * 5.5, 0, 1, { risk: i % 2 ? 1 : 3 }); }
    if (q.kind === 'shore') by('flagline', q.z0 + L * 0.5, -24, 0, 1, { len: 50 }); if (q.kind === 'clearing') by('cabin', 1290, 34, -Math.PI / 2, 1.1); }
  if (kind === 'park') { put('cabin', main.x(26) + 52, 26, -Math.PI / 2, 1); put('snowcat', main.x(690) - 44, 690, 0.4, 1); for (const s of [-1, 1]) by('fence', 60, s * 47, 0, 1, { len: 90 }); }
  { const own = ownOf(t.mountain), across = own.mark === 'viaduct', x = main.x(FINISH); put('finish', x, FINISH, 0, 1, { look: own.finish }); if (own.mark !== 'none') put('landmark', x + ({ viaduct: 0, ship: -40, wheel: 34, lighthouse: 31, church: -30, oldtree: 27 }[own.mark] ?? 30), across ? 1478 : own.mark === 'ship' ? 1466 : 1452, own.mark === 'ship' ? 0.35 : own.mark === 'church' ? 0.45 : own.mark === 'wheel' ? 0.2 : 0, 1, { look: own.mark }); } return P;
}

// ---- shapes of the hill: height on the bare slope before any feature is added. d is always metres to the nearest way down ----
const crest = (p) => Math.abs((p - Math.floor(p)) * 2 - 1); // 1 on whole numbers, 0 half way between
// Black walls close beside the way: steep at the foot, stepped where the beds of rock break, notched along the top. The side the sun comes from stands lower and lets it in here and there.
function crags(walls, N, main, near) {
  return (x, z) => { let y = 0; for (const [z0, z1, foot, sunny, dark] of walls) { if (z < z0 - 30 || z > z1 + 30) continue; const d = near(x, z), left = x > main.x(z), s = left ? 1 : 7, on = smooth(z0 - 26, z0 + 22, z + 14 * (N.noise(x / 23, s) - 0.5)) * (1 - smooth(z1 - 14, z1 + 26, z + 14 * (N.noise(x / 23, s + 3) - 0.5)));
      const e = d - foot - 3.2 * N.noise(z / 13, s) - 1.6 * N.noise(z / 5.5, s + 20) * smooth(foot, foot + 8, d); if (e <= 0 || on <= 0) continue; const r = e * e / (e + 3.5); const tower = Math.floor(z / 31 + 2 * N.noise(x / 40, s)), top = (left ? sunny : dark) * (0.55 + 0.75 * N.noise(tower * 3.7, s + 5)) * (left ? 0.35 + 0.65 * smooth(0.30, 0.55, N.noise(z / 27, 41)) : 1), up = top * (1 - Math.exp(-r / 6.5)), bed = 6.5, f = up / bed + 0.8 * N.noise(z / 19, x / 19), step = (Math.floor(f) + smooth(0.35, 0.85, f - Math.floor(f)) - f) * bed * 0.7;
      y = Math.max(y, on * Math.max(0, up + step * smooth(4, 12, up) + 5.5 * (N.noise(x * 0.41, z * 0.37) - 0.5) * smooth(5, 16, up)) * (1 - 0.9 * smooth(46, 120, d))); } return y; };
}
const SHAPES = {
  freeride(t, N, seed, lineX, way) { // broken ridges, with sharp ribs near the top
    return (x, z) => { const rough2 = (0.35 + 0.65 * (1 - smooth(480, 900, z))) * (1 - smooth(1250, 1420, z)) * smooth(0, 70, z), spine = smooth(50, 130, z) * (1 - smooth(430, 620, z)), calm = 0.22 + 0.78 * smooth(12, 44, way(x, z)), wx = x + 34 * (N.noise(x / 130 + 9, z / 170) - 0.5), wz = z + 40 * (N.noise(x / 150, z / 150 + 40) - 0.5);
      const p = (x - 0.7 * lineX(z) + 16 * N.noise(z / 95, 7.7) + 9 * N.noise(x / 60, z / 130)) / 45, over = Math.max(0, Math.abs(x) - 190 - 30 * N.noise(z / 70, x > 0 ? 3 : 60));
      return 28 * rough2 * calm * (N.ridged(wx / 220 + seed * 3.1, wz / 300, 5) - 0.4) + spine * calm * 11 * Math.pow(crest(p), 1.7) * (0.55 + 0.9 * N.noise(Math.floor(p) * 3.3 + 0.5, z / 120)) + over * over * 0.0062 * (1 - 0.92 * smooth(820, 1250, z)); };
  },
  alaska(t, N, seed, lineX, way) { // ribs that run with the line; the line rides a crest, rolls off into a gully, climbs over the next
    const W = 46, off = (z) => 23 * smooth(0.25, 0.75, 0.5 + 0.5 * Math.sin(z / 118 - 0.9));
    return (x, z) => {
      const hx = lineX(z), d = way(x, z), top = smooth(28, 100, z), low = 1 - smooth(760, 1160, z), near = 0.50 + 0.50 * smooth(8, 34, d);
      const p = (x - hx + off(z) + 34 * (N.noise(x / 120 + 3, z / 230) - 0.5) * smooth(10, 90, d) + 15 * (N.noise(x / 50 + 8, z / 95) - 0.5) * smooth(10, 50, d)) / W, id = Math.round(p), c = crest(p);
      const fade = smooth(0, 0.35, c), big = (17 + fade * 15 * (N.noise(id * 3.7 + 0.5, z / 150 + 2) - 0.42)) * top * low * near, flank = 4 * c * (1 - c);
      const fork = 6.5 * Math.pow(crest(p * 1.9 + 0.7 * N.noise(x / 60 + 40, z / 110) + 0.2), 2) * smooth(0.45, 0.7, N.noise(x / 75 + 60, z / 130)) * (1 - c * 0.6) * top * low * near; // smaller ribs that split off the big ones
      const flute = crest(x / 11.5 + 0.9 * N.noise(x / 30, z / 60 + 8) + id * 0.37);
      const broad = 46 * (N.ridged(x / 330 + seed, z / 460, 4) - 0.42) * smooth(20, 120, d) * (0.25 + 0.75 * (1 - smooth(850, 1300, z))) * top;
      const wall = Math.max(0, Math.abs(x) - 175 - 40 * N.noise(z / 80, x > 0 ? 3 : 60));
      // the teeth: fins of snow and rock sixty metres high on both sides of the way down, sharp on top, each with its own height
      const q = (x + 30 * (N.noise(x / 210 + 5, z / 260 + 3) - 0.5) + 14 * (N.noise(x / 70, z / 120 + 30) - 0.5)) / 84 + 0.31, k2 = crest(q), qi = Math.round(q), fin = (66 * Math.pow(k2, 1.35) * (0.45 + 0.85 * N.noise(qi * 5.1 + 0.5, z / 190 + 9)) + 15 * Math.pow(4 * k2 * (1 - k2), 0.7) * Math.pow(crest((x * (q > qi ? 1 : -1) + 0.55 * z) / 25 + 1.1 * N.noise(x / 46, z / 60 + 12)), 1.4) - 12) * (x > hx ? 0.50 : 1.12) * smooth(24, 78, d) * smooth(20, 120, z) * (1 - smooth(860, 1240, z));
      return fin + fork + big * (0.62 * Math.pow(c, 1.3) + 0.38 * c * c * c * c) + 3.3 * flank * flute * flute * top * low * near + broad + wall * wall * 0.006 * (1 - 0.9 * smooth(900, 1300, z)) + 2.5 * (N.fbm(x / 70, z / 90, 2) - 0.5) * smooth(700, 1000, z) * (1 - smooth(1330, 1430, z));
    };
  },
  couloir(t, N, seed, lineX, way) { // a black amphitheatre: buttresses that run down with the way, hollows between them, and the line in the lowest one
    return (x, z) => { const d = way(x, z), top = smooth(14, 90, z), low = 1 - smooth(1010, 1290, z), hx = lineX(z), side = x > hx ? 0.52 : 1.15, q = (x + 26 * (N.noise(x / 190 + 5, z / 240 + 3) - 0.5) + 18 * (N.noise(x / 60, z / 110 + 30) - 0.5)) / 66 + 0.2, k = crest(q), id = Math.round(q);
      const rib = 62 * Math.pow(k, 1.6) * (0.4 + 0.9 * N.noise(id * 5.3 + 0.5, z / 170 + 9)) + 16 * Math.pow(4 * k * (1 - k), 0.7) * Math.pow(crest((x * (q > id ? 1 : -1) + 0.6 * z) / 23 + N.noise(x / 40, z / 55 + 12)), 1.5) - 10;
      const flute = 2.6 * Math.pow(crest(x / 10 + 0.9 * N.noise(x / 28, z / 55 + 8)), 2) * smooth(10, 30, d) * smooth(0.2, 0.6, k), wall = Math.max(0, Math.abs(x) - 178 - 34 * N.noise(z / 75, x > 0 ? 3 : 60));
      return top * low * (side * rib * smooth(20, 66, d) + flute) + 2.2 * (N.noise(x / 34, z / 46) - 0.5) * smooth(4, 18, d) * top * low + wall * wall * 0.006 * (1 - 0.9 * smooth(1000, 1340, z)); };
  },
  park(t, N, seed, lineX) { // a groomed trough between soft banks
    return (x, z) => { x -= lineX(z); const a = Math.abs(x) - 46 - 8 * N.noise(z / 90, x > 0 ? 3 : 40), out = Math.max(0, a), end = 1 - 0.8 * smooth(1250, 1420, z); return end * (Math.min(out * out * 0.012, out * (x > 0 ? 0.16 : 0.34)) + 16 * (N.fbm(x / 130 + seed, z / 170, 4) - 0.45) * smooth(4, 60, a)) + 0.9 * (N.noise(x / 60, z / 120) - 0.5) * smooth(0, 60, z); };
  },
  trees(t, N, seed, lineX, way) { // rolling ground that funnels gently to the line, soft lumps under the old trees
    return (x, z) => { const d = way(x, z), on = smooth(20, 80, z) * (1 - smooth(1270, 1430, z)), off = smooth(7, 34, d); return on * (26 * (N.fbm(x / 170 + seed, z / 230, 4) - 0.48) * (0.3 + 0.7 * off) + 2.2 * (N.fbm(x / 22, z / 24, 2) - 0.45) * off + 1.1 * (N.noise(x / 16, z / 19 + 5) - 0.5) * (1 - off * 0.5) + 0.00045 * Math.pow(Math.min(d, 110), 2)) + Math.pow(Math.max(0, Math.abs(x) - 200), 2) * 0.006 * on; };
  },
};

// Drop in another mountain. data is row by row; any edge may be the top, it is turned so downhill is +z.
export function loadHeightmap({ data, cols, rows, cellSize, minY, maxY, seed = 1 }) {
  if (!data || data.length < cols * rows || cols < 4 || rows < 4 || !(cellSize > 0)) throw new Error('height map: size does not match its data');
  const raw = data instanceof Uint16Array, val = (c, r) => (raw ? minY + (data[r * cols + c] / 65535) * (maxY - minY) : data[r * cols + c]);
  const mean = (f, n) => { let s = 0; for (let i = 0; i < n; i++) s += f(i); return s / n; };
  const edge = [mean((i) => val(i, 0), cols), mean((i) => val(cols - 1, i), rows), mean((i) => val(i, rows - 1), cols), mean((i) => val(0, i), rows)];
  const top = edge.indexOf(Math.max(...edge));
  const C = top % 2 ? rows : cols, R = top % 2 ? cols : rows;
  const src = [(c, r) => val(c, r), (c, r) => val(cols - 1 - r, c), (c, r) => val(cols - 1 - c, rows - 1 - r), (c, r) => val(r, rows - 1 - c)][top];
  const W = (C - 1) * cellSize, L = (R - 1) * cellSize, cell = CELL;
  const nx = Math.floor(W / cell) + 1, nz = Math.floor(L / cell) + 1, x0 = -((nx - 1) * cell) / 2, h = new Float32Array(nx * nz);
  if (nx < 8 || nz < 20) throw new Error('height map: too small to ride');
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = Math.min(C - 1.0001, (i * cell) / cellSize), r = Math.min(R - 1.0001, (j * cell) / cellSize), a = c | 0, b = r | 0, u = c - a, v = r - b;
    h[j * nx + i] = (src(a, b) * (1 - u) + src(a + 1, b) * u) * (1 - v) + (src(a, b + 1) * (1 - u) + src(a + 1, b + 1) * u) * v;
  }
  const t = { seed, h, nx, nz, cell, x0, noise: makeNoise(seed), features: [], heroLine: null, custom: true, turned: top,
    bounds: { x0, x1: x0 + (nx - 1) * cell, z0: 0, z1: (nz - 1) * cell }, start: { x: 0, z: 8 } };
  t.finishZ = t.bounds.z1 - Math.min(60, L * 0.06);
  t.trees = plantTrees(t, seed, (x) => Math.abs(x) < 14);
  t.lineX = () => 0; t.headAt = () => 0; t.routes = []; t.zones = [{ name: 'custom', kind: 'custom', z0: 0, z1: t.bounds.z1 }];
  t.zoneAt = () => 'custom'; t.rails = [];
  build(t); return Object.assign(t, { groom: () => 0, ice: () => 0, hole: () => null, rim: t.height, lift: null, props: [] });
}
