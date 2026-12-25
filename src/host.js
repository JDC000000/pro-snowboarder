// The host: a presenter with a microphone who turns up when you do something worth shouting about. Her pictures are cut from the real model (tests/host7.mjs), her voice is a computer's (tools/voice_build.py).
// makeHost({ sound }) gives { say(kind, t), el, family, stop() }. kinds: start, big, huge, named, glory, crash, caught, win; a named jump may add its kind: 'named:rail' or 'named:cliff', 'air', 'pipe', 'hip'.
// say() answers the line she took, or false when she is still talking. The same kind never says the same thing twice in a row; which line comes is counted, not drawn by chance.
export const LINES = [
  { id: 'start1', kind: 'start', say: 'Good morning, legend!', at: [0.0, 1.926] },
  { id: 'start2', kind: 'start', say: 'The mountain is all yours!', at: [2.176, 2.083] },
  { id: 'start3', kind: 'start', say: 'Smile, you\'re on TV!', at: [4.509, 1.987] },
  { id: 'big1', kind: 'big', say: 'Nice work!', at: [6.745, 1.417] },
  { id: 'big2', kind: 'big', say: 'Look at you go!', at: [8.413, 1.795] },
  { id: 'big3', kind: 'big', say: 'Smooth like butter!', at: [10.458, 1.949] },
  { id: 'big4', kind: 'big', say: 'You\'re the best!', at: [12.657, 1.388] },
  { id: 'big5', kind: 'big', say: 'Do that again!', at: [14.295, 1.952] },
  { id: 'huge1', kind: 'huge', say: 'Call me later!', at: [16.497, 2.204] },
  { id: 'huge2', kind: 'huge', say: 'Hook up your brother!', at: [18.951, 1.876] },
  { id: 'huge3', kind: 'huge', say: 'Are you kidding me?!', at: [21.078, 1.489] },
  { id: 'huge4', kind: 'huge', say: 'Somebody call your mom!', at: [22.817, 2.403] },
  { id: 'huge5', kind: 'huge', say: 'That was ridiculous!', at: [25.47, 1.739] },
  { id: 'cliff1', kind: 'named:cliff', say: 'Off the cliff! Woo!', at: [27.459, 2.055] },
  { id: 'air1', kind: 'named:air', say: 'You could see the ocean!', at: [29.764, 2.611] },
  { id: 'pipe1', kind: 'named:pipe', say: 'Up the wall we go!', at: [32.625, 1.729] },
  { id: 'hip1', kind: 'named:hip', say: 'Sideways! I love it!', at: [34.604, 2.245] },
  { id: 'rail1', kind: 'named:rail', say: 'Slide, baby, slide!', at: [37.099, 1.934] },
  { id: 'named1', kind: 'named', say: 'That one has a name!', at: [39.283, 2.934] },
  { id: 'glory1', kind: 'glory', say: 'Glory\'s forever!', at: [42.467, 1.602] },
  { id: 'glory2', kind: 'glory', say: 'Cheers, legend!', at: [44.319, 1.637], drink: 1 },
  { id: 'glory3', kind: 'glory', say: 'That one\'s on me!', at: [46.206, 1.752], drink: 1 },
  { id: 'glory4', kind: 'glory', say: 'A thousand more!', at: [48.208, 2.17] },
  { id: 'crash1', kind: 'crash', say: 'Oof! Snow in the teeth!', at: [50.628, 1.78] },
  { id: 'crash2', kind: 'crash', say: 'Shake it off, sunshine!', at: [52.659, 1.886] },
  { id: 'crash3', kind: 'crash', say: 'I felt that from here!', at: [54.795, 2.318] },
  { id: 'caught1', kind: 'caught', say: 'The crew got you!', at: [57.363, 2.035] },
  { id: 'caught2', kind: 'caught', say: 'Snow pile! Everybody in!', at: [59.648, 2.357] },
  { id: 'caught3', kind: 'caught', say: 'They only wanted a photo!', at: [62.255, 2.222] },
  { id: 'win1', kind: 'win', say: 'And that\'s how it\'s done!', at: [64.727, 1.949] },
  { id: 'win2', kind: 'win', say: 'We have a winner!', at: [66.926, 1.874] },
  { id: 'win3', kind: 'win', say: 'Drinks are on you!', at: [69.05, 2.097], drink: 1 },
];
const base = new URL('../assets/', import.meta.url).href, N = 12, SHOW = 2.5;
const CSS = `
.host{position:absolute;left:var(--l,3vw);bottom:var(--host-b,calc(56*var(--u)));display:flex;align-items:flex-end;pointer-events:none;transform:translateX(calc(-100% - 6vw));opacity:0;transition:transform .32s cubic-bezier(.3,0,.8,.3),opacity .2s .15s;will-change:transform}
.host.on{transform:none;opacity:1;transition:transform .42s cubic-bezier(.2,1.35,.4,1),opacity .1s}
.host i{position:relative;flex:none;width:calc(360*var(--u));height:calc(420*var(--u));border-radius:calc(28*var(--u));background:radial-gradient(circle at 62% 40%,#ffd98a 0 21%,#ff9a3d 21.6% 33%,transparent 33.6%),linear-gradient(#4b2a7b,#ff2e7e 58%,#ff8a2b);box-shadow:0 0 0 calc(7*var(--u)) var(--cream,#fff7ea),0 0 0 calc(13*var(--u)) var(--ink,#170b2b);overflow:hidden}
.host i::after{content:"";position:absolute;left:calc(14*var(--u));bottom:0;width:calc(332*var(--u));height:calc(415*var(--u));background:url(${base}host.webp) 0 100%/${N * 100}% 100% no-repeat;transform-origin:50% 100%}
.host.family i::after{background-image:url(${base}host-family.webp)}
.host.on i::after{animation:host-talk 1.05s steps(${N - 1}) infinite alternate,host-in .5s cubic-bezier(.2,1.5,.4,1)}
@keyframes host-talk{to{background-position:100% 100%}}@keyframes host-in{from{transform:translateY(14%) rotate(-3deg)}}
.host p{margin:0 0 calc(84*var(--u)) calc(26*var(--u));max-width:calc(640*var(--u));font:400 calc(96*var(--u))/.94 "Washed Brush","Washed Heavy",cursive;color:var(--cream,#fff7ea);-webkit-text-stroke:.13em var(--ink,#170b2b);paint-order:stroke fill;transform:rotate(-4deg);transform-origin:0 100%;text-wrap:balance}
.host.on p{animation:host-words .3s .16s cubic-bezier(.2,1.6,.4,1) both}@keyframes host-words{from{opacity:0;transform:rotate(-9deg) scale(.6)}}
.calm .host.on i::after,.calm .host.on p{animation:none}
#hud:has(.threat:not([hidden])) .host{bottom:calc(230*var(--u))}#hud:has(#rew:not([hidden])) .host,#hud.under .host{visibility:hidden}
@media (max-aspect-ratio:1/1){.host{bottom:auto;top:calc(420*var(--u))}.host i{width:calc(250*var(--u));height:calc(292*var(--u))}.host i::after{left:calc(8*var(--u));width:calc(234*var(--u));height:calc(292*var(--u))}.host p{font-size:calc(72*var(--u));max-width:calc(480*var(--u))}}
.touch .host{bottom:auto;top:calc(300*var(--u))}
@media (prefers-reduced-motion:reduce){.host,.host.on{transition:opacity .2s;transform:none}.host.on i::after,.host.on p{animation:none}}`;
export function pickLine(kind, family, said) { // said: { kind: how many times }, the only memory there is
  const [k, sub] = String(kind).split(':'), fit = LINES.filter((l) => !(family && l.drink)), own = sub && fit.filter((l) => l.kind === kind); let list = own?.length ? own : fit.filter((l) => l.kind === k); if (k === 'named' && !own?.length) list = [...list, ...fit.filter((l) => l.kind === 'big')];
  if (!list.length) return null; const n = said[kind] || 0; said[kind] = n + 1; return list[n % list.length];
}
export function makeHost({ sound = null } = {}) {
  const el = document.createElement('div'); el.className = 'host'; el.setAttribute('role', 'status'); el.innerHTML = '<i aria-hidden="true"></i><p></p>'; if (!document.getElementById('host-css')) { const s = document.createElement('style'); s.id = 'host-css'; s.textContent = CSS; document.head.append(s); }
  for (const n of ['host', 'host-family']) new Image().src = `${base}${n}.webp`; sound?.loadVoice?.(`${base}voice-host.mp3`);
  const said = { start: new Date().getDate() % 3 }; let off = 0, busy = false, family = false;
  const shut = () => { busy = false; el.classList.remove('on'); };
  return { el, LINES, get family() { return family; }, set family(v) { family = !!v; el.classList.toggle('family', family); }, get busy() { return busy; },
    say(kind) { if (busy) return false; const l = pickLine(kind, family, said); if (!l) return false; busy = true; el.lastChild.textContent = l.say; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); sound?.voice?.(l.at[0], l.at[1]); clearTimeout(off); off = setTimeout(shut, Math.max(SHOW, l.at[1] + 0.4) * 1000); return l; },
    stop() { clearTimeout(off); shut(); sound?.voice?.(null); } };
}
