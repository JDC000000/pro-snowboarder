// The points game on top of the style score. A landed trick is yours at once; the multiplier's extra on top of it rides in the chain until it is banked.
// Good riding fills the hype meter. Plain numbers, stepped with the ride, so a replayed ride scores the same.
export const CHAIN_TIME = 9, MULT_MAX = 6, HOLD = 6, CASH = 2.4; // HOLD: after this many tricks the chain banks itself and the multiplier carries on. CASH: ride clean and quiet this long and it is banked, for one step of the multiplier
const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const key = (t) => (t.sig ? 'sig' : t.rail ? `${t.rail.name}|${t.rail.on}|${t.rail.out}|${t.grab}|${t.flips}` : `${t.grab}|${t.spin}|${t.flips * t.flipDir}`);
const shape = (t) => (t.sig ? 'sig' : t.rail ? 'rail' : t.flips ? `flip${t.flips * t.flipDir}` : t.spin ? `spin${Math.min(720, t.spin)}` : 'grab'); // the same thing with another hand on the board
// How much of an air it was: 0 for a hop or a pop on flat snow, 1 off a real take-off. A trick with no height noted counts in full.
export const sizeOf = (t) => (t.rail ? 1 : t.high === undefined ? 1 : c01((t.high - 1.25) / 0.7) * c01((t.airTime - 0.75) / 0.4));
export function makeHype(emit) {
  const h = { points: 0, hype: 0, ready: false, chain: { pot: 0, n: 0, mult: 1, left: 0, held: 0, calm: 0, last: '', lastT: -99, links: 0, seen: [] }, best: 0, longest: 0, signatures: 0, seen: {}, kinds: {}, paid: 0 };
  const c = h.chain, clear = () => { c.pot = 0; c.n = 0; c.mult = 1; c.left = 0; c.held = 0; c.calm = 0; c.last = ''; c.lastT = -99; c.links = 0; c.seen = []; h.paid = 0; }, ten = (v) => Math.round(v / 10) * 10;
  Object.defineProperty(h, 'risk', { get: () => ten(c.pot * (c.mult - 1)) }); // what a fall would cost, before the half you keep
  h.fill = (k, t) => { h.hype = Math.min(1, h.hype + k); if (h.hype >= 1 && !h.ready) { h.ready = true; emit('ready', t); } };
  // Pays the extra. all: the chain is over. The event says what the whole chain has made, and how much of it is new.
  h.bank = (t, all = true) => { if (!c.pot) { if (all) clear(); return; } const extra = h.risk; h.points += extra; h.paid += ten(c.pot * c.mult); h.best = Math.max(h.best, h.paid); h.longest = Math.max(h.longest, c.n); emit('bank', t, { points: extra, whole: h.paid, mult: c.mult, n: c.n, going: !all }); if (all) clear(); else { c.pot = 0; c.held = 0; } };
  // Going from one kind of thing straight to another (air, slash, rail, flip) is a line, and a line pays: a step of the multiplier every second link.
  const link = (what, t) => { const quick = c.last && c.last !== what && t - c.lastT < 4.5; c.last = what; c.lastT = t; c.calm = 0; if (!quick || !c.n) return; c.links++; if (c.links % 2 === 0 && c.mult < MULT_MAX) c.mult++; emit('link', t, { n: c.links, mult: c.mult, to: what }); };
  Object.defineProperty(c, 'cash', { get: () => (c.pot && c.mult > 1 ? c01(c.calm / CASH) : 0) }); // how close a clean cruise is to banking it, for the screen
  h.trick = (tr, t) => { // a landed trick with something in it
    if (!(tr.grab || tr.spin || tr.flips || tr.rail) || tr.score <= 0) return;
    const sort = tr.rail ? 'rail' : tr.flips ? 'flip' : tr.spin ? 'spin' : 'grab', id = key(tr), sh = shape(tr), fresh = !c.seen.includes(id), clean = tr.landing === 'clean', old = h.seen[id] || 0, was = h.kinds[sh] || 0, size = sizeOf(tr), big = tr.rail ? tr.score >= 12 : size > 0.3;
    // a trick pays less every time it comes back, and so does its shape. A sketchy landing or a bump you did not jump off pays half, a hop or hands grabbing at everything next to nothing
    const worth = (tr.popped === false && !tr.rail ? 0.5 : 1) * (clean ? 1 : 0.5) * Math.pow(0.6, old) * (tr.rail ? Math.pow(0.9, was) : was > 1 ? Math.pow(0.72, was - 1) : 1) / (1 + 0.6 * Math.max(0, (tr.fidget || 0) - 1)) * (tr.rail ? 1 : Math.max(0.3, c01((tr.score - 10) / 28))) * (big ? 0.35 + 0.65 * size : 0.06) * (big ? tr.near || 1 : 1) * (big && clean && !tr.rail ? 1 + 0.12 * Math.min(2.5, tr.spin / 360) + 0.1 * Math.min(2, tr.flips || 0) : 1); // near: the slide was right behind. The risk in a spin or a flip is paid here, a little; the style score still puts the grab first
    h.seen[id] = old + 1; if (big) h.kinds[sh] = was + 1; const base = Math.min(big ? 1e9 : 50, ten(tr.score * (tr.rail ? 16 : 10) * (tr.sig ? 2 : 1) * worth)); h.points += base; if (base) emit('safe', t, { points: base, big, near: tr.near || 1 });
    if (!big) { c.left -= 2; return; } // a hop is not a link: it adds nothing to the chain, and hopping about lets one run out sooner
    if (c.held >= HOLD) h.bank(t, false); c.seen.push(id); c.n++; c.held++; c.pot += base; h.longest = Math.max(h.longest, c.n);
    if (fresh && clean && c.n > 1 && was < 3 && tr.score >= (tr.rail ? 12 : 30) && (c.mult < 3 || c.last !== sort)) c.mult = Math.min(MULT_MAX, c.mult + 1); // only something new with some size to it, landed clean, raises the multiplier; past three it must also be another kind of trick than the last
    c.left = clean ? CHAIN_TIME : CHAIN_TIME * 0.5; if (clean && tr.score >= (tr.rail ? 22 : 34) && (tr.fidget || 0) < 3) link(sort, t); if (tr.sig) h.signatures++; else h.fill(tr.score / 100 * worth * (clean ? 0.45 : 0.15), t);
  };
  h.slash = (t) => { h.fill(0.05, t); if (c.n) { const late = t - (h.slashT ?? -9) < 1.5; h.slashT = t; if (late) return; link('slash', t); c.pot += 50; h.points += 50; c.left = Math.min(CHAIN_TIME, c.left + 2); } };
  h.bonus = (n, t, kind = 'escaped') => { if (n <= 0) return; h.points += n; emit('bonus', t, { points: n, kind }); };
  h.spend = () => { h.hype = 0; h.ready = false; };
  h.fall = () => { const risk = h.risk, kept = ten(risk / 2); h.points += kept; h.best = Math.max(h.best, h.paid + c.pot + kept); clear(); h.hype *= 0.5; h.ready = false; return { lost: risk - kept, kept }; }; // the tricks stay yours, half of the extra goes
  h.wipe = (was, floor = 0) => { const risk = h.risk, keep = Math.min(h.points, Math.max(floor, was?.points ?? 0)), lost = h.points - keep + risk; h.points = keep; h.best = Math.min(h.best, was?.best ?? 0); h.longest = Math.min(h.longest, was?.longest ?? 0); clear(); h.hype = 0; h.ready = false; return { lost, kept: keep }; }; // buried: everything made since the slide let go, and the open chain. floor: a star already on the screen is never taken back
  h.step = (dt, s) => { if (c.n) { const quiet = s.mode === 'ground' && s.speed > 8 && Math.abs(s.edge) < 0.35 && s.slide < 0.1 && !s.hold; c.calm = quiet ? c.calm + dt : s.mode === 'ground' ? Math.max(0, c.calm - 2 * dt) : 0; if (c.calm >= CASH && c.pot && c.mult > 1) { h.bank(s.t, false); c.mult--; c.calm = 0; } }
    if (s.mode === 'ground' && c.n) { c.left -= dt; if (c.left <= 0) { if (c.pot) h.bank(s.t); else clear(); } } if (s.mode === 'ground' && s.speed > 18) h.fill(0.009 * dt, s.t); };
  h.save = () => ({ points: h.points, hype: h.hype, ready: h.ready, best: h.best, longest: h.longest, signatures: h.signatures, paid: h.paid, slashT: h.slashT, seen: { ...h.seen }, kinds: { ...h.kinds }, chain: { ...c, seen: [...c.seen] } });
  h.load = (o) => { Object.assign(h, { ...o, seen: { ...o.seen }, kinds: { ...o.kinds }, chain: c }); Object.assign(c, o.chain, { seen: [...o.chain.seen] }); };
  return h;
}
