// The drawn moments. The mountain is filmed; for a tenth of a second, when something matters, somebody has gone over the frame with a brush.
// One full-screen draw on top of the finished picture, and only while a drawing is up. New drawings come twelve a second, the way hand animation is shot on twos.
// What to draw is a plain function of the hit and its age (hits.js), so the film can show the same drawing again.
import * as THREE from 'three';
import { KINDS, drawing, makeGate, freezeFor } from './hits.js';
import { trickName } from './tricks.js';
export * from './hits.js';

// ---- the lettering ----
// Our own alphabet, one brush stroke after another, on a grid 4 wide and 6 high. Two digits are one point.
const A = { A: '0620 2046 1434', B: '0006 0030413303 0333443606', C: '4130100204163645', D: '0006 002042442606', E: '40000646 0333', F: '400006 0333', G: '41301002041636454323', H: '0006 4046 0343', I: '0006', J: '4045361605', K: '0006 4004 1346', L: '000646', M: '0600244046', N: '06004640', O: '20010526454120', P: '0006 003041423303', Q: '20010526454120 3447', R: '0006 003041423303 2346', S: '41301001133345361605', T: '0040 2026', U: '000516364540', V: '002640', W: '0016233640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '20010526454120', 1: '011016', 2: '01103041420646', 3: '0040224445361605', 4: '36300444', 5: '40000332443606', 6: '3003051636453304', 7: '004016', 8: '230120412305264523', 9: '42130110304226', '+': '2125 0343', '-': '0333', "'": '1012', '.': '0506', '!': '0004 0506', '/': '4006' };
const rnd = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const wideOf = (c) => (c === ' ' ? 2.1 : Math.max(0, ...(A[c] || '').split(' ').flatMap((s) => [...s].filter((_, i) => !(i & 1)).map(Number))) + 1.75), widthOf = (s) => [...s].reduce((n, c) => n + wideOf(c), 0);
export function breakLine(text) { // one line, or two that are nearly the same length
  const w = text.split(' '); if (w.length < 2 || text.length < 11) return [text]; let best = null, top = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), v = Math.max(widthOf(a), widthOf(b)); if (v < top) { top = v; best = [a, b]; } } return best;
}
function brush(g, pts, w, r) { // a flat brush held at a slant: thick one way, thin the other, dry where it leaves the paper
  const nx = w * 0.50, ny = -w * 0.34, P = pts.map(([x, y]) => [x + (r() - 0.5) * w * 0.24, y + (r() - 0.5) * w * 0.24]), n = P.length - 1, L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; { const a = P[0], b = P[1], l = L(a, b), c = P[n], d = P[n - 1], m = L(c, d); a[0] -= (b[0] - a[0]) / l * w * 0.28; a[1] -= (b[1] - a[1]) / l * w * 0.28; c[0] += (c[0] - d[0]) / m * w * 0.45; c[1] += (c[1] - d[1]) / m * w * 0.45; }
  g.lineWidth = w * 0.30; g.lineJoin = 'miter'; g.lineCap = 'butt'; for (let i = 0; i < n; i++) { const [a, b] = [P[i], P[i + 1]], u = i === n - 1 ? 0.72 : 1, v = i === 0 ? 0.86 : 1; g.beginPath(); g.moveTo(a[0] - nx * v, a[1] - ny * v); g.lineTo(a[0] + nx * v, a[1] + ny * v); g.lineTo(b[0] + nx * u, b[1] + ny * u); g.lineTo(b[0] - nx * u, b[1] - ny * u); g.closePath(); g.fill(); g.stroke(); }
  const a = P[n - 1], b = P[n], l = L(a, b), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { const o = (r() - 0.5) * 1.1, s = w * (0.5 + r() * 1.2); g.lineWidth = w * (0.03 + r() * 0.07); g.beginPath(); g.moveTo(b[0] + nx * o + dx * w * 0.5, b[1] + ny * o + dy * w * 0.5); g.lineTo(b[0] + nx * o - dx * s, b[1] + ny * o - dy * s); g.stroke(); } g.restore(); // bristles
}
const TW = 1024, TH = 512;
function letter(g, text, seed) { text = plain(text); // two drawings of the same words, one over the other, so they shiver
  g.clearRect(0, 0, TW, TH); g.fillStyle = g.strokeStyle = '#fff'; const lines = breakLine(text.toUpperCase().replace(/[^A-Z0-9 +\-'.!/]/g, '').trim()), most = Math.max(...lines.map(widthOf)), u = Math.min((TW - 90) / (most + 1.6), (TH / 2 - 60) / (lines.length * 8.5)), box = { n: lines.length, w: (most + 1.6) * u + 60, h: lines.length * 8.5 * u + 10 };
  for (const j of [0, 1]) { const r = rnd(seed + j * 977); lines.forEach((s, i) => { let x = (TW - widthOf(s) * u) / 2 + u * 0.8 + (i ? 0.7 : -0.3) * u; const y0 = j * TH / 2 + (TH / 2 - lines.length * 8.5 * u) / 2 + (i * 8.7 + 0.8) * u; for (const c of s) { const big = 1 + (r() - 0.5) * 0.10, up = (r() - 0.5) * 0.5 * u; for (const q of (A[c] || '').split(' ').filter(Boolean)) { const pts = []; for (let k = 0; k + 1 < q.length; k += 2) { const X = +q[k], Y = +q[k + 1]; pts.push([x + X * u * big + (6 - Y) * u * 0.16, y0 + up + Y * u * big]); } if (pts.length > 1) brush(g, pts, u * 1.25, r); } x += wideOf(c) * u; } }); }
  return box;
}

// ---- the ink ----
// dark: a hill at night takes pale ink. key: how bright the picture of that hour is, so the printed frames split it in the right places.
export const canLetter = (s) => /^[A-Z0-9 .'!-]*$/.test(plain(s)), plain = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toUpperCase(); // names in other scripts keep the printed type
export const TINTS = { sunset: { tint: '#ff3a86', key: 1 }, bluebird: { tint: '#ff3a86', key: 1.05 }, storm: { tint: '#ff3a86', key: 0.9 }, night: { tint: '#ff5c9c', key: 0.42, dark: 1 }, dawn: { tint: '#ff3a86', key: 0.95 }, overcast: { tint: '#ff3a86', key: 1 }, clearing: { tint: '#ff3a86', key: 0.9 }, aurora: { tint: '#ff5c9c', key: 0.42, dark: 1 } };
const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), INK = '#121214', BLUE = '#3a3a44', PAPER = '#f7f9fb';
const FRAG = /* glsl */`
  varying vec2 vUv; uniform sampler2D tScene, tText; uniform vec2 uAt, uPx, uVan; uniform float uAsp, uN, uK, uPow, uRad, uDark, uKey, uSoft, uInk; uniform int uKind; uniform vec3 cInk, cBlue, cPaper, cTint; uniform vec4 uBox; uniform vec3 uTurn; uniform float uText, uRow, uSide;
  float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); } float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p) { return vn(p) * 0.55 + vn(p * 2.3 + 7.1) * 0.3 + vn(p * 5.1 + 3.3) * 0.15; }
  float dots(vec2 p, float size, float amount) { p = mat2(0.866, -0.5, 0.5, 0.866) * p / size; vec2 g = fract(p) - 0.5; return smoothstep(0.10, -0.10, length(g) - 0.74 * sqrt(clamp(amount, 0.0, 1.0))) * smoothstep(0.02, 0.05, amount); }
  float lum(vec2 uv) { return dot(texture2D(tScene, uv).rgb, vec3(0.30, 0.55, 0.15)); }
  float edge(vec2 uv, float w) { vec2 e = uPx * w; float a = lum(uv - e), b = lum(uv + e), c = lum(uv + vec2(e.x, -e.y)), d = lum(uv + vec2(-e.x, e.y)); return length(vec2(a - b, c - d)); }
  // lines pulled with a brush toward the point the ride is heading for; nothing is drawn near the rider
  float rays(vec2 p, vec2 q, float many, float bare, float amount) { float r = length(p), a = atan(p.y, p.x) / 6.28318 + 0.5, w = 0.0; for (float o = 0.0; o < 2.0; o++) { float m = many * (1.0 + o * 0.7), i = floor(a * m), f = fract(a * m) - 0.5, s = h1(i + o * 57.0 + uN * 13.0), far = bare + 0.42 * h1(i * 1.7 + o * 9.0 + uN * 5.0);
      if (s < amount) { float t = r - far, fat = (0.10 + 0.34 * h1(i * 3.1 + uN)) * smoothstep(0.0, 0.42, t); fat *= 0.72 + 0.56 * vn(vec2(r * 9.0, i + o * 31.0)); w = max(w, smoothstep(0.05, -0.02, abs(f + (vn(vec2(r * 5.0, i * 2.0)) - 0.5) * 0.12) - fat) * step(0.0, t) * step(vn(vec2(r * 7.0, (a * m) * 26.0)), 0.80)); } }
    float d = length(q * vec2(0.8, 1.0)); return w * smoothstep(uRad * 1.3, uRad * 1.9, d); }
  float ink(vec2 uv) { // the main ink, 0 to 1, for the kind in hand
    vec2 p = (uv - uAt) * vec2(uAsp, 1.0); float r = length(p), a = atan(p.y, p.x), n = uN * 17.0; vec2 edgeIn = min(uv, 1.0 - uv) * vec2(uAsp, 1.0);
    if (uKind == 0) return rays((uv - uVan) * vec2(uAsp, 1.0), p, 34.0, 0.44 - uK * 0.05, 0.30 + 0.24 * uPow);
    if (uKind == 1) { float t = a + n, R = uRad * (1.32 + 0.10 * sin(a * 2.0 + n) + 0.10 * vn(vec2(a * 3.0, n))), w = uRad * (0.030 + 0.045 * vn(vec2(a * 1.6 + 4.0, n))), gap = smoothstep(0.42, 0.62, abs(fract(a / 6.28318 + 0.20) - 0.5) * 2.0 + 0.25); return smoothstep(w, w * 0.6, abs(r - R)) * gap * step(vn(vec2(a * 40.0, r * 160.0)), 0.86); }
    if (uKind == 2) { vec2 e = p * vec2(1.0, 2.5); float R = (0.11 + 0.13 * uK) * (0.7 + 0.5 * uPow), q = length(e), ring = exp(-pow((q - R) / (0.055 + 0.03 * uK), 2.0)), keep = smoothstep(uRad * 0.45, uRad * 0.8, length(p - vec2(0.0, uRad * 0.8))); float h = dots(p + n * 0.01, 0.0125, ring * 0.46);
      float i = floor((a / 6.28318 + 0.5) * 23.0), f = fract((a / 6.28318 + 0.5) * 23.0) - 0.5, far = (0.10 + 0.20 * h1(i * 2.3 + n)) * (0.8 + 0.5 * uK) * (0.6 + 0.6 * uPow), len = 0.02 + 0.06 * h1(i * 5.1), y = r - far, fat = 0.13 + 0.25 * h1(i + 9.0); float drop = 0.75 * step(0.42, h1(i * 7.7 + n)) * smoothstep(0.0015, -0.0015, abs(f * r * 0.27) - fat * 0.034 * smoothstep(-len, 0.0, y) * smoothstep(0.012, 0.0, y)) * step(-len, y) * step(y, 0.02) * step(-0.25, sin(a)); // thrown ink: thin at the back, fat at the front
      return max(h * keep * 0.36, drop * keep); } // the dots are a tint on the snow, not a hole in it
    if (uKind == 3) { float b = 6.28318 / 5.0, t = mod(a - 1.5708 + b * 0.5 + 0.09 * (vn(vec2(n, 1.0)) - 0.5), b) - b * 0.5, R = uRad * 0.62 * (1.0 + 0.05 * vn(p * 60.0 + n)), s = r * cos(abs(t) - 0.0) / R, star = cos(t) * r + abs(sin(t)) * r * 1.38 - R * 0.95 - 0.0 * s; float body = smoothstep(0.004, -0.002, star) * step(vn(vec2((p.x + p.y) * 70.0, (p.x - p.y) * 6.0) + n), 0.88), i = floor((a / 6.28318 + 0.5) * 15.0 + n * 0.3), f = fract((a / 6.28318 + 0.5) * 15.0 + n * 0.3) - 0.5, r0 = uRad * (1.0 + 0.35 * uK), r1 = r0 + uRad * (0.35 + 0.6 * h1(i + n)); return max(body, smoothstep(0.05, 0.0, abs(f) - 0.09 * smoothstep(r1, r0, r)) * step(r0, r) * step(r, r1)); }
    if (uKind == 4) { float side = uSide < 0.0 ? uv.x * uAsp : uSide > 0.0 ? (1.0 - uv.x) * uAsp : min(edgeIn.x, uv.y * 1.6), y = uv.y + (uv.x - 0.5) * 0.35, i = floor(y * 15.0 + n), far = (0.05 + 0.22 * pow(h1(i), 1.6)) * (0.55 + 0.6 * uPow) * (1.0 - 0.25 * uK), f = abs(fract(y * 15.0 + n) - 0.5); return smoothstep(0.012, -0.004, side - far * (1.0 - pow(f * 2.0, 2.2)) + (vn(vec2(side * 40.0, y * 160.0)) - 0.5) * 0.035); }
    if (uKind == 5) { vec2 q = p - vec2(0.0, -uRad * 1.45); q.y -= q.x * 0.10; float x = q.x / (0.30 + 0.12 * uPow), w = 0.022 * (0.35 + 0.65 * smoothstep(-1.0, -0.6, x)) * (1.15 - 0.45 * x), go = smoothstep(-1.02, -0.96, x) * smoothstep(-1.0 + 2.6 * (uK + 0.5), -1.1 + 2.6 * (uK + 0.5), x) * step(x, 1.0); return go * smoothstep(0.004, -0.002, abs(q.y + 0.02 * sin(x * 2.4 + n)) - w) * step(vn(vec2(x * 3.0 + n, q.y * 620.0)), 0.92 - 0.55 * smoothstep(0.1, 1.0, x)); }
    if (uKind == 7) { float R = mix(0.86, 0.40, smoothstep(0.0, 0.5, uK)) + (fb(vec2(a * 2.4 + 9.0, 1.0 + uN * 0.21)) - 0.5) * 0.42; return smoothstep(-0.003, 0.004, r * (uAsp > 1.0 ? 0.86 : 1.2) - R + (vn(vec2(a * 90.0, r * 7.0)) - 0.5) * 0.05); }
    if (uKind == 8) return rays((uv - uVan) * vec2(uAsp, 1.0), p, 46.0, uN < 3.0 ? 0.36 : 0.5, uN < 3.0 ? 0.55 : 0.30);
    return 0.0; }
  // at night the paper is only moonlit: a white frame out of the dark would be a flash
  vec3 print(vec2 uv, vec3 k, vec3 t, vec3 w) { // the picture again, pulled in three inks that do not quite line up
    vec2 off = vec2(0.0035, -0.0028); if (uDark > 0.5) { w = mix(cBlue, cTint, 0.55); t = mix(cInk, cBlue, 0.9); } float l = lum(uv) / uKey, m = lum(uv + off) / uKey; vec2 p = uv * vec2(uAsp, 1.0); float mid = dots(p, 0.0085, smoothstep(0.86, 0.30, m)), dk = max(smoothstep(0.30, 0.24, l + (vn(p * 190.0) - 0.5) * 0.10), smoothstep(0.10, 0.19, edge(uv + (vec2(vn(p * 46.0 + uN), vn(p * 46.0 - uN)) - 0.5) * 0.0035, 1.6) / mix(1.0, uKey, 0.35))); vec3 c = mix(w, t, mid * 0.92); c = mix(c, k, dk); return c * (0.965 + 0.05 * vn(p * 320.0)); }
  void over(inout vec4 o, vec3 c, float a) { a = clamp(a, 0.0, 1.0); o = vec4(c * a + o.rgb * (1.0 - a), a + o.a * (1.0 - a)); }
  void main() {
    vec4 o = vec4(0.0); vec2 p = (vUv - uAt) * vec2(uAsp, 1.0); float r = length(p); vec3 line = mix(cInk, cPaper, uDark), under = cTint; if (uKind == 4) { line = mix(cPaper, vec3(0.93, 0.97, 1.0), 0.7) * (uDark > 0.5 ? 0.7 : 1.0); under = mix(cBlue, line, 0.62); } float speck = step(vn(vUv * vec2(uAsp, 1.0) * 260.0 + uN), 0.90);
    float ragged = r + (vn(p / max(r, 1e-4) * 2.3 + uN * 3.1) - 0.5) * uRad * 0.5, hole = smoothstep(uRad * 1.34, uRad * 1.36, ragged), halo = hole * smoothstep(uRad * 1.50, uRad * 1.48, ragged + (vn(p * 120.0) - 0.5) * uRad * 0.12); // the rider stays real in a printed frame, cut out with a ragged paper edge
    if (uInk > 0.0) {
      if (uKind == 8) { float wide = uN < 3.0 ? 1.0 : step(0.36 + (uN - 3.0) * 0.17, r + (fb(p * 7.0 + uN) - 0.5) * 0.34 + (vn(vec2(p.x * 9.0 + p.y * 60.0, p.y * 9.0)) - 0.5) * 0.06); over(o, print(vUv, cInk, cTint, cPaper), wide * uSoft * hole); over(o, cPaper, halo * wide); }
      else if (uKind == 9) over(o, print(vUv, cInk, cTint, cPaper), smoothstep(uK * 3.0, uK * 3.0 - 0.01, r + (fb(p * 6.0) - 0.5) * 0.35) * hole); if (uKind == 9) over(o, cPaper, halo * step(r, uK * 3.0));
      else if (uKind == 7) { float f = ink(vUv); over(o, mix(vec3(0.93, 0.97, 1.0), vec3(0.62, 0.75, 0.88), fb(p * 5.0 + uN * 0.2) * 0.8) * (uDark > 0.5 ? 0.55 : 1.0), f); } // snow closing in from every side
      else if (uKind == 6) { // the frame breaks: pieces of the picture slip, each printed in blue
        float a = atan(p.y, p.x) / 6.28318 + 0.5, m = 13.0, wob = vn(vec2(r * 5.0, 3.0)) * 0.55, i = floor(a * m + wob), f = fract(a * m + wob), ringAt = 0.20 + 0.20 * h1(i) + (f - 0.5) * (h1(i + 4.0) - 0.5) * 0.34, ring = step(ringAt, r) + step(ringAt + 0.24, r), id = i + ring * 31.0, take = step(1.0, ring) * step(h1(id * 1.9), 0.30 + 0.40 * uPow) * smoothstep(uRad * 1.1, uRad * 1.4, r); vec2 slip = (vec2(h1(id), h1(id + 5.0)) - 0.5) * 0.07 * (1.0 + uK);
        over(o, print(clamp(vUv + slip, 0.0, 1.0), cInk, cBlue, cPaper), take * uSoft); float crack = min(min(f, 1.0 - f) * r * 6.28318 / m, min(abs(r - ringAt), abs(r - ringAt - 0.24)) * 1.5), w = 0.0035 * (0.4 + vn(p * 30.0)); over(o, cPaper, smoothstep(w, w * 0.4, crack) * smoothstep(uRad * 0.9, uRad * 1.2, r) * step(0.5, take + step(h1(i + 2.0), 0.6)) ); }
      else { if (uKind == 1) { float body = smoothstep(uRad * 1.05, uRad * 0.8, r); float e = smoothstep(0.10, 0.20, edge(vUv + 0.0015, 2.0) / uKey) * body; over(o, under, smoothstep(0.10, 0.20, edge(vUv + vec2(0.004, -0.003), 2.0) / uKey) * body); over(o, line, e); }
        vec2 off = vec2(0.0055, -0.0045); float b = ink(vUv + off), k = ink(vUv); float calm = uKind == 0 ? 0.85 * smoothstep(0.27, 0.42, abs(vUv.x - 0.5)) : 1.0; over(o, under, b * (0.62 + 0.38 * speck) * 0.95 * uSoft * calm); over(o, line, k * (0.75 + 0.25 * speck) * uSoft * calm); if (uKind == 3) over(o, cTint, k * 0.92); }
      if (uKind == 8) { float b = ink(vUv + vec2(0.005, -0.004)), k = ink(vUv); over(o, cTint, b * uSoft); over(o, cInk, k * uSoft); }
    }
    if (uText > 0.0) { vec2 q = (vUv - uBox.xy) * vec2(uAsp, 1.0); q = mat2(uTurn.x, -uTurn.y, uTurn.y, uTurn.x) * q; vec2 t = q / uBox.zw + 0.5; vec2 s = vec2(0.012, -0.012) / uBox.zw * uTurn.z;
      #define T(v) (step(0.0, (v).x) * step((v).x, 1.0) * step(0.0, (v).y) * step((v).y, 1.0) * texture2D(tText, vec2((v).x, ((v).y + uRow) * 0.5)).a)
      float d = max(T(t - s), max(T(t - s * 0.5), T(t + vec2(-s.x, s.y) * 0.25))); over(o, cInk, d); over(o, cTint, T(t + s * vec2(0.45, 0.35))); over(o, cPaper, T(t) * (0.80 + 0.20 * speck)); }
    gl_FragColor = o; }`;

// makePunch({ canvas, renderer }) -> hit(kind, { power, x, y, r, text, tint, side }), update(t, dt), draw(). x, y: where on the picture, 0 to 1 from the top left. r: how tall the rider is there, as a part of the picture's height.
// pace is what the ride's clock is multiplied by: a held breath that eases back in, not a dead stop. freeze is the plain number of seconds left.
export function makePunch({ canvas, renderer } = {}) {
  const gate = makeGate(), cam = new THREE.Camera(), scene = new THREE.Scene(); let U = null, tex = null, g = null, shot = null, words = '', box = { w: TW, h: TH / 2 }, now = 0, mute = false, cur = null, say = null, left = 0, back = 1, level = 0, still = false, mood = TINTS.sunset, W = 0, H = 0;
  function build() {
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; g = cv.getContext('2d'); tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; const c = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
    U = { tScene: { value: null }, tText: { value: tex }, uAt: { value: new THREE.Vector2(0.5, 0.5) }, uVan: { value: new THREE.Vector2(0.5, 0.5) }, uPx: { value: new THREE.Vector2() }, uAsp: { value: 1.7 }, uN: { value: 0 }, uK: { value: 0 }, uPow: { value: 1 }, uRad: { value: 0.12 }, uDark: { value: 0 }, uKey: { value: 1 }, uSoft: { value: 1 }, uInk: { value: 0 }, uKind: { value: 0 }, cInk: { value: c(INK) }, cBlue: { value: c(BLUE) }, cPaper: { value: c(PAPER) }, cTint: { value: c('#ff7a3d') }, uBox: { value: new THREE.Vector4() }, uTurn: { value: new THREE.Vector3(1, 0, 1) }, uText: { value: 0 }, uRow: { value: 0 }, uSide: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; scene.add(q);
  }
  const needsPicture = (kind) => /grab|slam|buried|signature|poster/.test(kind), size = new THREE.Vector2(), corner = new THREE.Vector2();
  const spell = (text) => { if (!text || text === words) return; words = text; let s = 7; for (const c of text) s = (s * 31 + c.charCodeAt(0)) | 0; box = letter(g, text, s); tex.needsUpdate = true; };
  function paint(h, d, hText, dText) { // h with its drawing d; the words may belong to an earlier hit
    if (!U) build(); renderer.getDrawingBufferSize(size); const w = size.x, k = size.y, asp = w / Math.max(1, k); if (h && d?.ink && needsPicture(h.kind)) { if (!shot || W !== w || H !== k) { shot?.dispose(); shot = new THREE.FramebufferTexture(w, k); shot.minFilter = shot.magFilter = THREE.LinearFilter; W = w; H = k; } renderer.setRenderTarget(null); renderer.copyFramebufferToTexture(corner, shot); U.tScene.value = shot; }
    U.uPx.value.set(1 / w, 1 / k); U.uAsp.value = asp; U.uInk.value = h && d?.ink ? 1 : 0; const any = h || hText, tone = any.tint || mood.tint; U.cTint.value.setStyle(tone, THREE.LinearSRGBColorSpace); U.uDark.value = mood.dark || 0; U.uKey.value = mood.key; U.uSoft.value = level === 1 ? 0.55 : 1;
    if (h && d?.ink) { U.uKind.value = d.id; U.uN.value = d.n; U.uK.value = d.k; U.uPow.value = h.power; U.uRad.value = h.r; U.uAt.value.set(h.x, 1 - (h.kind === 'stomp' ? Math.min(0.97, h.y + h.r * 0.10) : /cleared|star/.test(h.kind) ? h.y : h.by)); U.uVan.value.set(h.vx ?? h.x, 1 - (h.vy ?? h.y)); U.uSide.value = h.side || 0; if (d.id === 9) { U.uK.value = c01((d.n + 1) / 5); U.uN.value = d.n >> 2; } }
    U.uText.value = 0; if (hText && dText?.text && hText.text) { spell(hText.text); const film = hText.kind === 'poster', n = film ? 2 + (dText.n >> 2) : dText.n, grow = n === 0 ? (film ? 1.26 : 1.45) : n === 1 ? (film ? 0.97 : 0.92) : 1, small = film ? 1 : asp < 1 ? 0.70 : 0.53, hang = asp < 1 ? 0.86 * asp : Math.min(0.46 * asp, 0.92), hi = small * Math.min(hang * box.h / box.w, film ? 0.30 : box.n > 1 ? 0.215 : 0.145), wi = hi * box.w / box.h, half = wi / asp / 2, high = hText.y - hText.r * 1.25, inWay = (x) => high < 0.30 + hi / 2 && Math.abs(hText.x - x) < half + hText.r * 0.6 / asp + 0.01, left = Math.max(half + 0.035, 0.215), side = film ? (hText.x < 0.5 ? 1 : -1) : inWay(left) && !inWay(1 - left) ? 1 : -1, cx1 = film ? (hText.x < 0.5 ? 0.73 : 0.27) : asp < 1 ? 0.5 : side < 0 ? left : 1 - left, cy = film ? 0.5 : asp < 1 ? 0.24 : 0.215 + hi / 2, sw = hi * TW / box.h * grow, sh = hi * (TH / 2) / box.h * grow, turn = -0.095 * side * (n === 0 ? 1.8 : 1); // high in the left third, or the right one when he is up there himself: never over the rider, and the landing stays open
      U.uText.value = 1; U.uRow.value = n & 1 ? 0 : 1; U.uBox.value.set(cx1, 1 - cy, sw, sh); U.uTurn.value.set(Math.cos(turn), Math.sin(turn), n === 0 ? 1.9 : 1); }
    const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(scene, cam); renderer.autoClear = auto;
  }
  let airWas = 0, airT0 = 0, heldAt = -9, weigh = 0, huge = false, held = false; const v = new THREE.Vector3(), v2 = new THREE.Vector3(); // where the rider's board (y) and middle (by) are in the picture, and where the ride is heading
  const at = (see) => { if (!see?.camera) return { x: 0.5, y: 0.55, r: 0.14 }; const { camera: c, p } = see; v.set(p[0], p[1] + 0.1, p[2]).project(c); const x = v.x * 0.5 + 0.5, y = 0.5 - v.y * 0.5; v2.set(p[0], p[1], p[2]); const r = 1.05 / Math.max(1, v2.distanceTo(c.position)) / (2 * Math.tan(c.fov * Math.PI / 360)); const o = { x: Math.max(0.05, Math.min(0.95, x)), y: Math.max(0.1, Math.min(0.95, y)), r }; o.by = Math.max(0.1, o.y - r * 0.72); if (see.v) { v.set(p[0] + see.v[0] * 9, p[1] + see.v[1] * 9, p[2] + see.v[2] * 9).project(c); if (v.z < 1) { o.vx = Math.max(0.2, Math.min(0.8, v.x * 0.5 + 0.5)); o.vy = Math.max(0.2, Math.min(0.8, 0.5 - v.y * 0.5)); } } return o; };
  const full = (kind, o = {}, t = 0) => ({ kind, t, power: c01(o.power ?? 1), x: o.x ?? 0.5, y: o.y ?? 0.55, r: Math.max(0.05, Math.min(0.32, o.r ?? 0.14)), text: o.text || '', tint: o.tint || '', by: o.by ?? o.y ?? 0.5, side: o.side || 0, vx: o.vx, vy: o.vy });
  const choose = (e, run, w, d, t) => {
      if (e.type === 'land' && t && t.landing === 'clean' && (t.grab || t.spin || t.flips || t.rail) && (t.score >= 30 || t.sig)) return api.hit('stomp', { ...w, power: Math.min(1, 0.25 + t.score / 90), text: trickName(t) });
      if (e.type === 'signature') return api.hit('signature', { ...w, power: 1 }); if (e.type === 'bail') return d.why !== 'slab' && api.hit('slam', { ...w, power: 0.8 }); if (e.type === 'buried') return api.hit('slam', { ...w, power: 1 }); // one inked blow, then real snow does the rest
      if (e.type === 'star') return api.hit('star', { ...w, y: Math.max(0.2, w.y - w.r * 1.5), text: '' }); if (e.type === 'bonus' && d.kind === 'gap') return api.hit('cleared', { ...w, power: 0.8, text: 'CLEARED' }); if (e.type === 'escaped' && d.close || e.type === 'chase' && d.level >= 3) return api.hit('close', { ...w, power: 0.9 }); return false;
  };
  const api = {
    where: at,
    get level() { return level; }, set level(v) { level = Math.max(0, Math.min(2, v | 0)); if (level === 2) api.clear(); }, // 0 Full, 1 Light, 2 Off
    get still() { return still; }, set still(v) { still = !!v; if (still) api.clear(); }, // reduced motion
    get mute() { return mute; }, set mute(v) { mute = !!v; if (mute) say = null; }, // a banner is up: ink, but no lettering beside it
    get on() { return level < 2 && !still && !!renderer; }, get freeze() { return left; }, get pace() { return left > 0 ? 0.05 : back; }, get up() { return !!(cur || say); }, get now() { return cur?.kind || null; },
    mood(name) { mood = TINTS[name] || TINTS.sunset; }, clear() { cur = say = null; left = 0; back = 1; airWas = 0; heldAt = -9; gate.reset(); }, tint: () => mood.tint,
    warm() { if (!renderer || !api.on) return; paint(full('stomp', { text: 'BACKSIDE 720 INDY' }), drawing('stomp', 0), full('stomp', { text: 'BACKSIDE 720 INDY' }), drawing('stomp', 0)); }, // once behind the loading screen, so the first real one does not stutter
    ready(text) { if (api.on && U && text) spell(text); }, // letters the name early, while there is time
    hit(kind, o = {}) { // true when it will be drawn
      if (!api.on || (level === 1 && /slam|close|air/.test(kind))) return false; const q = gate.take(kind, now); if (!q) return false; const h = full(kind, o, now); cur = h; if (h.text && q.K.text && !mute) say = h; else if (mute) say = null; if (q.froze && level === 0) { left = freezeFor(kind, h.power); back = 0.05; } return true;
    },
    update(t, dt) { now = t; const d = Math.max(0, dt || 0); if (left > 0) left = Math.max(0, left - d); else if (back < 1) back = Math.min(1, back + d / 0.11 * (0.35 + back)); if (cur && !drawing(cur.kind, t - cur.t)?.ink) cur = null; if (say && !drawing(say.kind, t - say.t)?.text) say = null; },
    draw() { if ((!cur && !say) || !api.on) return false; paint(cur, cur && drawing(cur.kind, now - cur.t), say, say && drawing(say.kind, now - say.t)); return true; },
    // Ride along: call hear() with each new event and watch() once a frame. see: { camera, p: the rider's feet, or null }. They choose what is worth a drawing.
    hear(e, run, see) {
      const d = e.data || {}, w = at(see), t = d.trick; if (e.type === 'land' && api.on && level === 0 && d.result !== 'bail' && now - heldAt > 0.8 && (airWas > 1.3 || d.impact > 6)) { heldAt = now; weigh = 0.045 + 0.045 * c01((airWas - 1.3) / 1.7); } // a big landing stops the clock for a blink, scored or not
      const took = choose(e, run, w, d, t); if (weigh) { left = Math.max(left, weigh); back = 0.05; weigh = 0; } return took;
    },
    watch(run, see) {
      const s = run.s; if (s.mode !== 'air') { huge = held = false; if (s.mode === 'ground' && s.t - airT0 > 0.3) airWas = 0; return; } airWas = s.airT; airT0 = s.t; const total = s.airT + Math.min(s.far ?? 9, s.ttl ?? 9); if (s.grab && !held && s.grabT > 0.14 && s.ttl > 0.3) { held = true; api.hit('grab', { ...at(see), power: 0.8 }); }
      if (!huge && s.airT > 0.06 && s.airT < 0.5 && total < 9 && total > 1.75) { huge = true; api.hit('air', { ...at(see), power: Math.min(1, (total - 1.4) / 1.6) }); }
    },
    // for the film: one drawing, from the hit and its age, nothing remembered
    show(kind, age, o = {}) { const d = drawing(kind, age); if (!d || !renderer || level === 2 || still) return false; const h = full(kind, o); paint(h, d, h.text ? h : null, d); return true; },
  };
  return api;
}
