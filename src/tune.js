// The hidden tuning panel: a slider for every number in config.js. T opens it.
import { CFG, DEFAULTS, saveTune, resetTune, applyTune, changedTune } from './config.js';

const GROUPS = {
  Riding: ['turnTight', 'turnWide', 'gripMax', 'gripFlat', 'gripEdge', 'edgeRate', 'edgeRateFast', 'edgeMaxDeg', 'carveKeep', 'skidLoss', 'fallSeek', 'brake', 'brakeTurn', 'mu', 'muTrees', 'drag', 'dragTuck', 'g', 'legs', 'compress'],
  'Pop and air': ['popMax', 'popMin', 'popCharge', 'popLate', 'windTime', 'windWait', 'spinMax', 'spinAdd', 'spinBrake', 'spinCap', 'spinKey', 'corkMax', 'spot', 'spotTime', 'planTime', 'popRest', 'pitchFollow', 'airDrag', 'grabReach', 'tweakTime', 'minAir'],
  Landing: ['cleanErrDeg', 'cleanImpact', 'sketchErrDeg', 'sketchImpact', 'landLoss', 'sketchKeep', 'bailTime', 'bailSlow', 'bailSpeed'],
  'Trick score': ['wGrab', 'wLand', 'wSize', 'wControl', 'wSpin', 'tasteMethod', 'tasteIndy', 'tasteTail', 'tasteNose'],
  'Run score': ['rTricks', 'rLine', 'rFlow', 'rVariety', 'rSlash', 'bailCost', 'plainAir', 'fullAir', 'turnShare'],
  Camera: ['camBack', 'camUp', 'camStiff', 'camFov', 'camFovFast', 'camRoll'],
};
const LABEL = { turnTight: 'Tightest turn (m)', turnWide: 'Widest turn (m)', gripMax: 'Edge hold', gripFlat: 'Flat base grip', gripEdge: 'Edge grip', edgeRate: 'Edge speed', edgeRateFast: 'Edge speed, going fast', edgeMaxDeg: 'Lean (degrees)', carveKeep: 'Speed kept in a carve', skidLoss: 'Speed lost skidding', fallSeek: 'Pull to the fall line', brake: 'Speed check', brakeTurn: 'Steer while sliding', mu: 'Snow friction', muTrees: 'Friction in the trees', drag: 'Air drag', dragTuck: 'Air drag, tucked', g: 'Gravity', legs: 'Knees soak up bumps (m)', compress: 'Speed lost in dips',
  popMax: 'Full pop', popMin: 'Smallest pop', popCharge: 'Time to load a pop (s)', popRest: 'Rest between pops (s)', plainAir: 'Drop with no trick keeps', popLate: 'Late pop grace (s)', windTime: 'Time to wind up (s)', windWait: 'Turn ignored before a wind-up (s)', spinMax: 'Spin speed', spinAdd: 'Extra spin in the air', spinBrake: 'Stop a spin', spinCap: 'Fastest spin', spinKey: 'Spin with Q and E', corkMax: 'Cork tilt', spot: 'Landing help', spotTime: 'Landing help starts (s)', planTime: 'Spin timing help starts (s)', fullAir: 'Air for full marks (s)', turnShare: 'Turning for full marks', pitchFollow: 'Nose follows flight', airDrag: 'Air drag in flight', grabReach: 'Time to reach a grab (s)', tweakTime: 'Time to tweak (s)', minAir: 'Shortest trick (s)',
  cleanErrDeg: 'Clean: angle off (degrees)', cleanImpact: 'Clean: hardest hit', sketchErrDeg: 'Sketchy: angle off (degrees)', sketchImpact: 'Sketchy: hardest hit', landLoss: 'Speed lost landing', sketchKeep: 'Speed kept, sketchy', bailTime: 'Time on the ground (s)', bailSlow: 'Slide to a stop', bailSpeed: 'Speed standing up',
  wGrab: 'Grab', wLand: 'Landing', wSize: 'Size', wControl: 'Control', wSpin: 'Spin', tasteMethod: 'Method', tasteIndy: 'Indy', tasteTail: 'Tail', tasteNose: 'Nose', rTricks: 'Best three tricks', rLine: 'Line', rFlow: 'Flow', rVariety: 'Variety', rSlash: 'Slashes', bailCost: 'Points per fall',
  camBack: 'Distance', camUp: 'Height', camStiff: 'Tightness', camFov: 'Lens, slow', camFovFast: 'Lens, fast', camRoll: 'Roll in turns' };

export function makeTunePanel(el) {
  const rows = {}; let built = false; const fmt = (v) => String(+v.toPrecision(3)); const text = document.createElement('textarea'); const note = document.createElement('p');
  const sync = () => { for (const k in rows) { rows[k].i.value = CFG[k]; rows[k].o.textContent = fmt(CFG[k]); rows[k].r.classList.toggle('changed', CFG[k] !== DEFAULTS[k]); } text.value = JSON.stringify(changedTune()); };
  function build() {
    built = true; const h = document.createElement('h2'); h.textContent = 'Tuning'; el.append(h);
    for (const g in GROUPS) {
      const d = document.createElement('details'), s = document.createElement('summary'); s.textContent = g; d.append(s); d.open = g === 'Riding' || g === 'Pop and air'; el.append(d);
      for (const k of GROUPS[g]) {
        const r = document.createElement('label'), n = document.createElement('span'), i = document.createElement('input'), o = document.createElement('output'), v = DEFAULTS[k];
        n.textContent = LABEL[k]; i.type = 'range'; i.id = `tune-${k}`; i.min = 0; i.max = k === 'spot' ? 20 : +(v * 2.5).toPrecision(3); i.step = +(v / 100).toPrecision(1); i.addEventListener('input', () => { CFG[k] = +i.value; saveTune(); sync(); });
        r.append(n, i, o); d.append(r); rows[k] = { i, o, r };
      }
    }
    const b = (t, f) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.addEventListener('click', f); return x; }, bar = document.createElement('div'); bar.className = 'bar';
    text.rows = 3; text.spellcheck = false; text.setAttribute('aria-label', 'Settings as text'); note.setAttribute('role', 'status');
    bar.append(b('Reset all', () => { resetTune(); sync(); note.textContent = 'Back to the defaults.'; }), b('Copy settings', () => { text.select(); navigator.clipboard?.writeText(text.value).then(() => { note.textContent = 'Copied.'; }, () => { note.textContent = 'Select the text below and copy it.'; }); }),
      b('Load text', () => { try { const o = JSON.parse(text.value); resetTune(); applyTune(o); saveTune(); sync(); note.textContent = 'Loaded.'; } catch { note.textContent = 'That text is not a settings export.'; } }));
    el.append(bar, note, text);
  }
  return { toggle() { if (!built) build(); el.hidden = !el.hidden; sync(); return !el.hidden; }, get open() { return !el.hidden; } };
}

// Chooses how many pixels to draw. Looks at a second of frames at a time, so one slow frame changes nothing. step(seconds) answers a new pixel ratio, or 0 for no change.
// Some screens only ever show 30 pictures a second (a laptop saving power, some televisions). There fewer pixels do not help: after two tries without a gain the pixels come back and 30 becomes the goal.
export function makePacer(max, min = 0.6) {
  let pr = max, buf = [], tries = 0, from = 0, base = 60, bad = 0, fast = 0, good = 0; const mid = (l, k) => l[Math.floor((l.length - 1) * k)];
  return {
    get ratio() { return pr; }, get held() { return base === 30; }, get weak() { return bad >= 4; }, get easy() { return good >= 60; }, // weak: slow even at the fewest pixels. easy: a minute of smooth frames with all of them
    step(dt) {
      if (!(dt > 0) || dt > 0.25) return 0; buf.push(dt); if (buf.length < 45) return 0; const l = buf.sort((a, b) => a - b), m = mid(l, 0.5), even = mid(l, 0.1) > 0.029 && mid(l, 0.9) < 0.0375 && m > 0.0315 && m < 0.0352; buf = [];
      if (base === 30 && m < 0.024) base = 60; const slow = m > (base === 30 ? 0.038 : 0.0205);
      if (!slow) { tries = 0; bad = Math.max(0, bad - 1); fast++; if (pr >= max && base === 60) good++; if (fast >= 20 && pr < max) { fast = 0; pr = Math.min(max, pr * 1.12); return pr; } return 0; }
      fast = 0; good = 0; if (tries >= 2 && even && m > from * 0.92) { base = 30; tries = 0; bad = 0; if (pr < max) { pr = max; return pr; } return 0; }
      if (!tries) from = m; if (pr <= min) { bad++; return 0; } tries++; pr = Math.max(min, pr * 0.85); return pr;
    },
  };
}
// What this machine did last time, kept as one number: 0 full picture, 1 light because full was too slow, 2 full again after light was easy, 3 light for good.
export const nextPicture = (was, pacer) => (pacer.weak ? { 0: 1, 2: 3 }[was] ?? was : pacer.easy && was === 1 ? 2 : was);
