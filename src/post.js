// From light to picture: motion blur, depth of field, bloom with a wide anamorphic streak, a film curve and the colour grade.
import * as THREE from 'three';
import { SUN, LOOK } from './shade.js'; import { PAINT } from './paint.js';

// How each mood is exposed and graded. dark and light tint the two ends of the picture; bend is contrast; ray, flare and streak are what a bright light does to the lens.
const GRADE = {
  sunset: { exp: 0.485, sat: 1.12, dark: [0.93, 1.0, 1.08], light: [1.018, 0.994, 0.992], bend: 0.40, edge: 0.32, ray: [1.0, 0.74, 0.50], flare: 0.55, streak: 0.8 },
  bluebird: { exp: 0.382, sat: 1.18, dark: [0.92, 1.0, 1.09], light: [1.012, 1.0, 0.985], bend: 0.46, edge: 0.36, ray: [1.0, 0.95, 0.85], flare: 0.55, streak: 0.6 },
  storm: { exp: 0.62, sat: 1.04, dark: [0.92, 1.0, 1.08], light: [0.99, 1.0, 1.015], bend: 0.50, edge: 0.34, ray: [0.9, 0.95, 1.0], flare: 0, streak: 0.3 },
  night: { exp: 0.62, sat: 0.96, dark: [0.86, 1.0, 1.16], light: [1.03, 1.0, 0.96], bend: 0.30, edge: 0.50, ray: [0.60, 0.75, 1.0], flare: 0.45, streak: 1.2 },
  dawn: { exp: 0.60, sat: 1.06, dark: [0.90, 1.0, 1.12], light: [1.01, 1.0, 0.985], bend: 0.26, edge: 0.44, ray: [1.0, 0.60, 0.46], flare: 0.8, streak: 0.8 },
  dusk: { exp: 0.76, sat: 1.06, dark: [0.94, 1.0, 1.08], light: [1.02, 1.0, 0.985], bend: 0.26, edge: 0.34, ray: [1.0, 0.55, 0.35], flare: 0, streak: 0.7 },
  floodlit: { exp: 0.60, sat: 1.05, dark: [0.92, 1.0, 1.08], light: [1.0, 1.0, 1.01], bend: 0.32, edge: 0.34, ray: [0.70, 0.85, 1.0], flare: 0, streak: 1.3 },
  clearing: { exp: 0.53, sat: 1.14, dark: [0.88, 1.0, 1.14], light: [1.025, 1.0, 0.965], bend: 0.36, edge: 0.34, ray: [1.0, 0.72, 0.40], flare: 1, streak: 0.9 },
};

const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, body, blend = false) => new THREE.ShaderMaterial({ uniforms, vertexShader: QUAD, fragmentShader: body, depthTest: false, depthWrite: false, ...(blend && { blending: THREE.AdditiveBlending, transparent: true }) });

export function makePost(renderer, { samples = 4, low = false } = {}) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const half = { type: THREE.HalfFloatType, depthBuffer: false }, make = (w, h, o = half) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), o);
  let W = 0, H = 0, shot = null, a = null, b = null, mips = [], glow = null;
  const run = (mat, to) => { quad.material = mat; renderer.setRenderTarget(to); renderer.render(scene, cam); };

  // got: one broken pixel (less than no light, a glint with nothing bright beside it) would be smeared into a white bar of discs by the blur, so it is replaced by its neighbour
  // k: what stands still in the picture, the rider above all, is not smeared into what rushes by
  const blur = pass({ tC: { value: null }, tD: { value: null }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uWho: { value: new THREE.Vector3() }, uMove: { value: new THREE.Vector3() }, uShut: { value: 0 }, uPeri: { value: 0 }, uN: { value: 9 } }, /* glsl */`
    varying vec2 vUv; uniform sampler2D tC, tD; uniform mat4 uInv, uPrev; uniform vec3 uWho, uMove; uniform float uShut, uPeri, uN;
    float r1(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    vec2 vel(vec2 uv) { vec4 w = uInv * vec4(vec3(uv, texture2D(tD, uv).x) * 2.0 - 1.0, 1.0); w /= w.w; float mine = smoothstep(1.7, 1.3, length((w.xyz - uWho) * vec3(1.0, 0.9, 1.0))); vec4 p = uPrev * vec4(w.xyz - uMove * mine, 1.0); vec2 e = (uv - 0.5) * vec2(1.25, 1.0); float far = uPeri * smoothstep(0.24, 0.62, length(e)) * smoothstep(0.62, 0.34, uv.y); float still = mix(1.0, 0.45, uPeri * smoothstep(0.40, 0.62, uv.y)) * mix(1.0, 0.52, uPeri); return clamp((uv - (p.xy / p.w * 0.5 + 0.5)) * uShut * still * (1.0 + 3.0 * far), -0.032 - 0.036 * far, 0.032 + 0.036 * far); } // at speed the edges of the picture run
    bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)) || min(c.r, min(c.g, c.b)) < -0.02; } float top(vec3 c) { return max(c.r, max(c.g, c.b)); } vec3 got(vec2 uv) { vec3 c = texture2D(tC, uv).rgb; bool b = bad(c); if (!b && top(c) < 20.0) return c; vec3 d = texture2D(tC, uv + vec2(0.0025, 0.004)).rgb; if (bad(d)) return b ? vec3(0.5) : c; return !b && top(d) > top(c) * 0.1 ? c : d; }
    void main() { vec2 v = vel(vUv); vec3 c = got(vUv); float n = 1.0; float far1 = length(v * vec2(textureSize(tC, 0))); /* how many dots long the smear is: one that nobody can see is not drawn, a short one needs few reads */ if (far1 > 1.0) { float many = min(uN, 2.0 + floor(far1 * 0.5)), j = r1(gl_FragCoord.xy) - 0.5; for (float i = 0.0; i < 16.0; i++) { if (i >= many) break; vec2 q = vUv + v * ((i + 0.5 + j) / many - 0.5); vec2 o = vel(q); float k = 0.01 + smoothstep(0.05, 0.9, dot(o, o) / (dot(v, v) + 1e-8)); c += min(got(q), 5.0) * k; n += k; } } gl_FragColor = vec4(c / n, texture2D(tC, vUv).a); }`);
  const dof = pass({ tC: { value: null }, tD: { value: null }, uNear: { value: 1 }, uFar: { value: 2 }, uFocus: { value: 10 }, uAper: { value: 0 }, uAsp: { value: 1 } }, /* glsl */`
    varying vec2 vUv; uniform sampler2D tC, tD; uniform float uNear, uFar, uFocus, uAper, uAsp;
    float dist(vec2 uv) { float z = texture2D(tD, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    float coc(float d) { return clamp(uAper * (d - uFocus) / d, -0.022, 0.016); }
    float r1(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)) || min(c.r, min(c.g, c.b)) < -0.02; } float top(vec3 c) { return max(c.r, max(c.g, c.b)); } vec3 got(vec2 uv) { vec3 c = texture2D(tC, uv).rgb; bool b = bad(c); if (!b && top(c) < 20.0) return c; vec3 d = texture2D(tC, uv + vec2(0.0025, 0.004)).rgb; if (bad(d)) return b ? vec3(0.5) : c; return !b && top(d) > top(c) * 0.1 ? c : d; }
    void main() { float d0 = dist(vUv), c0 = coc(d0); vec3 c = min(got(vUv), 9.0); float n = 1.0, turn = r1(gl_FragCoord.xy) * 6.283, R = max(abs(c0), 0.012);
      for (float i = 1.0; i < 34.0; i++) { float r = sqrt(i / 34.0) * R, an = i * 2.39996 + turn * 0.25; vec2 q = vUv + vec2(cos(an) / uAsp * 0.82, sin(an)) * r; float d = dist(q), k = abs(coc(d)); if (d > d0) k = min(k, abs(c0) * 1.5); float w = smoothstep(r - 0.0012, r + 0.0006, k); vec3 s = min(got(q), 3.0); w *= 1.0 + 0.6 * smoothstep(1.0, 4.0, s.r); c += s * w; n += w; }
      gl_FragColor = vec4(c / n, texture2D(tC, vUv).a); }`);
  const down = pass({ tC: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, /* glsl */`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uFirst; vec3 g(vec2 o) { vec3 c = clamp(texture2D(tC, vUv + o * uPx).rgb, 0.0, 24.0); if (uFirst > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.1, 3.2, l) * 0.9 + 0.035; } return c; }
    void main() { vec3 c = g(vec2(0.0)) * 0.25 + (g(vec2(1.0)) + g(vec2(-1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, 1.0))) * 0.125 + (g(vec2(2.0, 0.0)) + g(vec2(-2.0, 0.0)) + g(vec2(0.0, 2.0)) + g(vec2(0.0, -2.0))) * 0.0625; gl_FragColor = vec4(c, 1.0); }`);
  const up = pass({ tC: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 } }, /* glsl */`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uK; vec3 g(float x, float y) { return texture2D(tC, vUv + vec2(x, y) * uPx).rgb; } void main() { vec3 c = g(0.0, 0.0) * 0.25 + (g(1.0, 0.0) + g(-1.0, 0.0) + g(0.0, 1.0) + g(0.0, -1.0)) * 0.125 + (g(1.0, 1.0) + g(-1.0, 1.0) + g(1.0, -1.0) + g(-1.0, -1.0)) * 0.0625; gl_FragColor = vec4(c * uK, 1.0); }`, true);
  // the streak, the shafts of light and the ghosts in the lens: soft things, so worked out on a small picture
  const lensy = pass({ tS: { value: null }, uSunAt: { value: new THREE.Vector3() }, uRay: { value: new THREE.Vector3() }, uStreak: { value: 1 }, uAsp: { value: 1.7 } }, /* glsl */`varying vec2 vUv; uniform sampler2D tS; uniform vec3 uSunAt, uRay; uniform float uStreak, uAsp;
    float r1(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main() { vec3 c = vec3(0.0), st = vec3(0.0); for (float i = -7.0; i <= 7.0; i++) st += texture2D(tS, vUv + vec2(i * 0.030, 0.0)).rgb * exp(-i * i * 0.05); c += st * vec3(0.20, 0.42, 0.75) * 0.018 * uStreak; // the blue streak of an anamorphic lens
      if (uSunAt.z > 0.0) { vec2 s = uSunAt.xy * 0.5 + 0.5, d = s - vUv; vec3 ray = vec3(0.0); float j = r1(gl_FragCoord.xy); for (float i = 0.0; i < 18.0; i++) ray += max(texture2D(tS, vUv + d * (i + j) / 18.0 * 0.85).rgb, 0.0) * (1.0 - i / 18.0); c += ray / 18.0 * uRay * 0.42 * uSunAt.z;
        for (float i = 1.0; i < 5.0; i++) { vec2 g = 0.5 - (s - 0.5) * (i * 0.42 - 0.35); float rr = length((vUv - g) * vec2(uAsp, 1.0)), sz = 0.025 + 0.022 * i; c += vec3(0.10 + 0.03 * i, 0.08, 0.14 - 0.02 * i) * smoothstep(sz, sz * 0.82, rr) * 0.10 * uSunAt.z; } }
      gl_FragColor = vec4(c, 1.0); }`);
  // The ink, from the depth of the picture. 1 / distance is flat over every flat face, so what is left when the middle is taken from the mean of two opposite neighbours is an edge: positive just outside the outline of what stands in front, and in every hollow where two things meet. alpha of the picture says whether a thing is inked (0 no, 1 yes, 2 yes, and leave its own colours alone).
  // Eight points round (four pairs) on a phone and sixteen on a laptop, at many angles and lengths: the more of them hit, the blacker, so the line ends softly and has no stairs. How far out a hit still counts is the width of the line: wide near by and on the side away from the light, a hair further off.
  const INK = /* glsl */`uniform highp sampler2D tD; uniform vec3 uEye; uniform vec2 uLight2; uniform float uPaint, uPen; float iM, iSum, iIn, iBest, iTop; vec2 iC, iAt;
    float inv(vec2 uv) { return mix(uEye.x, uEye.y, texture2D(tD, uv).x); }
    float gap(float s, float n) { float step1 = 2.0 * s / (n * n), lo = 0.022 + 0.0065 / n; return smoothstep(lo, lo * 2.2, step1); } // how deep the step is, in metres: a hand on a belly counts near by, only whole figures far off
    vec2 pair(vec2 e, float k) { vec2 o = e * uPen * uPx; float x = inv(iC + o), y = inv(iC - o), n = max(x, y), s = (x + y) * 0.5 - iM, r = length(e), side = x > y ? 1.0 : -1.0, w = (0.72 + 2.5 * smoothstep(${low ? '0.050, 0.190' : '0.080, 0.320'}, n * uEye.z)) * (1.0 + 0.62 * side * dot(e / r, uLight2)), g = smoothstep(-0.75, 0.75, w - r), h = gap(s, n) * g;
      if (h > iBest) { iBest = h; iAt = iC + o * side; iTop = n; } iSum += k * h; iIn += r < 1.0 ? gap(-s, iM) : 0.0; return vec2(x, y); }
    float ink(vec2 uv) { iC = (floor(uv / uPx) + 0.5) * uPx; iM = inv(iC); iSum = iIn = iBest = 0.0; iTop = iM; iAt = iC;
${low ? `      pair(vec2(0.86, 0.42), 1.5); pair(vec2(-0.42, 0.86), 1.5); pair(vec2(0.35, 1.45), 1.0); pair(vec2(-1.45, 0.35), 1.0); pair(vec2(1.90, 1.25), 1.0); pair(vec2(-1.25, 1.90), 1.0); float k = smoothstep(0.25, 2.0, iSum), fold = 0.0;` : `      vec2 h = pair(vec2(0.95, 0.0), 1.5), v = pair(vec2(0.0, 0.95), 1.5); pair(vec2(1.0, 1.0), 1.0); pair(vec2(-1.0, 1.0), 1.0); pair(vec2(1.85, 0.77), 1.0); pair(vec2(-0.77, 1.85), 1.0); pair(vec2(1.05, 2.45), 1.0); pair(vec2(-2.45, 1.05), 1.0); float k = smoothstep(0.20, 1.9, iSum), fold = 0.0;
      { // a fold: two faces that meet in a hollow at a clear angle. The slope of 1 / distance across the picture is the face's own normal, so four neighbours give four of them
        vec2 a = (iC - 0.5) * vec2(uPx.y / uPx.x, 1.0) / uEye.z, st = floor(0.95 * uPen + 0.5) * uPx.y / uEye.z * vec2(1.0); float l = (iM - h.y) / st.x, r = (h.x - iM) / st.x, d = (iM - v.y) / st.y, u = (v.x - iM) / st.y;
        vec3 A = normalize(vec3(l, d, iM - a.x * l - a.y * d)), B = normalize(vec3(r, u, iM - a.x * r - a.y * u)), C = normalize(vec3(l, u, iM - a.x * l - a.y * u)), D = normalize(vec3(r, d, iM - a.x * r - a.y * d)); float hollow = (h.x + h.y + v.x + v.y) * 0.25 - iM;
        fold = smoothstep(0.82, 0.48, min(dot(A, B), dot(C, D))) * step(0.0, hollow) * smoothstep(0.10, 0.24, iM * uEye.z); }`}
      float in1 = ${low ? '0.22' : '0.45'} * min(1.0, iIn) * smoothstep(${low ? '0.060, 0.140' : '0.090, 0.220'}, iM * uEye.z); // and a breath inside the outline, over the pale hairline that a bright background leaves there
      k *= smoothstep(0.050, 0.135, iTop * uEye.z); float a1 = k > 0.01 ? min(1.0, texture2D(tC, iAt).a) : 0.0, a0 = max(in1, fold) > 0.01 ? min(1.0, texture2D(tC, iC).a) : 0.0; return max(k * a1 * a1, max(in1, 0.85 * fold) * a0 * a0); }`;
  // uFish: how much a very wide lens bends straight lines
  const last = pass({ tC: { value: null }, tB: { value: null }, tS: { value: null }, tT: { value: null }, tG: { value: null }, uPx: { value: new THREE.Vector2() }, uCrisp: { value: 0.10 }, uTitle: { value: 0 }, uExp: { value: 0.475 }, uFrame: { value: 0 }, uFade: { value: 1 }, uFlash: { value: 0 }, uDim: { value: 0 }, uFilm: { value: 0 }, uAsp: { value: 1.7 }, uSunAt: { value: new THREE.Vector3() }, uRes: { value: new THREE.Vector2(1, 1) }, uSat: { value: 1.10 }, uDark: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector3() }, uBend: { value: 0.28 }, uEdge: { value: 0.32 }, uUp: { value: 1 }, uRay: { value: new THREE.Vector3() }, uStreak: { value: 1 }, uFish: { value: 0 }, tD: { value: null }, uEye: { value: new THREE.Vector3() }, uLight2: { value: new THREE.Vector2() }, uPaint: PAINT, uPen: { value: 1 } }, /* glsl */`
    varying vec2 vUv; uniform sampler2D tC, tB, tS, tT, tG; uniform vec2 uPx; ${INK} uniform float uCrisp; uniform float uTitle, uExp, uFrame, uFade, uFlash, uDim, uFilm, uAsp; uniform vec3 uSunAt, uDark, uLight, uRay; uniform vec2 uRes; uniform float uSat, uBend, uEdge, uStreak, uFish, uUp;
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 aces(vec3 c) { c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; vec3 a = c * (c + 0.0245786) - 0.000090537, b = c * (0.983729 * c + 0.4329510) + 0.238081; return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * (a / b), 0.0, 1.0); }
    vec3 soft(vec3 c) { return c / (1.0 + c); } vec3 raw(vec2 uv) { return soft(clamp(texture2D(tC, uv).rgb, 0.0, 60.0)); } vec3 cubic(vec2 uv) { // enlarging: a sharp curve through sixteen neighbours in nine reads, held within what is really there, so there are neither steps nor halos
      vec2 p = uv / uPx - 0.5, i = floor(p), f = p - i, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2, a = (i - 0.5) * uPx, b = (i + 0.5 + w2 / w12) * uPx, c = (i + 2.5) * uPx;
      vec3 A = raw(vec2(b.x, a.y)), B = raw(vec2(a.x, b.y)), C = raw(b), D = raw(vec2(c.x, b.y)), E = raw(vec2(b.x, c.y)); float wa = w12.x * w0.y, wb = w0.x * w12.y, wc = w12.x * w12.y, wd = w3.x * w12.y, we = w12.x * w3.y; vec3 s = (A * wa + B * wb + C * wc + D * wd + E * we) / (wa + wb + wc + wd + we); return clamp(s, min(C, min(min(A, B), min(D, E))), max(C, max(max(A, B), max(D, E)))); }
    float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
    vec3 clean(vec2 uv) { // stairs along hard edges are smoothed (many small samples average badly when one side is ten times as bright), and everything else is sharpened a little
      vec3 m = uUp > 1.04 ? cubic(uv) : raw(uv), a = raw(uv + uPx * vec2(-0.75, -0.75)), b = raw(uv + uPx * vec2(0.75, -0.75)), c = raw(uv + uPx * vec2(-0.75, 0.75)), d = raw(uv + uPx * vec2(0.75, 0.75)); float lm = lum(m), la = lum(a), lb = lum(b), lc = lum(c), ld = lum(d), lo = min(lm, min(min(la, lb), min(lc, ld))), hi = max(lm, max(max(la, lb), max(lc, ld))), edge = smoothstep(0.20, 0.42, (hi - lo) / (hi + 0.06));
      vec3 mn = min(m, min(min(a, b), min(c, d))), mx = max(m, max(max(a, b), max(c, d))), k = -sqrt(clamp(min(mn, 1.0 - mx) / max(mx, 1e-3), 0.0, 1.0)) * uCrisp, s = clamp((m + (a + b + c + d) * k) / (1.0 + 4.0 * k), mn * 0.97, min(mx * 1.02, vec3(0.985)));
      if (edge > 0.01) { vec2 g = vec2(-((la + lb) - (lc + ld)), (la + lc) - (lb + ld)); float few = max((la + lb + lc + ld) * 0.03, 0.008), r = 1.0 / (min(abs(g.x), abs(g.y)) + few); g = clamp(g * r, -5.0, 5.0) * uPx; vec3 e = 0.5 * (raw(uv + g * (1.0 / 3.0 - 0.5)) + raw(uv + g * (2.0 / 3.0 - 0.5))), f = e * 0.5 + 0.25 * (raw(uv - g * 0.5) + raw(uv + g * 0.5)); float lf = lum(f); s = mix(s, lf < lo || lf > hi ? e : f, edge); }
      return s / (1.0 - min(s, 0.985)); }
    void main() {
      vec2 q = vUv - 0.5; float r2 = dot(q * vec2(uAsp / 1.7, 1.0), q * vec2(uAsp / 1.7, 1.0)), fr = dot(q * vec2(uAsp, 1.0), q * vec2(uAsp, 1.0)); vec2 uv = 0.5 + q * (1.0 + uFish * fr) / (1.0 + uFish * 0.25 * (uAsp * uAsp + 1.0)); vec2 ca = q * r2 * 0.0010 * uFilm;
      vec3 c = uFilm > 0.0 && uCrisp <= 0.0 ? vec3(texture2D(tC, uv + ca).r, texture2D(tC, uv).g, texture2D(tC, uv - ca).b) : uCrisp > 0.0 ? clean(uv) : texture2D(tC, uv).rgb;
      float art = 0.0; if (uPaint > 0.0) art = uPaint * (1.0 - smoothstep(1.15, 1.75, texture2D(tC, uv).a)); // how far this point is painted
      c = max(c, 0.0); vec3 bl = texture2D(tB, uv).rgb; c += bl * mix(0.16, 0.085, uPaint);
${low ? '' : '      c += texture2D(tG, vUv).rgb * (1.0 - 0.6 * uPaint);\n'}      c = mix(c, c * 0.30, uDim); c *= 1.0 - uEdge * smoothstep(0.08, 0.66, r2);
      c = aces(c * uExp * 1.65); float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat); c = pow(max(c, 0.0), vec3(1.06, 1.0, 0.965)); // teal in the shadows, amber in the light
      c = mix(c * uDark, c * uLight, smoothstep(0.03, 0.62, l)); c = mix(c, c * c * (3.0 - 2.0 * c), uBend); c += vec3(0.0015, 0.0035, 0.006) * (1.0 - l);
      if (art > 0.0) { float v = dot(c, vec3(0.2126, 0.7152, 0.0722)); vec3 q = max(mix(vec3(v), c, 1.22), 0.0); q = mix(q, q * q * (3.0 - 2.0 * q), 0.34) * 1.06; q += vec3(0.0085, 0.0030, 0.0110) * smoothstep(0.10, 0.0, v); c = mix(c, q, art); } // the poster: richer, harder, its black an aubergine
      if (uPaint > art) { float v = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, max(mix(vec3(v), c, 1.10), 0.0) * 1.22, uPaint - art); } // printed boards keep their colours and stay the brightest thing behind
      if (uPaint > 0.0) c = mix(c, vec3(0.0103, 0.0048, 0.0116), ink(uv) * uPaint * 0.94);
      c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); l = dot(c, vec3(0.333));
      float gr = h2(floor(gl_FragCoord.xy) + fract(uFrame * 0.61803) * 517.0) + h2(floor(gl_FragCoord.xy * 0.5) + fract(uFrame * 0.7549) * 311.0) - 1.0; c += gr * (0.006 + 0.022 * uFilm) * (1.0 - 0.8 * uPaint) * (0.35 + l * (1.0 - l) * 2.4);
      c += uFlash * vec3(1.0, 0.95, 0.88); c *= uFade; if (uTitle > 0.0) { vec4 t = texture2D(tT, vUv); c = c * (1.0 - t.a * uTitle) + t.rgb * uTitle; }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`);

  // The finished painting once more, for its stairs: ink and paint have hard borders, and only here do they all exist. At a border it looks along it both ways for where the step ends, and moves the border there by as much of a dot as the true line would have covered (the way of FXAA). Flat places cost five reads.
  const tidy = pass({ tC: { value: null }, uPx: { value: new THREE.Vector2() } }, /* glsl */`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx;
    float L(vec2 p) { return dot(textureLod(tC, p, 0.0).rgb, vec3(0.30, 0.59, 0.11)); }
    void main() { vec4 C = textureLod(tC, vUv, 0.0); float m = dot(C.rgb, vec3(0.30, 0.59, 0.11)), n = L(vUv + vec2(0.0, uPx.y)), s = L(vUv - vec2(0.0, uPx.y)), e = L(vUv + vec2(uPx.x, 0.0)), w = L(vUv - vec2(uPx.x, 0.0)), hi = max(m, max(max(n, s), max(e, w))), lo = min(m, min(min(n, s), min(e, w))), span = hi - lo;
      if (span > max(0.035, hi * 0.09)) { float ne = L(vUv + uPx), sw = L(vUv - uPx), nw = L(vUv + uPx * vec2(-1.0, 1.0)), se = L(vUv + uPx * vec2(1.0, -1.0));
        bool flat1 = abs(nw + sw - 2.0 * w) + 2.0 * abs(n + s - 2.0 * m) + abs(ne + se - 2.0 * e) >= abs(nw + ne - 2.0 * n) + 2.0 * abs(w + e - 2.0 * m) + abs(sw + se - 2.0 * s); float a = flat1 ? s : w, b = flat1 ? n : e, ga = abs(a - m), gb = abs(b - m), side = ga >= gb ? -1.0 : 1.0, g = 0.25 * max(ga, gb), mid = 0.5 * (m + (ga >= gb ? a : b));
        vec2 up = flat1 ? vec2(0.0, uPx.y) : vec2(uPx.x, 0.0), go = flat1 ? vec2(uPx.x, 0.0) : vec2(0.0, uPx.y), o = vUv + up * side * 0.5; float t1 = 1.0, t2 = 1.0, d1 = L(o - go) - mid, d2 = L(o + go) - mid; bool e1 = abs(d1) >= g, e2 = abs(d2) >= g;
        for (int i = 0; i < 6; i++) { if (e1 && e2) break; float by = i < 2 ? 1.0 : i < 4 ? 2.0 : 4.0; if (!e1) { t1 += by; d1 = L(o - go * t1) - mid; e1 = abs(d1) >= g; } if (!e2) { t2 += by; d2 = L(o + go * t2) - mid; e2 = abs(d2) >= g; } }
        bool near1 = t1 < t2; float end = near1 ? d1 : d2, k = (end < 0.0) != (m - mid < 0.0) ? 0.5 - min(t1, t2) / (t1 + t2) : 0.0, sub = clamp(abs((2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0 - m) / span, 0.0, 1.0); sub = sub * sub * (3.0 - 2.0 * sub); k = max(k, sub * sub * 0.72); C = textureLod(tC, vUv + up * side * k, 0.0); }
      gl_FragColor = C; }`);

  const VP = new THREE.Matrix4(), sunAt = new THREE.Vector3(), v = new THREE.Vector3(), LV = low ? 4 : 6, tris = { calls: 0, triangles: 0 }; let flare = 1;
  function setMood(name) { const g = GRADE[name] || GRADE.sunset, u = last.uniforms; u.uExp.value = g.exp; u.uSat.value = g.sat; u.uDark.value.set(...g.dark); u.uLight.value.set(...g.light); u.uBend.value = g.bend; u.uEdge.value = g.edge; u.uRay.value.set(...g.ray); lensy.uniforms.uRay.value.set(...g.ray); lensy.uniforms.uStreak.value = u.uStreak.value = g.streak; flare = g.flare; }
  setMood('sunset');
  function resize(w, h) {
    w |= 0; h |= 0; if (w === W && h === H) return; W = w; H = h; for (const t of [shot, a, b, glow, ...mips]) t?.dispose(); shot?.depthTexture?.dispose();
    shot = make(w, h, { type: THREE.HalfFloatType, samples }); shot.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); a = make(w, h); b = null; glow = low ? null : make(w >> 2, h >> 2); last.uniforms.uPx.value.set(1 / w, 1 / h); mips = []; for (let i = 1; i <= LV; i++) mips.push(make(w >> i, h >> i));
  }
  return {
    U: last.uniforms, resize, setMood, again() { W = H = 0; },
    rest() { for (const t of [shot, a, b, glow, ...mips]) t?.dispose(); shot?.depthTexture?.dispose(); shot = a = b = glow = null; mips = []; W = H = 0; }, // nobody is looking: made again by the next resize()
    // o: { prev: view-projection a shutter ago, who, move, shutter, focus, aperture, film, fish }
    render(world, camera, o = {}) {
      renderer.setRenderTarget(shot); renderer.render(world, camera); tris.calls = renderer.info.render.calls; tris.triangles = renderer.info.render.triangles;
      camera.updateMatrixWorld(); VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); let from = shot;
      if (o.prev && o.shutter && (!low || o.film)) { const u = blur.uniforms; u.tC.value = shot.texture; u.tD.value = shot.depthTexture; u.uInv.value.copy(VP).invert(); u.uPrev.value.copy(o.prev); u.uWho.value.copy(o.who); u.uMove.value.copy(o.move); u.uShut.value = o.shutter; u.uPeri.value = o.film ? 0 : LOOK.uRush.value.x; u.uN.value = o.film ? 15 : 7; run(blur, a); from = a; }
      if (o.aperture) { const u = dof.uniforms; u.tC.value = from.texture; u.tD.value = shot.depthTexture; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uFocus.value = o.focus; u.uAper.value = o.aperture; u.uAsp.value = W / H; b ||= make(W, H); run(dof, b); from = b; }
      let src = from; for (let i = 0; i < LV; i++) { down.uniforms.tC.value = src.texture; down.uniforms.uPx.value.set(1 / src.width, 1 / src.height); down.uniforms.uFirst.value = i ? 0 : 1; run(down, mips[i]); src = mips[i]; }
      const auto = renderer.autoClear; renderer.autoClear = false; for (let i = LV - 1; i > 0; i--) { up.uniforms.tC.value = mips[i].texture; up.uniforms.uPx.value.set(1 / mips[i].width, 1 / mips[i].height); up.uniforms.uK.value = 0.85; run(up, mips[i - 1]); } renderer.autoClear = auto;
      sunAt.copy(camera.position).addScaledVector(SUN, 1000).project(camera); v.copy(SUN).transformDirection(camera.matrixWorldInverse); const off = Math.max(Math.abs(sunAt.x), Math.abs(sunAt.y)), u = last.uniforms;
      lensy.uniforms.uSunAt.value.set(sunAt.x, sunAt.y, v.z < 0 ? Math.max(0, Math.min(1, (2.0 - off) / 1.0)) * flare : 0); u.tC.value = from.texture; u.tB.value = mips[0].texture; if (glow) { const g = lensy.uniforms; g.tS.value = mips[Math.min(LV - 1, 3)].texture; g.uAsp.value = W / H; run(lensy, glow); u.tG.value = glow.texture; } u.uFilm.value = o.film ? 0.6 : 0; const tidied = PAINT.value > 0; u.uCrisp.value = o.aperture || low && tidied && W >= renderer.domElement.width * 0.96 ? 0 : 0.10 * (1 - 0.8 * PAINT.value); /* on a phone the last look over the painting takes the place of the first */ { const c = renderer.domElement; u.uUp.value = tidied ? 1 : c.width / Math.max(1, W); } /* a soft lens stays soft */ u.uFish.value = o.fish || 0; u.tD.value = shot.depthTexture; /* always: one that was let go of would be made again and never freed */ if (PAINT.value > 0) { const n = camera.near, f = camera.far, t = 2 * Math.tan(camera.fov * Math.PI / 360); u.uEye.value.set(1 / n, 1 / f, 1 / t); const l = Math.hypot(v.x, v.y) || 1; u.uLight2.value.set(v.x / l, v.y / l); u.uPen.value = Math.max(0.9, Math.min(1.9, Math.min(W, H) / 640)) * (low ? 1.20 : 1.12); } u.uAsp.value = W / H; u.uRes.value.set(W, H); if (tidied) { const to = from === a ? (b ||= make(W, H)) : a; run(last, to); tidy.uniforms.tC.value = to.texture; tidy.uniforms.uPx.value.set(1 / W, 1 / H); run(tidy, null); } else run(last, null); return tris;
    },
    vp: VP,
  };
}
