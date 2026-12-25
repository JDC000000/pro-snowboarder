// The host: a presenter with a microphone who turns up when you do something worth shouting about. Her pictures are cut from the real model (tests/host7.mjs), her voice is a computer's (tools/voice_build.py).
// makeHost({ sound }) gives { say(kind, t), el, family, stop() }. kinds: start, big, huge, named, glory, crash, caught, win; a named jump may add its kind: 'named:rail' or 'named:cliff', 'air', 'pipe', 'hip'.
// say() answers the line she took, or false when she is still talking. No line comes twice on one run; which line comes is counted, not drawn by chance.
export const LINES = [
  { id: 'start1', kind: 'start', say: 'Good morning, legend!', at: [0, 1.925] },
  { id: 'start2', kind: 'start', say: 'The mountain is all yours!', at: [2.175, 2.083] },
  { id: 'start3', kind: 'start', say: 'Smile, you\'re on TV!', at: [4.508, 1.987] },
  { id: 'big1', kind: 'big', say: 'Nice work!', at: [6.745, 1.417] },
  { id: 'big2', kind: 'big', say: 'Look at you go!', at: [8.412, 1.795] },
  { id: 'big3', kind: 'big', say: 'Smooth like butter!', at: [10.458, 1.949] },
  { id: 'big4', kind: 'big', say: 'You\'re the best!', at: [12.656, 1.388] },
  { id: 'big5', kind: 'big', say: 'Do that again!', at: [14.294, 1.953] },
  { id: 'huge1', kind: 'huge', say: 'Call me later!', at: [16.497, 2.204] },
  { id: 'huge2', kind: 'huge', say: 'Hook up your brother!', at: [18.951, 1.878] },
  { id: 'huge3', kind: 'huge', say: 'Are you kidding me?!', at: [21.079, 1.489] },
  { id: 'huge4', kind: 'huge', say: 'Somebody call your mom!', at: [22.818, 2.403] },
  { id: 'huge5', kind: 'huge', say: 'That was ridiculous!', at: [25.471, 1.739] },
  { id: 'cliff1', kind: 'named:cliff', say: 'Off the cliff! Woo!', at: [27.46, 2.055] },
  { id: 'air1', kind: 'named:air', say: 'You could see the ocean!', at: [29.766, 2.612] },
  { id: 'pipe1', kind: 'named:pipe', say: 'Up the wall we go!', at: [32.627, 1.729] },
  { id: 'hip1', kind: 'named:hip', say: 'Sideways! I love it!', at: [34.606, 2.245] },
  { id: 'rail1', kind: 'named:rail', say: 'Slide, baby, slide!', at: [37.101, 1.934] },
  { id: 'named1', kind: 'named', say: 'That one has a name!', at: [39.286, 2.934] },
  { id: 'glory1', kind: 'glory', say: 'Glory\'s forever!', at: [42.469, 1.602] },
  { id: 'glory2', kind: 'glory', say: 'Cheers, legend!', at: [44.321, 1.637], drink: 1 },
  { id: 'glory3', kind: 'glory', say: 'That one\'s on me!', at: [46.208, 1.752], drink: 1 },
  { id: 'glory4', kind: 'glory', say: 'A thousand more!', at: [48.211, 2.17] },
  { id: 'crash1', kind: 'crash', say: 'Oof! Snow in the teeth!', at: [50.631, 1.781] },
  { id: 'crash2', kind: 'crash', say: 'Shake it off, sunshine!', at: [52.662, 1.886] },
  { id: 'crash3', kind: 'crash', say: 'I felt that from here!', at: [54.797, 2.318] },
  { id: 'caught1', kind: 'caught', say: 'The crew got you!', at: [57.366, 2.035] },
  { id: 'caught2', kind: 'caught', say: 'Snow pile! Everybody in!', at: [59.651, 2.357] },
  { id: 'caught3', kind: 'caught', say: 'They only wanted a photo!', at: [62.258, 2.222] },
  { id: 'win1', kind: 'win', say: 'And that\'s how it\'s done!', at: [64.73, 1.949] },
  { id: 'win2', kind: 'win', say: 'We have a winner!', at: [66.929, 1.873] },
  { id: 'win3', kind: 'win', say: 'Drinks are on you!', at: [69.052, 2.097], drink: 1 },
  { id: 'start4', kind: 'start', say: 'Welcome to the big show!', at: [71.398, 1.927] },
  { id: 'start5', kind: 'start', say: 'Weekends in Whistler, baby!', at: [73.575, 2.058] },
  { id: 'start6', kind: 'start', say: 'Drop in and show off!', at: [75.883, 1.736] },
  { id: 'start7', kind: 'start', say: 'The judges are awake. Barely!', at: [77.869, 2.512] },
  { id: 'big6', kind: 'big', say: 'You see the steeze on that?!', at: [80.631, 2.233] },
  { id: 'big7', kind: 'big', say: 'Fat nugs, nice air!', at: [83.114, 1.787], adult: 1 },
  { id: 'big8', kind: 'big', say: 'Crisper than a bottle of Dom!', at: [85.15, 3.25], drink: 1 },
  { id: 'big9', kind: 'big', say: 'Nice one!', at: [88.65, 1.497] },
  { id: 'big10', kind: 'big', say: 'Can\'t get hurt in the air!', at: [90.397, 2.129] },
  { id: 'big11', kind: 'big', say: 'Spin to win!', at: [92.775, 1.809] },
  { id: 'big12', kind: 'big', say: 'Drink the juice!', at: [94.834, 1.579] },
  { id: 'big13', kind: 'big', say: 'Buttery. So buttery!', at: [96.663, 1.906] },
  { id: 'big14', kind: 'big', say: 'Stomped it!', at: [98.819, 1.612] },
  { id: 'big15', kind: 'big', say: 'That\'s going in the video!', at: [100.681, 1.801] },
  { id: 'big16', kind: 'big', say: 'Cleaner than my kitchen!', at: [102.732, 1.842] },
  { id: 'big17', kind: 'big', say: 'Style for miles!', at: [104.824, 1.719] },
  { id: 'big18', kind: 'big', say: 'Somebody\'s feeling it now!', at: [106.793, 2.256] },
  { id: 'big19', kind: 'big', say: 'Grab it like you mean it!', at: [109.299, 1.712] },
  { id: 'big20', kind: 'big', say: 'Bolts! All four bolts!', at: [111.261, 1.814] },
  { id: 'big21', kind: 'big', say: 'Put that on a poster!', at: [113.324, 1.759] },
  { id: 'big22', kind: 'big', say: 'Smoother than jazz!', at: [115.334, 1.713] },
  { id: 'big23', kind: 'big', say: 'Silky. Like my hair!', at: [117.297, 1.847] },
  { id: 'huge6', kind: 'huge', say: 'Someone\'s getting laid tonight!', at: [119.394, 2.361], adult: 1 },
  { id: 'huge7', kind: 'huge', say: 'Hung like a chimpanzee in Vegas!', at: [122.006, 3.949], adult: 1 },
  { id: 'huge8', kind: 'huge', say: 'Biggest air of the day!', at: [126.204, 2.566] },
  { id: 'huge9', kind: 'huge', say: 'Call air traffic control!', at: [129.02, 2.455] },
  { id: 'huge10', kind: 'huge', say: 'Did you pack a lunch?!', at: [131.725, 2.12] },
  { id: 'huge11', kind: 'huge', say: 'My wig just flew off!', at: [134.096, 2.605] },
  { id: 'huge12', kind: 'huge', say: 'That should be illegal!', at: [136.95, 1.623] },
  { id: 'huge13', kind: 'huge', say: 'The crowd is losing it!', at: [138.824, 2.767] },
  { id: 'huge14', kind: 'huge', say: 'I need to sit down!', at: [141.84, 2.079] },
  { id: 'huge15', kind: 'huge', say: 'Marry me!', at: [144.17, 2.583] },
  { id: 'huge16', kind: 'huge', say: 'Bigger than my hair!', at: [147.003, 1.932] },
  { id: 'huge17', kind: 'huge', say: 'Send it to the moon!', at: [149.185, 1.656] },
  { id: 'glory5', kind: 'glory', say: 'Bottoms up, champ!', at: [151.091, 1.681], drink: 1 },
  { id: 'glory6', kind: 'glory', say: 'Hydration is key!', at: [153.022, 2.468] },
  { id: 'glory7', kind: 'glory', say: 'Straight from the tap of legends!', at: [155.74, 2.208], drink: 1 },
  { id: 'glory8', kind: 'glory', say: 'That\'s breakfast sorted!', at: [158.198, 1.983], drink: 1 },
  { id: 'glory9', kind: 'glory', say: 'One for the road rash!', at: [160.431, 1.882], drink: 1 },
  { id: 'glory10', kind: 'glory', say: 'Sip it, don\'t rip it!', at: [162.563, 1.706], drink: 1 },
  { id: 'glory11', kind: 'glory', say: 'Glory in a glass!', at: [164.519, 1.691] },
  { id: 'glory12', kind: 'glory', say: 'Thirsty work, isn\'t it?', at: [166.46, 1.755] },
  { id: 'crash4', kind: 'crash', say: 'Biggest error of the day!', at: [168.465, 2.705] },
  { id: 'crash5', kind: 'crash', say: 'Yard sale!', at: [171.421, 2.537] },
  { id: 'crash6', kind: 'crash', say: 'That\'s gonna buff right out!', at: [174.208, 1.999] },
  { id: 'crash7', kind: 'crash', say: 'Ten points for the snow angel!', at: [176.457, 2.298] },
  { id: 'crash8', kind: 'crash', say: 'Ouch. Walk it off, champ!', at: [179.005, 2.088] },
  { id: 'crash9', kind: 'crash', say: 'Gravity: one. You: zero!', at: [181.342, 2.374] },
  { id: 'crash10', kind: 'crash', say: 'We\'ll edit that out!', at: [183.967, 2.383] },
  { id: 'crash11', kind: 'crash', say: 'Was that on purpose?', at: [186.6, 1.762] },
  { id: 'crash12', kind: 'crash', say: 'Rag doll! Rag doll!', at: [188.611, 2.156] },
  { id: 'caught4', kind: 'caught', say: 'Group hug!', at: [191.018, 1.573] },
  { id: 'caught5', kind: 'caught', say: 'You\'re it!', at: [192.84, 1.496] },
  { id: 'caught6', kind: 'caught', say: 'You slowed down on purpose!', at: [194.586, 2.346] },
  { id: 'caught7', kind: 'caught', say: 'Too slow, Romeo!', at: [197.182, 1.673] },
  { id: 'win4', kind: 'win', say: 'Party\'s at the bottom!', at: [199.106, 1.792] },
  { id: 'win5', kind: 'win', say: 'Give that rider a hot tub!', at: [201.147, 2.002] },
  { id: 'win6', kind: 'win', say: 'What a run! What hair!', at: [203.4, 1.746] },
  { id: 'win7', kind: 'win', say: 'Same time next weekend?', at: [205.396, 2.072] },
  { id: 'cliff2', kind: 'named:cliff', say: 'Who needs an elevator?', at: [207.718, 1.717] },
  { id: 'cliff3', kind: 'named:cliff', say: 'Don\'t look down!', at: [209.685, 2.366] },
  { id: 'air2', kind: 'named:air', say: 'Save some sky for us!', at: [212.301, 1.897] },
  { id: 'air3', kind: 'named:air', say: 'Hang time for days!', at: [214.448, 1.86] },
  { id: 'air4', kind: 'named:air', say: 'Clear the runway!', at: [216.558, 1.568] },
  { id: 'pipe2', kind: 'named:pipe', say: 'Up, up and hooray!', at: [218.376, 1.625] },
  { id: 'hip2', kind: 'named:hip', say: 'Hips don\'t lie!', at: [220.252, 1.76] },
  { id: 'rail2', kind: 'named:rail', say: 'Metal! Pure metal!', at: [222.262, 1.742] },
  { id: 'named2', kind: 'named', say: 'Locals only? Not anymore!', at: [224.253, 2.487] },
  { id: 'named3', kind: 'named', say: 'That one\'s in the guidebook!', at: [226.99, 1.795] },
  { id: 'fizz1', kind: 'fizz', say: 'Champagne shower!', at: [229.035, 1.935], drink: 1 },
  { id: 'fizz2', kind: 'fizz', say: 'Who popped the good stuff?!', at: [231.221, 1.84], drink: 1 },
  { id: 'fizz3', kind: 'fizz', say: 'Straight through the falls!', at: [233.311, 1.783] },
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
const mixed = (id) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
export function pickLine(kind, family, said, used = new Set()) { // said: { id: how many times ever }. used: what she has said on this run, and will not say again before the next one
  const k = String(kind).split(':')[0], fit = LINES.filter((l) => !used.has(l.id) && !(family && (l.drink || l.adult))), own = fit.filter((l) => l.kind === kind); let list = own.length ? own : fit.filter((l) => l.kind === k); if (!list.length && /^(named|huge|fizz)$/.test(k)) list = fit.filter((l) => l.kind === 'big');
  const l = list.sort((a, b) => (said[a.id] || 0) - (said[b.id] || 0) || mixed(a.id) - mixed(b.id))[0]; if (!l) return null; said[l.id] = (said[l.id] || 0) + 1; used.add(l.id); return l;
}
export function makeHost({ sound = null } = {}) {
  const el = document.createElement('div'); el.className = 'host'; el.setAttribute('role', 'status'); el.innerHTML = '<i aria-hidden="true"></i><p></p>'; if (!document.getElementById('host-css')) { const s = document.createElement('style'); s.id = 'host-css'; s.textContent = CSS; document.head.append(s); }
  for (const n of ['host', 'host-family']) new Image().src = `${base}${n}.webp`; sound?.loadVoice?.(`${base}voice-host.mp3`);
  const said = {}, used = new Set(); for (const l of LINES) if ((mixed(l.id) + new Date().getDate()) % 3 === 0) said[l.id] = 1; // not the same first words every day
  let off = 0, busy = false, family = false;
  const shut = () => { busy = false; el.classList.remove('on'); };
  return { el, LINES, get family() { return family; }, set family(v) { family = !!v; el.classList.toggle('family', family); }, get busy() { return busy; },
    say(kind) { if (busy) return false; const l = pickLine(kind, family, said, used); if (!l) return false; busy = true; el.lastChild.textContent = l.say; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); sound?.voice?.(l.at[0], l.at[1]); clearTimeout(off); off = setTimeout(shut, Math.max(SHOW, l.at[1] + 0.4) * 1000); return l; },
    fresh() { used.clear(); }, // a new run
    stop() { clearTimeout(off); shut(); sound?.voice?.(null); } };
}
