// The first rides: one thing to learn at a time, asked for only when it can be done, and said out loud once it is. Plain sums, no page.
import { SHIFTY } from './config.js';
// Each lesson: its goal, what is said when it is done.
export const LESSONS = [
  ['steer', 'Turn left and right', 'You can steer'], ['pop', 'Jump', 'That is a jump'], ['grab', 'Grab the board in the air', 'That is a grab'], ['spin', 'Land a spin', 'Spin landed'],
  ['flip', 'Land a flip', 'Flip landed'], ['rail', 'Slide a rail', 'Rail slid'], ['slash', 'Throw up a wall of snow', 'What a wall'],
  ['pump', 'Pump for speed', 'That is a pump'], ['butter', 'Do a butter', 'That is a butter'],
];
const ORDER = ['steer', 'pop', 'grab', 'spin', 'pump', 'flip', 'rail', 'butter', 'slash']; // the order of teaching. LESSONS only ever grows at its end: what a player has learnt is kept by place
const STEER = 6, PUMP = 12, FLIPS = 2; // seconds the first lesson, and the pump, stay up in one ride before the next one takes their place. FLIPS: airs in one ride spent on asking for a flip
export const LIP = 1.9, NOW = 0.34; // seconds before a take-off: hold the jump, let it go
export const ALL = (1 << LESSONS.length) - 1, bit = (id) => 1 << LESSONS.findIndex((l) => l[0] === id);
// known: the lessons already learnt, one bit each. onDone(id, words, known) is called once for each new one.
export function makeCoach(known = 0, onDone = () => {}) {
  let turned = 0, held = 0, braked = 0, now = null, wait = 0, pumps = 0, asked = 0, bored = 0, over = 0, tried = false, lastT = 0, tip = '', tips = 0, helm = 0, dull = 0, rideT = 0; // helm, dull: seconds of this ride with a hand on the steering, and riding without one. asked: how long this ride has been asking for a turn
  const has = (id) => !!(known & bit(id)), learn = (id) => { if (has(id)) return; known |= bit(id); wait = id === 'pop' ? 0.4 : 1.6; /* the first jump is also the first chance to grab */ onDone(id, LESSONS.find((l) => l[0] === id)[2], known); if (now === id) now = null; };
  return {
    has, learn, get known() { return known; }, get done() { return known === ALL; }, get id() { return now; }, get goal() { return now && !(wait > 0) ? LESSONS.find((l) => l[0] === now)[1] : ''; }, get resting() { return wait > 0; },
    // s: the rider, inp: what the player pressed (not the help), ahead: { jump, rail } what is still to come on this mountain
    step(s, inp, dt, ahead = {}) {
      if ((s.t ?? 0) < rideT - 5 || (s.t ?? 0) < 0.3) helm = dull = 0; rideT = s.t ?? 0; if (Math.abs(inp.steer) > 0.25) helm += dt; else if (s.mode === 'ground') dull += dt;
      braked = inp.brake ? 1.2 : Math.max(0, braked - dt); wait = Math.max(0, wait - dt); if (s.mode === 'ground' && Math.abs(inp.steer) > 0.4 && s.speed > 3) { turned += dt; if (turned > 0.6) learn('steer'); }
      if (s.mode === 'air' && s.grab && s.grab !== SHIFTY) { held += dt; if (held > 0.3) learn('grab'); } else held = 0;
      if (tip && s.mode === 'ground') { tip = ''; tips++; } // the stomp: told on five landings, then never again
      if (s.mode === 'air' && now === 'flip' && s.airT + s.ttl > 1.3) tried = true; else if (s.mode === 'ground' && tried) { tried = false; over++; }
      if (s.mode === 'ground' || !now) { if (s.t < lastT - 5) asked = bored = over = 0; lastT = s.t ?? 0; if (now === 'steer' && s.t > 0.8) asked += dt; if (now === 'pump' && s.mode === 'ground') bored += dt; const open = (id) => !has(id) && (id === 'rail' ? ahead.rail : /grab|spin|flip/.test(id) ? ahead.jump : true); now = ORDER.find((id) => open(id) && !(id === 'steer' && asked > STEER) && !(id === 'pump' && bored > PUMP) && !(id === 'flip' && over >= FLIPS)) || (open('steer') ? 'steer' : null); } // never changed in the air. Somebody who will not turn is not kept from the rest
    },
    hear(e) {
      const t = e.data?.trick; if (e.type === 'takeoff' && e.data?.popped) learn('pop'); if (e.type === 'land' && t && t.landing !== 'bail') { if (Math.abs(t.spin) >= 180) learn('spin'); if (t.flips) learn('flip'); if (t.grab && t.grab !== SHIFTY && t.grabHold > 0.3) learn('grab'); }
      if (e.type === 'pump' && e.data?.k > 0.25 && ++pumps > 2) learn('pump'); if (e.type === 'butter' && e.data?.did) learn('butter');
      if (e.type === 'railoff') learn('rail'); if (e.type === 'slash' && braked > 0) learn('slash'); // meant, not a turn that happened to throw snow
    },
    // A thumb that jumps and a thumb that never came: said early, and again every few seconds until he steers. Nobody gets to the bottom of the steep zones without it.
    drift(s, touch) { return touch && s.mode === 'ground' && helm < 0.3 && dull > 2.5 && (dull - 2.5) % 8 < 4 ? 'Steer with *your left thumb*. Slide it sideways' : ''; },
    // What to do this second, in the words of the thing in the player's hands; '' when it cannot be done yet. Words between stars are controls.
    // near: { eta: seconds to the next jump, on: in line with it, rail: a rail is close, open: nothing in the way }
    how(s, N, touch, near = {}) {
      if (wait > 0) return ''; const lip = near.on && near.eta < LIP, soon = near.on && near.eta < 3.6, pop = touch ? 'Hold *the right side*' : `Hold *${N.pop}*`;
      if (s.mode === 'air') { const room = s.airT + s.ttl > 0.8 && s.airT > 0.1, late = s.ttl < 0.9; if (!room) return ''; if (late) return s.grab || s.keyed ? 'Let go and land' : has('spin') && near.stomp && tips < 5 && s.airT > 0.6 ? tip = `Tap *${touch ? 'Pump' : N.tweak || N.pump}* as you land` : '';
        if (now === 'grab') return s.grab ? 'Hold it' : touch ? 'Hold *a grab spot* now' : `Hold *${N.grab}* now`;
        if (now === 'spin') return s.keyed ? 'Keep holding. Let go to land' : touch ? '*Swipe sideways, hold* now' : `Hold *${N.spinR}* now`;
        if (now === 'flip') return Math.abs(s.flip) > 4 ? 'Let go and land' : s.flipDir ? 'Hold it round' : s.airT + s.ttl > 1.3 ? (touch ? '*Swipe down and hold* now' : `Hold *${N.flip}* now`) : ''; return ''; }
      if (s.mode !== 'ground') return '';
      if (now === 'steer' && !has('pop') && near.on && near.eta < 4 && s.t > 2) { asked = STEER + 1; now = 'pop'; } // the first jump does not wait for the first turn
      if (now === 'steer') return s.t > 0.8 ? `Turn with *${N.turn}*` : '';
      if (now === 'pop' && near.on && near.eta < 4) return near.eta > LIP && !s.hold ? (touch ? 'Jump ahead. *The right side*, then let go' : `Jump ahead. *${N.pop}*, let go at the lip`) : s.hold > 0 ? near.eta < NOW ? 'Now let go' : 'Hold it. Let go at the lip' : (touch ? `${pop}, then let go` : `${pop}. Let go at the lip`);
      if (now === 'pop') return s.crouch > 0.93 ? 'Now let go' : s.hold > 0 ? 'Hold it. Longer is higher' : s.speed > 5 ? `${pop}, then let go` : '';
      if (now === 'pump') return s.speed > 4 && !(near.on && near.eta < 1.6) ? pumps ? 'Again, in a steady beat' : `Tap *${touch ? 'Pump' : N.tweak || N.pump}* once a second for speed` : '';
      if (now === 'butter') return s.butter ? 'Let go to come round' : near.open && s.speed > 6 ? touch ? 'Slide *Pump* sideways to butter' : `Hold *${N.butter || N.spinR}* ${/stick/.test(N.butter) ? '' : 'on snow '}to butter` : '';
      if (now === 'rail' && near.rail) return `${pop}. Let go, land on it`;
      if (/grab|spin|flip/.test(now || '')) { if (lip) return s.hold > 0 && near.eta < NOW ? 'Let go' : touch ? `${pop}, then let go` : `${pop}. Let go at the edge`; if (soon) return now === 'grab' ? (touch ? 'In the air: hold *a grab spot*' : `In the air: hold *${N.grab}*`) : now === 'spin' ? (touch ? 'In the air: *swipe sideways, hold*' : `To spin in the air: *${N.spinR}*`) : (touch ? 'In the air: *swipe down and hold*' : `To flip in the air: *${N.flip}*`); return near.eta > 3.6 && near.guide ? 'Follow the arrows to the next jump' : ''; }
      if (now === 'slash' && near.open && s.speed > 8) return touch ? 'Pull *left thumb down* and sideways' : (N.brake ? `Hold *${N.brake}* and *${N.left}* to slash` : `Hold *${N.slash}*`);
      return '';
    },
  };
}

// After the lessons: the harder tricks, one idea for each jump, said on the way to it and in the air. An idea goes once it has been landed or has been shown three times.
const TWINS = [['grab', 'chicken salad', 11], ['indy', 'roast beef', 12], ['tail', 'seatbelt', 13], ['melon', 'truck driver', 14], ['rocket', 'bloody dracula', 15], ['crail', 'nuclear', 16]];
const did = (g) => (t) => t.grab === g || !!t.combo?.includes(g), IDEAS = [
  { id: 'both', met: (t) => !!t.grab && Math.abs(t.spin) >= 180, say: (N, touch) => (touch ? '*A grab spot* and *swipe*: spin and grab' : `*${N.grab}* with *${N.spinR}*: spin and grab`) },
  { id: 'stomp', met: (t) => !!t.stomped, say: (N, touch) => (touch ? 'Tap *Pump* as you land: stomped' : `Tap *${N.tweak || N.pump}* as you land: stomped`) },
  { id: 'twin11', met: did(11), say: (N, touch) => (touch ? 'Harder grab: tap *a spot* twice, hold' : `Tap *${N.grab}* twice, hold: chicken salad`) },
  { id: 'combo', met: (t) => !!t.combo, say: (N, touch) => (touch ? 'Hold *one grab*, then *another*: both count' : `Hold *${N.grab}*, then *${N.indy || N.melon}*: both count`) },
  { id: 'shifty', met: did(SHIFTY), say: (N, touch) => (touch ? 'No grab, *left thumb down*: a shifty' : `No grab, hold *${N.tweak}*: a shifty`) },
  { id: 'wind', met: (t) => t.spin >= 720, say: (N, touch) => (touch ? '*Keep the swipe held*: he spins faster' : `Keep holding *${N.spinR}*: he spins faster`) },
  ...TWINS.slice(1).map(([key, name, g]) => ({ id: `twin${g}`, met: did(g), say: (N, touch) => (touch || !N[key] ? '' : `Tap *${N[key]}* twice, hold: ${name}`) })),
];
export function makeIdeas() {
  const shown = {}, met = new Set(); let now = null, air = false;
  return {
    get id() { return now?.id || ''; }, met(id) { met.add(id); }, knows: (id) => met.has(id),
    land(t) { if (t && t.landing !== 'bail') for (const q of IDEAS) if (q.met(t)) met.add(q.id); },
    how(s, N, touch, near = {}) {
      const pick = () => { now = IDEAS.filter((q) => !met.has(q.id) && (shown[q.id] || 0) < 3 && q.say(N, touch)).sort((a, b) => (shown[a.id] || 0) - (shown[b.id] || 0))[0] || null; if (now) shown[now.id] = (shown[now.id] || 0) + 1; };
      if (s.mode === 'air') { if (s.airT + s.ttl < 1 || s.ttl < 0.6 || s.sig || s.grab) return ''; if (!now && !air) pick(); air = true; return now ? now.say(N, touch) : ''; } // other words may have been up all the way to the lip
      if (air) { air = false; now = null; } if (s.mode !== 'ground' || !near.on || near.eta > 4) return '';
      if (!now && near.eta > 0.8) pick();
      return now ? now.say(N, touch) : '';
    },
  };
}

// How the points work, said at the moment it matters and only to a player who is not doing it yet: at most one, eight words or fewer. Each goes for good once it has been done.
export const CLUES = ['count', 'fresh', 'bank', 'repeat', 'sooner', 'crew']; export const CLUED = (1 << CLUES.length) - 1;
export function makeClues(known = 0, onDone = () => {}) {
  const bit = (id) => 1 << CLUES.indexOf(id), has = (id) => !!(known & bit(id)), shown = {}; let now = '', up = 0, said = '', till = 0, landed = 0, top = 1, T = 0; const last = {}; const met = (id) => { if (!has(id)) { known |= bit(id); onDone(known); } if (now === id) now = ''; };
  const say = (id, text) => { if (has(id)) return ''; if (now !== id) { now = id; if (!(T - last[id] < 2) && (shown[id] = (shown[id] || 0) + 1) > 4) { met(id); return ''; } } last[id] = T; return text; }; // told four times is told enough
  return {
    get known() { return known; }, get id() { return now; }, has, fresh() { now = said = ''; till = 0; top = 1; for (const k in last) delete last[k]; }, // a new ride
    hear(e, t = 0) { const q = e.data?.trick, d = e.data || {};
      if (e.type === 'land' && q && (q.grab || q.spin || q.flips)) { if (q.landing === 'clean') { landed++; if (landed > 1) met('count'); if (said === 'sketchy') met('sooner'); said = ''; } else if (q.landing === 'sketchy') { said = 'sketchy'; till = t + 3.5; } }
      if (e.type === 'bank' && d.going && d.n < 6 && d.points > 0) met('bank'); if (e.type === 'scatter') met('crew'); if (e.type === 'bail') top = 1; },
    // again: the trick just landed had been done before. near: as for the lessons. chaser: who is behind
    how(s, h, near = {}, { chaser = null, again = false } = {}) {
      const c = h.chain; T = s.t ?? T; if (c.mult > top) { top = c.mult; if (top > 3) met('fresh'); } if (again) { said = 'again'; till = s.t + 3; }
      if (s.mode === 'air') return s.airT + s.ttl > 0.9 && s.ttl > 0.15 && s.ttl < 0.6 && (s.grab || s.keyed) ? say('count', 'Land it and it counts') : '';
      if (s.mode !== 'ground') return ''; if (s.t < till) { if (said === 'sketchy') return say('sooner', 'Sketchy pays half. Let go sooner'); if (said === 'again') return say('repeat', 'Same trick pays less. Try another'); }
      if (chaser?.kind === 'crew' && chaser.gap < 26) return near.on && near.eta < 4 ? say('crew', 'Spin off this one to shake them') : '';
      if (c.n && c.mult < 6 && near.on && near.eta < 3 && near.eta > 0.5) return say('fresh', `${c.mult > 2 ? 'Another kind of trick' : 'New trick now'}: ×${c.mult} becomes ×${c.mult + 1}`);
      if (c.pot && c.mult > 2 && near.eta > 4.5 && s.speed > 8 && h.risk >= 300) return say('bank', `Ride straight to bank ${h.risk.toLocaleString('en-CA')}`);
      now = ''; return '';
    },
  };
}
