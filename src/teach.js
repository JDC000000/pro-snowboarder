// The first rides: one thing to learn at a time, asked for only when it can be done, and said out loud once it is. Plain sums, no page.
import { SHIFTY } from './config.js';
// Each lesson: its goal, what is said when it is done.
export const LESSONS = [
  ['steer', 'Turn left and right', 'You can steer'], ['pop', 'Jump', 'That is a jump'], ['grab', 'Grab the board in the air', 'That is a grab'], ['spin', 'Land a spin', 'Spin landed'],
  ['flip', 'Land a flip', 'Flip landed'], ['rail', 'Slide a rail', 'Rail slid'], ['slash', 'Throw up a wall of snow', 'What a wall'],
  ['pump', 'Pump for speed', 'That is a pump'], ['butter', 'Do a butter', 'That is a butter'],
];
const ORDER = ['steer', 'pop', 'pump', 'grab', 'spin', 'flip', 'rail', 'butter', 'slash']; // the order of teaching. LESSONS only ever grows at its end: what a player has learnt is kept by place
export const ALL = (1 << LESSONS.length) - 1, bit = (id) => 1 << LESSONS.findIndex((l) => l[0] === id);
// known: the lessons already learnt, one bit each. onDone(id, words, known) is called once for each new one.
export function makeCoach(known = 0, onDone = () => {}) {
  let turned = 0, held = 0, braked = 0, now = null, wait = 0, pumps = 0; const has = (id) => !!(known & bit(id)), learn = (id) => { if (has(id)) return; known |= bit(id); wait = 1.6; onDone(id, LESSONS.find((l) => l[0] === id)[2], known); if (now === id) now = null; };
  return {
    has, learn, get known() { return known; }, get done() { return known === ALL; }, get id() { return now; }, get goal() { return now && !(wait > 0) ? LESSONS.find((l) => l[0] === now)[1] : ''; }, get resting() { return wait > 0; },
    // s: the rider, inp: what the player pressed (not the help), ahead: { jump, rail } what is still to come on this mountain
    step(s, inp, dt, ahead = {}) {
      braked = inp.brake ? 1.2 : Math.max(0, braked - dt); wait = Math.max(0, wait - dt); if (s.mode === 'ground' && Math.abs(inp.steer) > 0.4 && s.speed > 3) { turned += dt; if (turned > 0.6) learn('steer'); }
      if (s.mode === 'air' && s.grab && s.grab !== SHIFTY) { held += dt; if (held > 0.3) learn('grab'); } else held = 0;
      if (s.mode === 'ground' || !now) now = ORDER.find((id) => !has(id) && (id === 'rail' ? ahead.rail : /grab|spin|flip/.test(id) ? ahead.jump : true)) || null; // never changed in the air
    },
    hear(e) {
      const t = e.data?.trick; if (e.type === 'takeoff' && e.data?.popped) learn('pop'); if (e.type === 'land' && t && t.landing !== 'bail') { if (Math.abs(t.spin) >= 180) learn('spin'); if (t.flips) learn('flip'); if (t.grab && t.grab !== SHIFTY && t.grabHold > 0.3) learn('grab'); }
      if (e.type === 'pump' && e.data?.k > 0.25 && ++pumps > 2) learn('pump'); if (e.type === 'butter' && e.data?.did) learn('butter');
      if (e.type === 'railoff') learn('rail'); if (e.type === 'slash' && braked > 0) learn('slash'); // meant, not a turn that happened to throw snow
    },
    // What to do this second, in the words of the thing in the player's hands; '' when it cannot be done yet. Words between stars are controls.
    // near: { eta: seconds to the next jump, on: in line with it, rail: a rail is close, open: nothing in the way }
    how(s, N, touch, near = {}) {
      if (wait > 0) return ''; const lip = near.on && near.eta < 1.2, soon = near.on && near.eta < 3.6, pop = touch ? 'Hold *the right side*' : `Hold *${N.pop}*`;
      if (s.mode === 'air') { const room = s.airT + s.ttl > 0.8 && s.airT > 0.1, late = s.ttl < 0.5; if (!room) return ''; if (late) return s.grab || s.keyed ? 'Let go and land' : '';
        if (now === 'grab') return s.grab ? 'Hold it' : touch ? 'Hold *a grab spot* now' : `Hold *${N.grab}* now`;
        if (now === 'spin') return s.keyed ? 'Keep holding. Let go before you land' : touch ? '*Swipe sideways and hold* now' : `Hold *${N.spinR}* now`;
        if (now === 'flip') return s.flipDir ? 'Hold it round' : s.airT + s.ttl > 1.3 ? (touch ? '*Swipe down and hold* now' : `Hold *${N.flip}* now`) : ''; return ''; }
      if (s.mode !== 'ground') return '';
      if (now === 'steer') return s.t > 0.8 ? `Turn with *${N.turn}*` : '';
      if (now === 'pop') return s.crouch > 0.93 ? 'Now let go' : s.hold > 0 ? 'Hold it. Longer is higher' : s.speed > 5 ? `${pop}, then let go to jump` : '';
      if (now === 'pump') return s.speed > 4 && !(near.on && near.eta < 1.6) ? pumps ? 'Again, in a steady beat. Dips give the most' : `Press *${N.pump || N.tweak}* once a second to pump for speed` : '';
      if (now === 'butter') return s.butter ? 'Let go to come round' : near.open && s.speed > 6 ? touch ? 'Press *Pump* and slide sideways to butter' : `Hold *${N.butter || N.spinR}* on the snow to butter` : '';
      if (now === 'rail' && near.rail) return `${pop}, let go, and land on it`;
      if (/grab|spin|flip/.test(now || '')) { if (lip) return s.crouch > 0.3 && near.eta < 0.3 ? 'Let go' : `${pop}. Let go at the edge`; if (soon) return now === 'grab' ? (touch ? 'In the air: hold *a grab spot*' : `In the air: hold *${N.grab}*`) : now === 'spin' ? (touch ? 'In the air: *swipe sideways and hold*' : `In the air: hold *${N.spinR}* to spin`) : (touch ? 'In the air: *swipe down and hold*' : `In the air: hold *${N.flip}* to flip`); return near.eta > 3.6 && near.guide ? 'Follow the arrows to the next jump' : ''; }
      if (now === 'slash' && near.open && s.speed > 8) return touch ? 'Pull *your left thumb down* and to one side' : (N.brake ? `Hold *${N.brake}* and *${N.left}* or *${N.right}*` : `Hold *${N.slash}*`);
      return '';
    },
  };
}

// After the lessons: the harder tricks, one idea for each jump, said on the way to it and in the air. An idea goes once it has been landed or has been shown three times.
const TWINS = [['grab', 'chicken salad', 11], ['indy', 'roast beef', 12], ['tail', 'seatbelt', 13], ['melon', 'truck driver', 14], ['rocket', 'bloody dracula', 15], ['crail', 'nuclear', 16]];
const did = (g) => (t) => t.grab === g || !!t.combo?.includes(g), IDEAS = [
  { id: 'twin11', met: did(11), say: (N, touch) => (touch ? 'Tap *a grab spot* twice and hold the second: a harder grab' : `Tap *${N.grab}* twice and hold the second: chicken salad`) },
  { id: 'combo', met: (t) => !!t.combo, say: (N, touch) => (touch ? 'Hold *one grab*, then *another*: both count' : `Hold *${N.grab}*, then *${N.indy || N.melon}*: both grabs count`) },
  { id: 'shifty', met: did(SHIFTY), say: (N, touch) => (touch ? 'No grab: *left thumb down* in the air for a shifty' : `No grab: hold *${N.tweak}* in the air for a shifty`) },
  { id: 'wind', met: (t) => t.spin >= 720, say: (N, touch) => (touch ? '*Swipe sideways and keep holding*: he winds up faster' : `Keep holding *${N.spinR}*: he winds up faster`) },
  ...TWINS.slice(1).map(([key, name, g]) => ({ id: `twin${g}`, met: did(g), say: (N, touch) => (touch || !N[key] ? '' : `Tap *${N[key]}* twice and hold the second: ${name}`) })),
];
export function makeIdeas() {
  const shown = {}, met = new Set(); let now = null, air = false;
  return {
    get id() { return now?.id || ''; },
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
