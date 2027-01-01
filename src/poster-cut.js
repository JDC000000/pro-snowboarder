// When the painted pictures of the party cut in, and how each lies on the screen: worked out from the clock and assets/poster/manifest.json alone, with no memory, so the same moment always looks the same. What draws them is poster.js.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const CUT = { hold: 2 / 60, lead: 0.12, sweep: 0.30, slam: 0.28, step: 0.05, out: 0.20, last: 14.7, live: 1, share: 0.70, from: 4.5 }; // seconds: the live picture stands still; the band of colour starts so long before the beat and takes so long to cross; how long and how far apart the pictures of one panel settle; the band takes all of it away again; when the score comes, LINGER less the 0.8 the lens waits; the least that is live between two panels; and how much of the time from this moment of his act to the score is painted
// A value of the manifest may be one for all, or one for each shape of screen, or rider, or both: the most exact is taken.
export const pick = (v, form, rider) => (v && typeof v === 'object' && !Array.isArray(v) ? v[`${form}-${rider}`] ?? v[form] ?? v[rider] : v);
export const formOf = (aspect) => (aspect < 1 ? 'up' : 'wide');
export const panelsOf = (m, ending) => Object.entries(m?.panels || {}).filter(([, p]) => p.ending === ending && p.cards?.length).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.end ? 1e9 : a.at) - (b.end ? 1e9 : b.at));
export const fileOf = (l, form, rider) => `${l.file}${l.forms ? `-${form}` : ''}${l.per === 'rider' ? `-${rider}` : ''}.webp`;
export const filesOf = (p, form, rider) => [...new Set(p.cards.flatMap((c) => c.layers.map((l) => fileOf(l, form, rider))))];
export const pulseAt = (beat) => Math.exp(-5 * (beat - Math.floor(beat))); // a lamp that is hit on every beat

// When each panel begins and ends. The manifest says where in his act a panel belongs and how many beats it wants; here CUT.share of the act is painted. Every panel begins on a beat, the first a beat ahead at the most, the second moved a little if it must be; each then stays until the live picture has just its share before the next, never less than CUT.live. So nothing is lost to the beat, and it may even drift. fixed: [since when, until when or null] of the ones that were up already: nothing moves those any more. Tried through, not solved: a few hundred ways at most.
let last = null; export function planOf(list, beat, when = (w) => w, fixed = {}) {
  const len = beat.len, at = (n) => beat.off + n * len, near = (x) => Math.round((x - beat.off) / len), key = [len.toFixed(4), beat.off.toFixed(3), ...list.map((p) => p.id + p.beats + (p.end ? '' : when(p.at).toFixed(3)) + (fixed[p.id] || ''))].join(); if (last?.key === key) return last.plan;
  const from = when(CUT.from), T = Math.max(1, CUT.last - from), rest = list.filter((p) => !p.end), end = list.find((p) => p.end), all = end ? [...rest, end] : rest, E = Math.floor((CUT.last - beat.off) / len); let best = null, gap = CUT.live;
  const go = (i, starts, cost) => {
    if (best && cost >= best.cost) return; if (i === all.length) { best = { cost, starts, gap }; return; } const p = all[i], was = fixed[p.id], home = p.end ? 0 : near(when(p.at)), prev = all[i - 1], left = prev && fixed[prev.id]?.[1];
    for (const s of was ? [was[0]] : p.end ? Array.from({ length: 12 }, (_, n) => at(E - n)) : i ? [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((d) => at(home + d)) : at(home - 1) >= from ? [at(home), at(home - 1)] : [at(home)]) {
      let c = cost; if (!i) { const head = Math.max(0, s - from), n = Math.max(1, all.length - 1); gap = Math.max(CUT.live, Math.min(1.8, ((1 - CUT.share) * T - head) / n)); c += 900 * Math.max(0, CUT.share - 1 + (head + n * gap) / T) ** 2; } else if (left) { if (s < left + CUT.live - 0.02) continue; c += 0.5 * (s - left - CUT.live) ** 2; } else { const on = s - gap - starts[i - 1]; if (on < 1.05) continue; c += 0.5 * (on / (prev.beats * len) - 1.6) ** 2; }
      if (p.end) { const on = CUT.last - s; if (!was && on < 1.6) continue; c += 1.5 * Math.max(0, 2.5 - on) ** 2 + 0.2 * Math.max(0, on - 3.5) ** 2; } else if (!was) c += 0.12 * ((s - when(p.at)) / len) ** 2; go(i + 1, [...starts, s], c);
    }
  };
  go(0, [], 0); const plan = {}; all.forEach((p, i) => { const s = best?.starts[i], was = fixed[p.id]; if (p.end) plan[p.id] = [s ?? was?.[0] ?? at(E - 3), Infinity]; else if (best) plan[p.id] = [s, was?.[1] ?? (i + 1 < all.length ? best.starts[i + 1] - best.gap : s + Math.round(1.6 * p.beats) * len)]; else if (was) plan[p.id] = [was[0], was[1] ?? was[0] + Math.round(1.6 * p.beats) * len]; }); last = { key, plan }; return plan;
}
// What was seen of the panel that is up, for "fixed": when it came, and when it goes as soon as it is going.
export const noteSpan = (spans, c) => { if (c.panel && !spans[c.panel]?.[1]) spans[c.panel] = [spans[c.panel]?.[0] ?? c.span[0], c.out ? c.span[1] : null]; };
// u: seconds of the lens at the party (since the line, less 0.8). when: turns a moment of his act (the manifest's "at", the clock of finale-acts.js) into such seconds. beat: { len, off }, a beat falls on off + n * len. ready: for each panel since when it lies on the graphics card (left out: all always there). card: since when the score is up.
// panel: which picture, null when it is the live party's turn. hold: draw nothing, the last picture stays. sweep 0..1: how far the band has come in, in: how settled each picture is, out: how far the band has come on its way out. solid: nothing of the live party can be seen. want: what will be needed soon. span: from when to when; whoever remembers it and gives it back as fixed has a picture that keeps its time though the song's beat jumps.
export function cutAt(ending, u, beat, manifest, { ready = null, card = Infinity, when = (w) => w, fixed = {} } = {}) {
  const list = panelsOf(manifest, ending), off = { panel: null, hold: false, solid: false, want: [] }; if (!list.length) return off;
  const plan = planOf(list, beat, when, fixed), carded = u >= card, soon = list.filter((p) => plan[p.id] && (p.end || !carded && (plan[p.id][1] > u || fixed[p.id] && !fixed[p.id][1]))); off.want = soon.slice(0, 2).map((p) => p.id); if (carded) off.want = off.want.slice(-1);
  for (const p of soon) {
    let [s, e] = plan[p.id]; if (fixed[p.id] && !fixed[p.id][1] && !p.end) e = Math.max(e, u + CUT.out - 1e-4); /* never torn away: it goes as it always goes */ const since = ready ? ready[p.id] ?? Infinity : -Infinity, first = CUT.hold + CUT.lead; if (p.end) { if (card < s) s = card + first; if (since > s - first) s = since + first; } else if (since > s - first) continue; // too late for its moment: that moment stays live. The last one comes when it can
    const x = u - s, left = e - u; if (x < -first || left <= 0) continue; const y = x + CUT.lead;
    return { panel: p.id, def: p, span: [s, e], t: x, k: p.end ? 1 - Math.exp(-Math.max(0, y) / 3) : clamp(y / (e - s + CUT.lead)), hold: y < 0, sweep: clamp(y / CUT.sweep), in: p.cards.map((_, i) => clamp((y - i * CUT.step) / CUT.slam)), out: left < CUT.out ? 1 - left / CUT.out : 0, solid: y >= CUT.sweep && left >= CUT.out, carded, since: carded ? u - card : 0, want: off.want };
  }
  return off;
}

// ---- where on the screen. Lengths are in screen heights, x from the left, y down ----
const EVEN = (n) => Array.from({ length: n }, (_, i) => [i / n, 1 / n]), ROWS = { up: { 2: [[0, 0.52], [0.52, 0.48]], 3: [[0, 0.40], [0.40, 0.30], [0.70, 0.30]] }, wide: { 3: [[0, 0.35], [0.35, 0.31], [0.66, 0.34]] } };
export const FREE = { up: [0.03, 0.135, 0.94, 0.775], wide: [0.03, 0.09, 0.94, 0.82], card: [0.455, 0.185, 0.52, 0.45] }; // where no words lie: the numbers are at the top, the way to the score at the very bottom; card: the gap between the pages of the score on a wide screen
// The windows of a panel: { at: four corners from the top left, clockwise, box: what of it is on the screen, inner: the part its leaning sides do not cut }. One picture has the whole screen.
export function windows(p, form, aspect) {
  const n = p.cards.length, up = form === 'up', out = []; const add = (card, [x, y, w, h], slant, tilt) => {
    const X = x <= 0.001 ? -0.6 : x * aspect, Y = y <= 0.001 ? -0.6 : y, R = x + w >= 0.999 ? aspect + 0.6 : (x + w) * aspect, B = y + h >= 0.999 ? 1.6 : y + h, side = (P0, Q) => (P0 > -0.5 && P0 < aspect + 0.5 ? P0 + slant * (0.5 - Q) : P0), flat = (Q0, P) => (Q0 > -0.5 && Q0 < 1.5 ? Q0 + tilt * (0.5 * aspect - P) : Q0);
    const at = [[side(X, Y), flat(Y, X)], [side(R, Y), flat(Y, R)], [side(R, B), flat(B, R)], [side(X, B), flat(B, X)]], line = (a, b, on, k) => { const [p0, p1] = [at[a], at[b]], d = p1[1 - k] - p0[1 - k]; return d ? p0[k] + (p1[k] - p0[k]) * (on - p0[1 - k]) / d : p0[k]; }, L = [0, 1].map((v) => clamp(line(0, 3, v, 0), 0, aspect)), Q = [0, 1].map((v) => clamp(line(1, 2, v, 0), 0, aspect)), T = [0, aspect].map((v) => clamp(line(0, 1, v, 1))), D = [0, aspect].map((v) => clamp(line(3, 2, v, 1)));
    const box = [Math.min(...L), Math.min(...T), Math.max(...Q) - Math.min(...L), Math.max(...D) - Math.min(...T)], l = Math.max(...L), t = Math.max(...T), g = n > 1 ? 0.012 : 0; out.push({ card, at, box, inner: [l + g, t + g, Math.min(...Q) - l - 2 * g, Math.min(...D) - t - 2 * g] }); };
  p.cards.forEach((c, i) => { const own = pick(c.box, form), [a, b] = (ROWS[form][n] || EVEN(n))[i], s = n === 1 ? 0 : c.slant ?? (up ? 0.10 : 0.20); add(i, own || (up ? [0, a, 1, b] : [a, 0, b, 1]), own || !up ? s : 0, own || !up ? 0 : s); }); return out;
}
// Where the picture lies behind its window: it covers all of it, its face is never cut by the window's edge, and it is moved and, if need be, brought nearer until the face is in the open too. art: width over height. room: spare edge for the push and the layers' drift. inner: the part of the window that its leaning sides do not cut. Gives [x, y, w, h].
export function fit(box, art, keep, free, inner = box, room = 1.05) {
  const [bx, by, bw, bh] = box, [ix, iy, iw, ih] = inner[2] > 0.05 && inner[3] > 0.05 ? inner : box, cx = Math.max(ix, free[0]), cy = Math.max(iy, free[1]), cw = Math.min(ix + iw, free[0] + free[2]) - cx, ch = Math.min(iy + ih, free[1] + free[3]) - cy, [ox, oy, ow, oh] = cw > 0.02 && ch > 0.02 ? [cx, cy, cw, ch] : [ix, iy, iw, ih], h0 = Math.max(bh, bw / art) * room, [kx0, ky0, kw0, kh0] = keep; let kx = kx0, ky = ky0, kw = kw0, kh = kh0, best = null;
  if (kh * h0 > ih) { const n = Math.max(0.3 * kh, ih / h0 * 0.96); ky += Math.min(0.06 * kh, 0.02); kh = Math.min(kh, n); } if (kw * h0 * art > iw) { const n = iw / (h0 * art) * 0.96; kx += (kw - n) / 2; kw = n; } // more than its window can hold: the top of it, where the head is, and the middle
  const held = (x, b, bl, w, k, kl) => (kl * w > bl ? b + bl / 2 - (k + kl / 2) * w : clamp(x, b - k * w, b + bl - (k + kl) * w)), slide = (b, bl, i, il, w, k, kl, to) => clamp(held(to - (k + kl / 2) * w, i, il, w, k, kl), Math.max(b + bl - w, b - k * w), Math.min(b, b + bl - (k + kl) * w)), out = (a, al, b, bl) => Math.max(0, b - a) + Math.max(0, a + al - b - bl);
  for (let z = 1; z <= 1.36; z += 0.04) { const h = h0 * z, w = h * art; if (kw * w > bw || kh * h > bh) break; const x = slide(bx, bw, ix, iw, w, kx, kw, ox + ow / 2), y = slide(by, bh, iy, ih, h, ky, kh, oy + oh / 2), miss = out(x + kx * w, kw * w, ox, ow) + out(y + ky * h, kh * h, oy, oh); if (!best || miss < best.miss - 2e-3) best = { at: [x, y, w, h], miss }; if (miss < 2e-3) break; }
  return best.at;
}
