// Light and air shared by everything outdoors: sun or moon, skylight, haze that thickens with distance, in six moods. All values are linear light.
import * as THREE from 'three'; import { lendTex } from './lend.js'; import { PAINT, BEHIND } from './paint.js';

const AZ = Math.atan2(0.80, 0.44), EL = 15 * Math.PI / 180;
export const SUN = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL)); // matches the sun in the sky photograph and the baked mountain shadows
export const SUN_COL = new THREE.Color(2.30, 1.80, 1.30);

// One row a mood. sh: skylight as nine numbers per colour, worked out from each sky (sunset: tools/tex.py, the rest: the sky shader in world.js). haze: away from and toward the light, then its glow.
// air: thickness near the valley floor, thickness everywhere, how fast it thins with height, gusts. keep: how fast red, green and blue are lost. soft: how far cloud smears the shadows. drift: snow blowing along the ground.
const MOOD = {
  sunset: { sky: 0, sun: [2.38, 1.94, 1.60], tint: [0.94, 1.0, 1.07], haze: [[0.300, 0.305, 0.475], [0.74, 0.46, 0.43], [1.05, 0.60, 0.30]], air: [0.00021, 0.000046, 620, 0], keep: [0.72, 1.0, 1.38], cloud: 0.30, soft: 0, drift: 0.32, lamp: 0, sea: 0.75,
    sh: [[1.270, 1.290, 1.340], [-0.0943, -0.0514, -0.0153], [0.0547, 0.0465, 0.0302], [0.0792, 0.0495, 0.0114], [0.0230, 0.0178, 0.0088], [0.0219, 0.0190, 0.0119], [0.0043, 0.0017, -0.0024], [0.0180, 0.0114, 0.0032], [0.0350, 0.0291, 0.0134]] },
  bluebird: { sky: 1, sun: [2.60, 2.45, 2.20], tint: [1.02, 1.03, 0.98], haze: [[0.42, 0.59, 0.86], [0.62, 0.76, 0.94], [0.50, 0.48, 0.42]], air: [0.00012, 0.000052, 560, 0], keep: [0.62, 1.0, 1.65], cloud: 0.45, soft: 0, drift: 0.26, lamp: 0, sea: 0.40,
    sh: [[1.2336, 1.4687, 2.0297], [-0.3922, -0.2882, -0.0859], [0.0329, 0.0391, 0.0518], [0.0684, 0.0779, 0.0983], [0.0048, 0.0065, 0.0101], [0.0054, 0.0063, 0.0077], [-0.0008, 0.0062, 0.0132], [0.0126, 0.0156, 0.0219], [0.0327, 0.0467, 0.0622]] },
  storm: { sky: 2, sun: [0.86, 0.86, 0.84], tint: [1, 1, 1], haze: [[0.33, 0.40, 0.50], [0.62, 0.66, 0.70], [0.42, 0.38, 0.32]], air: [0.0027, 0, 1e5, 1], keep: [0.96, 1.0, 1.05], cloud: 0, soft: 0.62, drift: 1, lamp: 0, sea: 0,
    sh: [[1.2382, 1.3847, 1.6132], [0.2695, 0.3066, 0.3281], [0.0677, 0.0657, 0.0635], [0.0794, 0.0695, 0.0560], [0.0146, 0.0129, 0.0096], [0.0140, 0.0139, 0.0127], [-0.0003, 0.0008, 0.0024], [0.0097, 0.0085, 0.0069], [0.0150, 0.0157, 0.0170]] },
  night: { sky: 3, sun: [0.44, 0.56, 0.80], tint: [2.4, 2.45, 2.75], haze: [[0.036, 0.066, 0.135], [0.070, 0.110, 0.195], [0.13, 0.17, 0.25]], air: [0.00024, 0.000060, 600, 0], keep: [0.75, 1.0, 1.4], cloud: 0, soft: 0, drift: 0, lamp: 1, sea: 0.65,
    sh: [[0.1596, 0.2583, 0.4144], [-0.0534, -0.0583, -0.0889], [0.0111, 0.0311, 0.0286], [0.0046, 0.0072, 0.0092], [0.0006, 0.0011, 0.0011], [0.0028, 0.0082, 0.0068], [-0.0002, 0.0007, 0.0014], [0.0007, 0.0002, 0.0009], [0.0015, 0.0016, 0.0053]] },
  dawn: { sky: 4, sun: [2.20, 1.52, 1.14], tint: [1, 1, 1], haze: [[0.215, 0.255, 0.420], [0.50, 0.42, 0.45], [0.85, 0.52, 0.36]], air: [0.00042, 0.000085, 520, 0], keep: [0.78, 1.0, 1.25], cloud: 0.18, soft: 0, drift: 0.25, lamp: 0.35, sea: 1,
    sh: [[0.760, 0.920, 1.340], [-0.060, -0.030, 0.020], [0.070, 0.045, 0.040], [0.125, 0.075, 0.060], [0.02, 0.015, 0.01], [0.012, 0.01, 0.01], [0, 0, 0], [0.018, 0.012, 0.008], [0.03, 0.025, 0.02]] },
  clearing: { sky: 5, sun: [2.74, 2.20, 1.62], tint: [1, 1, 1], haze: [[0.235, 0.315, 0.455], [0.60, 0.55, 0.54], [1.15, 0.72, 0.34]], air: [0.00026, 0.000052, 460, 0.35], keep: [0.74, 1.0, 1.35], cloud: 0.42, soft: 0, drift: 0.35, lamp: 0.25, sea: 0.62,
    sh: [[0.880, 1.040, 1.380], [0.050, 0.060, 0.080], [0.080, 0.060, 0.040], [0.150, 0.110, 0.070], [0.02, 0.015, 0.01], [0.012, 0.01, 0.01], [0, 0, 0], [0.018, 0.012, 0.008], [0.03, 0.025, 0.02]] },
  // the sun has just gone: the light comes from the glow it left, wide and weak, and the lamps in the valley are on
  dusk: { sky: 6, sun: [0.40, 0.25, 0.20], tint: [1, 1, 1], haze: [[0.100, 0.135, 0.225], [0.27, 0.190, 0.225], [0.55, 0.25, 0.12]], air: [0.00022, 0.000024, 560, 0], keep: [0.80, 1.0, 1.25], cloud: 0, soft: 0.30, drift: 0, lamp: 0.85, sea: 0.45,
    sh: [[0.500, 0.660, 0.920], [0.010, 0.020, 0.050], [0.040, 0.030, 0.030], [0.075, 0.050, 0.045], [0.02, 0.012, 0.01], [0.012, 0.008, 0.01], [0, 0, 0], [0.022, 0.012, 0.010], [0.03, 0.02, 0.02]] },
  // a park at night under cold floodlights: the "sun" is the bank of lamps on the left, and reaches no further than the park (local)
  floodlit: { sky: 7, sun: [1.62, 1.82, 2.05], tint: [1, 1, 1], haze: [[0.050, 0.070, 0.135], [0.110, 0.130, 0.215], [0.20, 0.23, 0.29]], air: [0.00130, 0.000060, 260, 0.35], keep: [0.92, 1.0, 1.10], cloud: 0, soft: 0, drift: 0.12, lamp: 1, sea: 0.4, local: 1,
    sh: [[0.560, 0.700, 0.980], [-0.040, -0.040, -0.060], [0.020, 0.030, 0.030], [0.040, 0.046, 0.050], [0.004, 0.004, 0.004], [0.004, 0.006, 0.006], [0, 0, 0], [0.003, 0.003, 0.003], [0.004, 0.004, 0.005]] },
};
export const MOODS = Object.keys(MOOD), FILM = { sunset: 0.485, bluebird: 0.382, storm: 0.62, night: 0.62, dawn: 0.60, dusk: 0.76, floodlit: 0.60, clearing: 0.53 }; // the exposure of each mood in post.js: a painted colour is chosen as it is to be seen

export const LOOK = {
  uSunDir: { value: SUN }, uSunCol: { value: SUN_COL }, uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, uTime: { value: 0 },
  uHaze: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uAir: { value: new THREE.Vector4() }, uKeep: { value: new THREE.Vector3() }, uSky: { value: 0 }, // which sky: a place in MOODS
  uCloud: { value: 0 }, uSoft: { value: 0 }, uDrift: { value: 0 }, uLamp: { value: 0 }, uSea: { value: 0 }, uLocal: { value: 0 }, uFeet: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 1e6, 0, 0)) }, uDeep: { value: 0.7 }, uReach: { value: new THREE.Vector4(0, 0, 0, 26) }, // cloud lying in the valley, how deep and soft the snow is, where the sharp shadows reach. cloud shadows on the range, blurred shadows, snow blowing along the ground, lamps under the banners
  uTrod: { value: new THREE.Vector4(0, -1e6, 1, 0) }, // where the party stands and how dark it is there (party.js sets it): snow many feet have gone over, and the light of the party on it
  uWho: { value: new THREE.Vector3(0, 1e6, 0) }, // where the rider is: trees between the lens and the rider thin out
  uRush: { value: new THREE.Vector4(0, 0, 1, 0) }, // riding fast: how fast, 0 to 1 (nothing below 70 km/h), then which way over the ground, and how far the snow running beside him has come
  uPaint: PAINT, uBack: BEHIND, uFilmX: { value: 1.25 }, // the painted party: how far, the one colour behind it (world.js sets it), and what undoes the film's exposure
  uLens: { value: 1 }, uGrow: { value: 0 }, // while riding, far banners are drawn bigger so they can be seen
  tSky: { value: null }, tSnow1: { value: null }, tSnow2: { value: null }, tRock: { value: null }, tRockN: { value: null }, tPine: { value: null }, tRelief: { value: null },
};
export let mood = 'sunset';
export function setMood(name) { // only numbers change, so it takes effect on the next frame
  const m = MOOD[name] || MOOD.sunset; mood = MOODS[m.sky]; SUN_COL.setRGB(...m.sun); m.sh.forEach((c, i) => LOOK.uSH.value[i].set(c[0] * m.tint[0], c[1] * m.tint[1], c[2] * m.tint[2])); m.haze.forEach((c, i) => LOOK.uHaze.value[i].set(...c));
  LOOK.uAir.value.set(...m.air); LOOK.uKeep.value.set(...m.keep); LOOK.uSky.value = m.sky; LOOK.uCloud.value = m.cloud; LOOK.uSoft.value = m.soft; LOOK.uDrift.value = m.drift; LOOK.uLamp.value = m.lamp; LOOK.uSea.value = m.sea; LOOK.uLocal.value = m.local || 0; LOOK.uFilmX.value = 1 / (1.65 * (FILM[mood] ?? 0.485)); return mood;
}
setMood('sunset');
// Soft dark spots where someone or something meets the snow: [{ x, y, z, r }], y the snow under it, r about half its width. The rider has one of their own. Call it each frame with the nearest dozen.
export function setFeet(list) { LOOK.uFeet.value.forEach((v, i) => { const q = list[i]; if (q) v.set(q.x, q.y, q.z, q.r); else v.set(0, 1e6, 0, 0); }); }

// Snow the wind has worked, as one tile: which way it leans (rg), how high the crest toward the sun stands (b: the light never turns, so small ridges can shade themselves), how open it lies (a).
const TURN = 1.22; let RELIEF = null;
const reliefAgain = () => relief(true); // out here: made inside, it would keep all that lies in there
function relief(again = false) {
  if (RELIEF && !again) return RELIEF; const S = 512, h = new Float32Array(S * S), out = new Uint8Array(S * S * 4), H = new Float32Array(4096); let r = 7; for (let i = 0; i < 4096; i++) H[i] = (r = (r * 16807) % 2147483647) / 2147483647;
  const n = (x, y, p, q, k) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const g = (i, j) => H[((((i % p) + p) % p) * 131 + (((j % q) + q) % q) * 977 + k * 389) & 4095]; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { // tongues that run with the wind (along y), sharp on one side; then scoops, then crumbs
    const x = i / S, y = j / S, wx = x + 0.050 * (n(x * 4, y * 5, 4, 5, 1) - 0.5) + 0.020 * (n(x * 11, y * 9, 11, 9, 2) - 0.5), a = n(wx * 13, y * 6, 13, 6, 3), b = n(wx * 29, y * 14, 29, 14, 4), c = n(x * 7, y * 7, 7, 7, 5), ra = 1 - Math.abs(a * 2 - 1), rb = 1 - Math.abs(b * 2 - 1);
    h[j * S + i] = (0.030 * ra * ra * (0.35 + c) + 0.0125 * rb * rb * (0.2 + 1.3 * a) + 0.030 * c + 0.0035 * n(x * 61, y * 37, 61, 37, 6) + 0.0016 * n(x * 128, y * 128, 128, 128, 7)); }
  const at = (i, j) => h[((j + S) % S) * S + (i + S) % S], sx = SUN.x * Math.cos(TURN) - SUN.z * Math.sin(TURN), sz = SUN.x * Math.sin(TURN) + SUN.z * Math.cos(TURN), sl = Math.hypot(sx, sz);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = (j * S + i) * 4, y = at(i, j); let up = 0, sum = 0; for (let k = 1; k < 34; k = Math.ceil(k * 1.45)) up = Math.max(up, (at(Math.round(i + sx / sl * k), Math.round(j + sz / sl * k)) - y) * S / k); for (const [a, b] of [[7, 0], [-7, 0], [0, 7], [0, -7], [3, 3], [-3, -3], [3, -3], [-3, 3]]) sum += at(i + a, j + b);
    out[o] = 127.5 + 127 * Math.max(-1, Math.min(1, (at(i - 1, j) - at(i + 1, j)) * S / 2)); out[o + 1] = 127.5 + 127 * Math.max(-1, Math.min(1, (at(i, j - 1) - at(i, j + 1)) * S / 2)); out[o + 2] = 255 * Math.min(1, up); out[o + 3] = 255 * Math.max(0, Math.min(1, 0.5 + (y - sum / 8) * 60)); }
  if (again) return out; RELIEF = lendTex(new THREE.DataTexture(out, S, S), reliefAgain); RELIEF.wrapS = RELIEF.wrapT = THREE.RepeatWrapping; RELIEF.magFilter = THREE.LinearFilter; RELIEF.minFilter = THREE.LinearMipmapLinearFilter; RELIEF.generateMipmaps = true; RELIEF.anisotropy = 8; RELIEF.needsUpdate = true; return RELIEF;
}

export const AIR_GLSL = /* glsl */`
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSH[9]; uniform float uTime; uniform vec3 uHaze[3]; uniform vec4 uAir; uniform vec3 uKeep;
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); // four corners of h21 worked out together: the same numbers for two thirds of the sums
  vec2 X = fract(vec2(i.x, i.x + 1.0) * 0.1031), Y = fract(vec2(i.y, i.y + 1.0) * 0.1031), a = X + 66.66, b = Y + Y, c = Y * 33.33; vec4 X4 = X.xyxy, d = X4 * (a.xyxy + b.xxyy) + c.xxyy, h = fract((X4 + Y.xxyy + d + d) * (X4 + d));
  h.xy = mix(h.xz, h.yw, f.x); return mix(h.x, h.y, f.y); }
float vn3(vec3 p) { float j = floor(p.y), f = p.y - j; f = f * f * (3.0 - 2.0 * f); return mix(vn(p.xz + j * vec2(37.3, 17.9)), vn(p.xz + (j + 1.0) * vec2(37.3, 17.9)), f); }
float vnf(vec2 p, float w) { return w > 1.1 ? 0.5 : mix(vn(p), 0.5, smoothstep(0.45, 1.1, w)); } // the same noise, gone to its middle before one pixel spans a whole lump (w: lumps under a pixel), so far slopes do not crawl
vec3 skylight(vec3 n) { return max(uSH[0] * 0.282095 + uSH[1] * 0.488603 * n.y + uSH[2] * 0.488603 * n.z + uSH[3] * 0.488603 * n.x + uSH[4] * 1.092548 * n.x * n.y + uSH[5] * 1.092548 * n.y * n.z
  + uSH[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) + uSH[7] * 1.092548 * n.x * n.z + uSH[8] * 0.546274 * (n.x * n.x - n.y * n.y), 0.0); }
vec3 hazeCol(vec3 d) { float s = max(dot(d, uSunDir), 0.0), side = dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz)) * 0.5 + 0.5;
  return mix(uHaze[0], uHaze[1], side * side) + uHaze[2] * (pow(s, 7.0) * 0.32 + pow(s, 40.0) * 0.45); }
vec3 air(vec3 c, vec3 wpos, vec3 eye) { // haze thins with height, so valleys fill up and summits stay crisp
  vec3 d = wpos - eye; float l = length(d); d /= l; float H = uAir.z, k = d.y * l / H, thin = exp(-max(eye.y + 420.0, 0.0) / H), depth = l * uAir.x * thin * (abs(k) > 0.001 ? (1.0 - exp(-k)) / k : 1.0) + l * uAir.y;
  if (uAir.w > 0.0 && l > 6.0) { vec2 g = vec2(atan(d.x, d.z) * 7.0, d.y * 9.0); depth *= 1.0 + uAir.w * 0.55 * (vn(g + vec2(uTime * 0.35, uTime * 0.10)) * 0.65 + vn(g * 2.7 + vec2(uTime * 0.9, 3.0)) * 0.35 - 0.5) * min(l * 0.01, 1.6); } // curtains of snow
  vec3 keep = exp(-depth * uKeep); return c * keep + hazeCol(d) * (1.0 - keep); }
`;

// The rider's own light, while riding: a soft fill from beside the lens and a cool line down both edges, most of it when the hour is dark. Films light him as they find him.
const HERO = `{ vec3 Nv = normalize(normal), Vv = normalize(vViewPosition); float day = smoothstep(0.35, 1.5, dot(uSunCol, vec3(0.3, 0.5, 0.2))) * uSunK * (1.0 - 0.45 * uLocal), dark1 = 1.0 - day, nv = clamp(dot(Nv, Vv), 0.0, 1.0), key = clamp(dot(Nv, normalize(vec3(-0.45, 0.62, 0.65))) * 0.7 + 0.3, 0.0, 1.0), rim1 = smoothstep(0.52, 0.12, nv) * smoothstep(-0.55, 0.35, Nv.y + 0.35 * abs(Nv.x));
  gl_FragColor.rgb += uGrow * (diffuseColor.rgb * key * mix(vec3(0.66, 0.62, 0.58), vec3(0.60, 0.58, 0.58), dark1) * mix(0.6, 1.0, vAO) + (diffuseColor.rgb * 0.7 + 0.10) * mix(vec3(1.0, 0.95, 0.86) * 0.75, vec3(0.74, 0.86, 1.10) * 0.85, dark1) * rim1); }`;
// Rider materials: three's own lighting plus our air. extra: { pars, color, rough, normal, vert, uniforms }
export function outdoors(mat, extra = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, LOOK, extra.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vRest; varying vec3 vRestN; attribute float aAO; varying float vAO; uniform float uTime; uniform float uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = position; vRestN = normal; vAO = aAO; ${extra.vert || ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = cameraPosition + mvPosition.xyz * mat3(viewMatrix);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${AIR_GLSL}\nvarying vec3 vW; varying vec3 vRest; varying vec3 vRestN; varying float vAO; uniform float uSunK;${extra.hero ? ' uniform float uGrow, uLocal;' : '\n#ifdef MATE\nuniform float uGrow, uLocal;\n#endif'}\n${extra.pars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= mix(0.55, 1.0, vAO); ${extra.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${extra.rough || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${extra.normal || ''}`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/(getDirectionalLightInfo\([^;]*;)/, '$1\n directLight.color *= uSunK;'))
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAO; reflectedLight.indirectSpecular *= mix(0.4, 1.0, vAO);')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
{ vec3 Nw = inverseTransformDirection(normal, viewMatrix); float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0), dim = 1.0 - 0.75 * uSunK; gl_FragColor.rgb += vAO * (diffuseColor.rgb * skylight(normalize(Nw + vec3(0.0, 0.5, 0.0))) * 0.30 * dim + (diffuseColor.rgb * 0.6 + 0.025) * (skylight(Nw) * dim + uSunCol * uSunK * 0.25 * max(dot(Nw, uSunDir), 0.0)) * rim * 0.9);
  vec3 Vw = normalize(vW - cameraPosition); float into = max(dot(normalize(Vw.xz + 1e-5), normalize(uSunDir.xz)), 0.0), low1 = smoothstep(0.75, 0.15, uSunDir.y), thin = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.4); // a low light behind someone draws a bright line round them
  gl_FragColor.rgb += (diffuseColor.rgb * 0.75 + 0.12) * (uSunCol * uSunK * 1.25 + uHaze[2] * 2.2) * vAO * thin * low1 * (0.30 + 0.70 * into) * smoothstep(-0.25, 0.65, dot(Nw, uSunDir) + 0.35 * Nw.y); } // snow all round throws light back into the shade, and picks out the outline
${extra.hero ? HERO : `
#ifdef MATE
${HERO.replace('uGrow * (', '0.8 * uGrow * (')}
#endif`}
gl_FragColor.rgb = air(gl_FragColor.rgb, vW, cameraPosition);`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([extra.vert, extra.color, extra.normal, extra.rough, extra.pars]); return mat;
}

// ---- the painted people ----
// Everybody at the party is painted over what the light made of them: three or four flat steps with crisp borders, shadows in the colour behind, a hard rim from there too, a small hot highlight, and on a face what a painter would put there. The key stands beside the lens, up and to the left, wherever the sun is, so nobody is ever a black shape against the snow.
// kind: how a material says what each dot is. pSkin, pEye, pGlass, pMetal: how much of each. pFold: how deep cloth is folded. pAt: a place on the resting body, metres.
const KIND = {
  body: 'int pk = int(vX.w + 0.5); pSkin = clamp(gSkin, 0.0, 1.0); pEye = pk == 14 ? 1.0 : 0.0; pGlass = pk == 8 || pk == 21 ? 1.0 : 0.0; pMetal = PMETAL; pFold = pSkin > 0.5 || pEye > 0.5 || pk > 13 ? 0.0 : pk == 12 ? 0.30 + 0.70 * PSUIT : 0.25; pWool = pk == 7 || pk == 16 || pk == 17 || pk == 20 ? 1.0 : 0.0;',
  skin: 'pSkin = 1.0;', cloth: 'pFold = 0.8; int pk = int(vX.w + 0.5); pWool = pk == 7 ? 1.0 : 0.0; pGlass = pk == 8 ? 1.0 : 0.0;', kit: 'pFold = 1.0;', eye: 'pEye = 1.0;', hair: '', thing: 'pFold = 0.0;', gear: 'pMetal = step(0.5, gM);' };
const PAINT_PARS = /* glsl */`uniform float uPaint, uFilmX; uniform vec3 uBack;
float pStep(float x, float e, float w) { return smoothstep(e - w, e + w, x); }
vec3 unfilm(vec3 y) { y = clamp(y, 0.0, 0.76); vec3 a = 1.0 - 0.983729 * y, b = 0.0245786 - 0.432951 * y; return (sqrt(b * b + 0.952324 * a * y) - b) / (2.0 * a); } // the film curve of post.js backwards: what is written here is what is seen
`;
// What a painter does to a face, on the resting head in half eye distances from the middle of the eyes: x out from the nose, y up. Dark: how much light it loses there. Ink: lines. uFace: height of the eyes, half their distance, how far forward, a woman's (1) or a man's proportions
const PAINT_FACE = /* glsl */`uniform vec4 uFace; uniform vec3 uBrow;
void painter(vec3 at, float k, inout float dark, inout float ink, inout float red, inout float brow, inout float lip) {
  vec2 q = vec2(at.x, at.y - uFace.x) / uFace.y; float x = abs(q.x), y = q.y, w = max(fwidth(y), 0.02), z = (at.z - uFace.z) / uFace.y, she = uFace.w; if (y > 2.6 || y < -8.5 || x > 4.2) return;
  float front = smoothstep(-2.4, -1.6, z), nose = mix(-1.55, -1.18, she), mouth = mix(-2.44, -2.16, she), chin = mix(-3.75, -3.4, she);
  float jaw = chin - 0.12 + 0.55 * max(0.0, 0.55 - z); if (y > jaw || z > 0.3) { // the head
    float t = clamp((x - 0.42) / 1.35, 0.0, 1.0), by = mix(0.52 + 0.42 * t - 0.30 * t * t, 0.62 + 0.62 * t - 0.44 * t * t, she), th = mix(mix(0.20, 0.14, she), 0.04, t * t); brow = pStep(th - abs(y - by), 0.0, w) * pStep(x, 0.40, w) * pStep(1.80 - x, 0.0, w) * front;
    vec2 e = vec2((x - 1.0) / 0.60, (y - 0.0) / (y > 0.0 ? 0.36 : 0.30)); float r = length(e); 
    ink += front * (y > 0.0 ? 1.0 : 0.28) * pStep(1.02 + 0.16 * she + 0.16 * e.x, r, w * 1.5) * step(0.62, r) * pStep(x, 0.46, w); // lids and lashes
    dark += front * mix(0.22, 0.13, she) * pStep(by - 0.02, y, w) * pStep(y, 0.02, w) * pStep(1.15 - 0.4 * y, x, 0.12); // under the brow, beside the nose
    dark += front * 0.10 * smoothstep(0.5, 0.0, abs(y + 0.55 + 0.25 * x)) * smoothstep(1.7, 1.0, x);
    float hole = length((vec2(x, y) - vec2(0.27, nose + 0.02)) / vec2(0.17, 0.085)), wing = length((vec2(x, y) - vec2(0.26, nose + 0.20)) / vec2(0.30, 0.27)); ink += front * (0.75 * pStep(1.0, hole, 0.12) + 0.55 * pStep(0.10, abs(wing - 1.0), 0.06) * step(0.40, x) * pStep(nose + 0.24, y, 0.05)); // the wings of the nose
    dark += front * mix(0.20, 0.10, she) * pStep(0.40 - 0.55 * (nose - y), x, w * 2.0) * pStep(nose - 0.02, y, w) * pStep(y, mouth + 0.50, w); // what the nose throws on the lip
    float ml = mouth + 0.10 * x * x * 0.5; ink += front * 0.9 * pStep(mix(0.055, 0.015, x), abs(y - ml), w) * pStep(1.02, x, w); lip = front * pStep(mix(0.92, 0.86, she) - x, 0.0, w) * pStep(y, ml - 0.42 * (1.0 - x * x), w) * pStep(ml + (0.30 + 0.05 * she) * (1.0 - 0.9 * x * x), y, w);
    dark += front * mix(0.22, 0.14, she) * lip * step(ml, y); dark += front * mix(0.20, 0.09, she) * pStep(1.0, length(vec2(x / 0.58, (y - ml + 0.50 + 0.10 * x * x) / 0.13)), 0.08); // the upper lip, and the hollow under the lower one
    float hy = -1.15 - 0.80 * (2.5 - x), hl = clamp((x - 1.0) / 1.5, 0.0, 1.0); dark += mix(0.17, 0.09, she) * pStep(hy, y, 0.05) * smoothstep(hy - 1.0, hy - 0.5, y) * hl * smoothstep(2.6, 2.2, x); // under the cheekbone
    red = front * (0.9 * exp(-2.2 * dot(vec2(x - 1.55, y + 1.05), vec2(x - 1.55, y + 1.05))) + 0.9 * exp(-7.0 * dot(vec2(x, y - nose - 0.35), vec2(x, y - nose - 0.35)))) + 0.8 * smoothstep(2.25, 2.5, x) * smoothstep(-2.0, -1.5, y) * smoothstep(0.7, 0.2, y);
  } else dark += 0.34 * pStep(y, -5.7 - 0.45 * q.x, 0.05) * smoothstep(3.6, 2.8, x); // the shadow of the jaw on the neck
  dark *= k; ink = min(ink, 1.0) * k; red *= k; brow *= k; lip *= k; }
`;
const PAINT_MAIN = /* glsl */`if (uPaint > 0.0) { float pSkin = 0.0, pEye = 0.0, pGlass = 0.0, pMetal = 0.0, pFold = 0.0, pWool = 0.0; vec3 pAt = vRest; PKIND
  float pd = length(vViewPosition), near1 = smoothstep(24.0, 7.0, pd); float pBare = pSkin > 0.5 ? PBARE : 0.55; vec3 pE = vViewPosition / pd, pS = normalize(vNormal) * (dot(vNormal, vViewPosition) < 0.0 ? -1.0 : 1.0), pN = normalize(mix(normal, pS, pBare)), base = diffuseColor.rgb / mix(0.80, 1.0, vAO); const vec3 K = vec3(-0.530, 0.545, 0.650); float nv = dot(pS, pE);
  float dark = 0.0, ink = 0.0, red = 0.0, brow = 0.0, lip = 0.0; PFACE
  
  #ifdef USE_MAP
  if (pSkin > 0.5 && pEye < 0.5) { vec3 one = texture2D(map, vMapUv).rgb, many = texture2D(map, vMapUv, 2.4).rgb; base *= mix(vec3(1.0), clamp(many / max(one, vec3(0.02)), 0.4, 2.2), 0.85); } // a painter leaves the pores and the single hairs out
  #endif
  float bl = dot(base, vec3(0.30, 0.55, 0.15)); base = max(mix(vec3(bl), base, mix(1.22, 1.14, pSkin)), 0.0); if (pSkin > 0.01) { base = mix(base, base * vec3(1.16, 0.70, 0.62), clamp(red, 0.0, 1.0) * 0.55); base = mix(base, base * vec3(0.92, 0.46, 0.44), lip * 0.8); base *= mix(1.0, 1.0 + 1.1 * smoothstep(0.38, 0.03, bl), pSkin); }
  float v = dot(pN, K) * 0.5 + 0.5; if (pFold > 0.01) { vec2 f = vec2(pAt.x * 9.0 + pAt.y * 5.0 + pAt.z * 4.0, pAt.y * 21.0 - abs(pAt.x) * 11.0 + pAt.z * 9.0); float r = 1.0 - abs(2.0 * vn(f) - 1.0), r2 = vn(f * 0.43 + 7.0); v += pFold * smoothstep(18.0, 5.0, pd) * (0.30 * (r * r - 0.30) + 0.24 * (r2 - 0.5)); }
  PSHADE v = v * mix(0.62, 1.0, vAO) - dark; float w = clamp(fwidth(v) * mix(1.0, 0.7, pSkin), mix(0.010, 0.026, pSkin), 0.10), s1 = pStep(v, 0.36, w), s2 = pStep(v, 0.545, w), s3 = pStep(v, mix(0.80, pBare > 0.7 ? 0.752 : 0.775, pSkin), w);
  vec3 tint = uBack / max(uBack.r, max(uBack.g, uBack.b)), rimC = mix(tint, vec3(1.0, 0.94, 0.84), 0.62), pc; 
  vec3 deep = mix(base * mix(vec3(0.20), vec3(0.26, 0.13, 0.13), pSkin), tint * (0.012 + 0.10 * bl), mix(0.34, 0.20, pSkin)), sh = mix(base * mix(vec3(0.40, 0.40, 0.44), vec3(0.48, 0.25, 0.20), pSkin), tint * (0.02 + 0.30 * bl), mix(0.26, 0.15, pSkin)), half1 = base * mix(vec3(0.74, 0.72, 0.74), vec3(0.82, 0.58, 0.47), pSkin), lite = base * mix(vec3(1.10, 1.06, 1.0), vec3(1.16, 0.99, 0.85), pSkin);
  pc = mix(mix(mix(deep, sh, s1), half1, s2), lite, s3);
  PHAIR
  float ph = dot(normalize(mix(pN, pS, pSkin * 0.8)), normalize(K + pE)), hw = max(fwidth(ph), 0.002); pc += pSkin * s2 * near1 * pStep(ph, pBare > 0.7 ? 0.991 : 0.9945, hw) * (pBare > 0.7 ? 1.0 : 0.7) * (base * 0.32 + vec3(0.15, 0.115, 0.075)); pc += (1.0 - pSkin) * (1.0 - pWool) * (1.0 - pEye) * s2 * near1 * pStep(ph, 0.965, hw) * (base * 0.30 + 0.05);
  if (pMetal > 0.5) { vec3 R = reflect(-pE, normal); float m = R.y + 0.25 * R.x; pc = base * (0.18 + 0.75 * pStep(m, -0.10, 0.03) - 0.5 * pStep(m, 0.18, 0.03) + 1.1 * pStep(m, 0.48, 0.03)); }
  if (pGlass > 0.5) { vec3 R = reflect(-pE, pS); float m = R.y + 0.35 * R.x; pc = base * 0.35 + mix(vec3(0.0), rimC * 0.22 + base * 0.5, pStep(m, 0.12, 0.02)) + vec3(0.75) * pStep(m, 0.40, 0.02) * pStep(0.52, m, 0.02) + vec3(0.4) * pStep(m, 0.57, 0.02) * pStep(0.60, m, 0.02); }
  float rm = dot(pS, normalize(vec3(0.84, 0.26, -0.48))), rw = max(fwidth(rm), 0.01), rim = pStep(rm, 0.71 + 0.12 * (1.0 - near1) + PHAIRY, rw) * smoothstep(0.35, 0.7, vAO) * (1.0 - pEye) * (1.0 - pGlass); pc = mix(pc, rimC * (0.30 + 0.55 * sqrt(bl)) + base * 0.28, rim * (0.85 - PHAIRY * 2.0));
  if (pEye > 0.5) { pc = base * PEYE; PTEETH pc *= mix(0.42, 1.0, smoothstep(13.0, 5.0, pd)); vec3 R = reflect(-pE, normal); pc += vec3(0.9) * smoothstep(0.962, 0.980, dot(R, normalize(vec3(-0.35, 0.50, 0.79)))) * PCATCH * smoothstep(9.0, 3.0, pd); }
  pc = mix(pc, uBrowC * (0.55 + 0.75 * s2), brow * 0.86); ink = max(ink, near1 * (1.0 - pEye) * (1.0 - rim) * max(pStep(0.20, nv, max(fwidth(nv), 0.02)) * smoothstep(0.6, 0.2, abs(fwidth(nv))) * 0.8, PCREASE)); pc = mix(pc, vec3(0.010, 0.004, 0.012), ink * 0.92);
  PGLOW pc = mix(pc, tint * (0.03 + 0.55 * dot(pc, vec3(0.3, 0.55, 0.15))), 0.45 * smoothstep(14.0, 60.0, pd)); // the far crowd sinks into the colour behind it
  gl_FragColor.rgb = mix(gl_FragColor.rgb, unfilm(pc) * uFilmX, uPaint); }
`;
// kind: a key of KIND; how: { hairy: a uniform, how the hair lies (0 combed back, 1 long, 2 curls), then the eyes' height and how far forward they are, face: a uniform vec4, brow: a uniform colour, shade: the sun's shadow is known (gShade), suit, metal: GLSL }
export function painted(mat, kind, how = {}) {
  const f = mat.onBeforeCompile, k = mat.customProgramCacheKey(), hair = kind === 'hair'; mat.onBeforeCompile = (s, g) => { f(s, g); if (hair) s.uniforms.uHairy = how.hairy; if (how.face) { s.uniforms.uFace = how.face; s.uniforms.uBrow = how.brow; }
    const main = PAINT_MAIN.replace('PKIND', KIND[kind]).replace('PMETAL', how.metal || '0.0').replace('PSUIT', how.suit || '0.0').replace('PFACE', how.face ? 'if (pSkin > 0.5 || pEye > 0.5) painter(pAt, smoothstep(30.0, 14.0, pd), dark, ink, red, brow, lip); if (pEye > 0.5) { ink = 0.0; brow = 0.0; }' : '').replace('PBARE', how.face ? 'mix(0.35, 0.80, step(uFace.x - 6.0 * uFace.y, pAt.y))' : '0.75').replace(/uBrowC/, how.face ? 'uBrow' : 'vec3(0.02)')
      .replaceAll('PHAIRY', hair ? '0.16' : '0.0').replace('PGLOW', kind === 'gear' ? 'pc += gG * 0.5;' : '').replace('PSHADE', how.shade ? 'v -= 0.20 * near1 * pStep(0.42, gShade, 0.40) * smoothstep(0.05, 0.25, dot(normal, normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz)));' : '').replace('PEYE', how.face ? '(0.86 - 0.40 * pStep((pAt.y - uFace.x) / uFace.y, 0.10, 0.04))' : '0.95').replace('PTEETH', kind === 'body' ? 'if (vMapUv.x < 0.11) pc = vec3(0.60, 0.55, 0.46) * mix(0.45, 1.0, pStep(vAO, 0.35, 0.10));' : '').replace('PCATCH', kind === 'eye' ? '1.0' : kind === 'body' ? 'smoothstep(0.10, 0.12, vMapUv.x)' : '0.0').replace('PCREASE', hair ? '0.0' : 'smoothstep(0.30, 0.12, vAO) * 0.8')
      .replace('PHAIR', hair ? `{ float far1 = clamp(length(fwidth(vRest)) * 160.0, 0.0, 1.0), lock; vec2 lk; if (uHairy.x > 1.5) lk = vec2(vRest.x + vRest.z, vRest.y - 0.6 * vRest.z) * 62.0; else if (uHairy.x > 0.5) lk = vec2(atan(vRest.x, uHairy.z + 0.02 - vRest.z) * 9.0 + 7.0 * (vRest.y - uHairy.y) * vRest.x * 4.0, (vRest.y + vRest.z) * 9.0); else lk = vec2(vRest.x * 120.0, (vRest.z + 0.5 * vRest.y) * 15.0); lk.x += 1.2 * (vn(vRest.xy * 21.0 + vRest.z * 13.0) - 0.5); float pole = clamp(length(fwidth(lk)) * 1.6 - 0.35, 0.0, 1.0), l1 = mix(vn(lk), 0.5, pole), l2 = mix(vn(lk * vec2(2.7, 1.6) + 5.0), 0.5, max(far1, pole)); lock = l1; float st = mix(gS.r, 0.62, far1 * 0.5), hv = v + 0.22 * (st - 0.62) + 0.95 * (l1 - 0.5) + 0.62 * (l2 - 0.5), ww = max(fwidth(hv) * 0.6, 0.025), a = pStep(hv, 0.46, ww), b = pStep(hv, 0.80, ww); const vec3 warm1 = vec3(1.16, 0.95, 0.76); vec3 lo = uDark * 0.42 * warm1 + tint * 0.010, mi = mix(uRoot, uTip, 0.10 + 0.25 * vX.x) * 0.62 * warm1, hi = mix(uRoot, uTip, 0.55 + 0.25 * vX.x) * 0.84 * warm1; pc = mix(mix(lo, mi, a), hi, b); float hb = dot(normalize(normal + vec3(0.0, 0.16 * (lock - 0.5), 0.0)), normalize(K + pE)); pc += (uTip * 0.50 * warm1 + 0.03) * pStep(hb + 0.10 * (l1 - 0.5), 0.945, 0.012) * pStep(l2, 0.45, 0.10); pWool = 1.0; }` : '');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vRest;', `varying vec3 vRest; ${PAINT_PARS}${hair ? 'uniform vec3 uHairy;' : ''}`).replace('void main() {', `${how.face ? PAINT_FACE : ''}\nvoid main() {`).replace('gl_FragColor.rgb = air(gl_FragColor.rgb, vW, cameraPosition);', `${main}\ngl_FragColor.rgb = air(gl_FragColor.rgb, vW, cameraPosition);`); };
  mat.customProgramCacheKey = () => `paint-${kind}${JSON.stringify([!!how.face, how.shade, how.suit, how.metal])}${k}`; return mat;
}

const VERT = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
centroid varying vec3 vPos; centroid varying vec3 vNor; centroid varying vec3 vLight; varying vec2 vMap;
#ifdef OUTER
attribute float aHold; varying float vHold; uniform vec4 uVale; uniform vec4 uTurn; uniform vec3 uShift;
#endif
#ifdef TREE
attribute vec2 iSun; varying vec2 vUv; attribute float aKind; varying float vKind; varying float vSeed; uniform float uTime; uniform vec3 uWho;
#else
attribute vec3 aLight; attribute float aMix; attribute vec3 aGear; attribute vec2 aRide; varying vec2 vRide; varying float vMix; varying vec3 vGear; uniform vec3 uMap;
#endif
void main() {
  #include <beginnormal_vertex>
  #include <begin_vertex>
  #ifdef OUTER
  if (uVale.x > 4.5) transformed.y = max(transformed.y, uVale.y); // the sea lies level
  #endif
  #if defined(TREE) && defined(USE_INSTANCING)
  { vec3 root = instanceMatrix[3].xyz, toWho = uWho - cameraPosition; float s = length(instanceMatrix[1].xyz), tall = 7.2 * s; // a tree about to touch the lens, or to stand between it and the rider, ducks into the snow whole: no half trees, no dots
    vec3 near = cameraPosition - vec3(root.x, clamp(cameraPosition.y, root.y, root.y + tall), root.z); float k = smoothstep(1.7, 2.9, length(near) / s), u = clamp(dot(root.xz - cameraPosition.xz, toWho.xz) / max(dot(toWho.xz, toWho.xz), 0.01), 0.0, 1.0); vec3 at = cameraPosition + toWho * u;
    if (u > 0.0 && at.y < root.y + tall && length(toWho) < 60.0) k = min(k, smoothstep(1.0, 1.9, length(root.xz - at.xz) / s)); transformed *= k; }
  #endif
  #include <defaultnormal_vertex>
  #include <project_vertex>
  vec4 worldPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  worldPosition = instanceMatrix * worldPosition;
  #endif
  worldPosition = modelMatrix * worldPosition;
  #include <shadowmap_vertex>
  vPos = worldPosition.xyz; vNor = inverseTransformDirection(transformedNormal, viewMatrix);
  #ifdef TREE
  vUv = uv; vKind = aKind; vLight = vec3(iSun.x, 0.45 + 0.55 * clamp(position.y / 6.0, 0.0, 1.0), iSun.y * exp(-max(position.y - 0.5, 0.0) * 0.30)); vSeed = fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.73); vMap = vec2(0.0);
  #else
  vLight = aLight; vMix = aMix; vGear = aGear; vRide = aRide; vMap = (vPos.xz - uMap.xy) / uMap.z + 0.5;
  #ifdef OUTER
  { vec2 q = vPos.xz - uMap.xy; vHold = uShift.z > 1.5 ? aHold : uShift.z; vMap = (vec2(dot(uTurn.xy, q), dot(uTurn.zw, q)) + uShift.xy) / uMap.z + 0.5; }
  #endif
  #endif
}`;

const FRAG = /* glsl */`
#ifdef OUTER
#define KEEP 0.0
#define TROD 0.0
#else
#define KEEP (vMix * 0.35)
#define TROD trod
#endif
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${AIR_GLSL}
uniform vec3 uWho; uniform vec4 uRush, uTrod; uniform vec4 uFeet[12]; uniform float uLocal; uniform float uLens, uCloud, uSoft, uDrift, uLamp, uSea, uDeep; uniform vec4 uReach, uFace; uniform vec3 uMap; uniform vec2 uKind; uniform sampler2D tSnow1, tSnow2, tRock, tRockN, tPine, tMap, tRelief, tFine; uniform vec4 uGrid;
centroid varying vec3 vPos; centroid varying vec3 vNor; centroid varying vec3 vLight; varying vec2 vMap;
#ifdef OUTER
varying float vHold; uniform vec4 uTurn, uVale; uniform vec3 uShift; // uVale: what lies in the valley, its height, the tree line, how ribbed the walls are
#endif
uniform vec3 uStone;
#ifdef TREE
varying vec2 vUv; varying float vKind; varying float vSeed;
#else
varying float vMix; varying vec3 vGear; varying vec2 vRide;
#endif
#if !defined(TREE) && !defined(OUTER)
vec3 lump(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f); float a = h21(i), b = h21(i + vec2(1.0, 0.0)), c = h21(i + vec2(0.0, 1.0)), e = a - b - c + h21(i + 1.0); return vec3(a + (b - a) * u.x + (c - a) * u.y + e * u.x * u.y, d * (vec2(b - a, c - a) + e * u.yx)); } // a soft lump: how high, and which way it leans
#endif
#ifdef OUTER
uniform vec3 uAxis;
float river(vec2 p, float al) { vec2 r = p - uAxis.xy; return abs(dot(r, vec2(cos(uAxis.z), -sin(uAxis.z))) + 170.0 * sin(al * 0.0031) + 80.0 * sin(al * 0.0083 + 1.0) + 26.0 * vn(p * 0.011)); } // how far from the middle of the river
float glade() { vec2 p = vPos.xz; float al = dot(p - uAxis.xy, vec2(sin(uAxis.z), cos(uAxis.z))), m = vn(p * 0.0017 + 3.0) * 0.55 + vn(p * 0.0052) * 0.30 + vn(p * 0.019) * 0.15; // dark woods with white meadows in them, open along the river and thinning toward the ridden face
  return smoothstep(0.40, 0.54, m + 0.10 * smoothstep(20.0, 120.0, vPos.y - uVale.y)) * smoothstep(60.0, 130.0, river(p, al) + 60.0 * vn(p * 0.013)) * smoothstep(0.05, 0.75, vMix + 0.35 * (vn(p * 0.012) - 0.5)) * 1.15; }
#endif
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
#if !defined(TREE) && !defined(OUTER)
vec2 sharp(float dist) { // the sharp shadows round the rider: how much light, and how far toward the edge of where they reach
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  vec3 q = vDirectionalShadowCoord[0].xyz; vec2 e = abs(q.xy * 2.0 - 1.0); float far = smoothstep(0.84, 0.98, max(e.x, e.y)); if (far >= 1.0 || q.z > 1.0) return vec2(1.0, 1.0);
  float turn = ign(gl_FragCoord.xy) * 6.2832, s = 0.0, texel = 1.0 / directionalLightShadows[0].shadowMapSize.x, seen = 0.0, gap = 0.0; q.z += directionalLightShadows[0].shadowBias;
  #ifdef LOW
  const float few = float(TAPS); float r0 = max(2.0 * texel, 0.03 / uReach.w);
  #else
  { float z = unpackRGBAToDepth(texture2D(directionalShadowMap[0], q.xy)); if (z < q.z) { gap = q.z - z; seen = 1.0; } }
  for (int i = 0; i < 6; i++) { float a = float(i) * 2.39996 + turn, r = (0.10 + 0.30 * sqrt(float(i) / 6.0)) / uReach.w; float z = unpackRGBAToDepth(texture2D(directionalShadowMap[0], q.xy + vec2(cos(a), sin(a)) * r)); if (z < q.z) { gap += q.z - z; seen += 1.0; } }
  if (seen < 0.5) return vec2(1.0, far); // nothing near it stands in the light, and that is most of the snow
  float few = dist > 14.0 ? 7.0 : float(TAPS), r0 = max(1.3 * texel, (seen > 0.0 ? clamp(gap / seen * 419.0 * 0.011, 0.010, 0.30) : 0.05) * 0.5 / uReach.w); // crisp where it touches, softer the further away the thing is that throws it
  #endif
  for (int i = 0; i < TAPS; i++) { if (float(i) >= few) break; float r = sqrt((float(i) + 0.5) / few), a = float(i) * 2.39996 + turn; s += step(q.z, unpackRGBAToDepth(texture2D(directionalShadowMap[0], q.xy + vec2(cos(a), sin(a)) * r * r0))); }
  return vec2(s / few, far);
#else
  return vec2(1.0, 1.0);
#endif
}
#endif
vec4 smooth4(sampler2D t, vec2 uv) { // reads a coarse picture through a smooth curve, so its squares never show
  vec2 n = vec2(textureSize(t, 0)), p = uv * n - 0.5, i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f, w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3; vec4 q = vec4(i - 0.5 + w1 / a, i + 1.5 + w3 / b) / n.xyxy; float l = max(0.0, log2(max(length(dFdx(p)), length(dFdy(p)))));
  return (textureLod(t, q.xy, l) * a.x + textureLod(t, q.zy, l) * b.x) * a.y + (textureLod(t, q.xw, l) * a.x + textureLod(t, q.zw, l) * b.x) * b.y; }
#ifndef TREE
const mat2 TURN = mat2(COS_T, SIN_T, -SIN_T, COS_T); // into the tile's own directions
vec4 worked(vec2 p, vec2 px, vec2 py) { // two pieces of the tile, chosen by a slow noise and laid over each other where they meet, so the eye finds no repeat
  vec2 q = TURN * p, gx = TURN * px, gy = TURN * py; float n = vn(p * 0.61 + 11.0) * 6.0, i = floor(n), f = smoothstep(0.25, 0.75, n - i); vec4 t = textureGrad(tRelief, q + sin(vec2(3.0, 7.0) * (f < 1.0 ? i : i + 1.0)), gx, gy); if (f > 0.0 && f < 1.0) t = mix(t, textureGrad(tRelief, q + sin(vec2(3.0, 7.0) * (i + 1.0)), gx, gy), f); t.xy = (t.xy * 2.0 - 1.0) * TURN; return t; }
#endif
#ifdef OUTER
uniform float uSeaK; uniform vec3 uTown; uniform vec4 uCity[6];
vec3 vale(vec3 c, vec3 G, vec3 V, float dist, float foot, float sun, vec3 sky) { // what lies on the floor of the valley
  float up = vPos.y - uVale.y, flatK = smoothstep(9.0, 1.0, up + 5.0 * (vn(vPos.xz * 0.02) - 0.5)); vec2 p = vPos.xz; vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0)); float fres = 0.03 + 0.97 * pow(1.0 - max(V.y, 0.0), 5.0);
  if (uVale.x < 1.5) { // a frozen lake: wind has swept the ice bare in long patches, and it has cracked
    float drift = vn(p * vec2(0.0045, 0.009) + 3.0) * 0.6 + vn(p * vec2(0.013, 0.031)) * 0.3 + vn(p * 0.09) * 0.1, bare = smoothstep(0.66, 0.50, drift) * flatK, crack = smoothstep(0.012 + foot * 0.002, 0.0, abs(vn(p * 0.0065 + 7.0) - 0.5)) + 0.6 * smoothstep(0.016 + foot * 0.004, 0.0, abs(vn(p * 0.021) - 0.5));
    vec3 s = mix(vec3(0.045, 0.135, 0.180), vec3(0.10, 0.23, 0.28), vn(p * 0.011)) * (sky + uSunCol * sun * uSunDir.y) + vec3(0.30) * min(crack, 1.0) * sky + hazeCol(R) * fres * 0.75 + uSunCol * sun * pow(max(dot(R, uSunDir), 0.0), 180.0) * 1.5; return mix(mix(c, c * vec3(0.70, 0.84, 0.94), flatK * 0.8), s, bare * 0.94); }
  if (uVale.x > 4.5) { // a city by the sea: streets and roofs under a little snow, and dark water that carries the sky and long streaks of the lights
    float k = 0.0, reach = 0.0; for (int i = 0; i < 6; i++) { vec4 q = uCity[i]; if (q.z <= 0.0) break; float d = length(p - q.xy); k = max(k, q.w * smoothstep(q.z, q.z * 0.55, d + q.z * 0.35 * (vn(p * 0.0016 + float(i)) - 0.5))); vec2 a = normalize(q.xy - cameraPosition.xz), e = p - cameraPosition.xz; reach += q.w * exp(-pow(max(dot(q.xy - p, a), 0.0) / (q.z * 0.95), 2.0)) * smoothstep(q.z * 1.05, q.z * 0.5, abs(dot(p - q.xy, vec2(-a.y, a.x)))); }
    float wet = smoothstep(1.4, 0.4, up); if (wet > 0.0) { vec3 W = normalize(vec3((vn(p * 0.031 + uTime * 0.05) - 0.5) * 0.09 + (vn(p * 0.13 - uTime * 0.13) - 0.5) * 0.05, 1.0, (vn(p * 0.033 + 9.0) - 0.5) * 0.09 + (vn(p * 0.12 + uTime * 0.1) - 0.5) * 0.05)); R = reflect(-V, W); R.y = abs(R.y); fres = 0.02 + 0.98 * pow(1.0 - max(dot(W, V), 0.0), 5.0);
      vec2 e = p - cameraPosition.xz; float th = atan(e.x, e.y), ld = log(max(dist, 1.0)), st = (pow(vn(vec2(th * 260.0, ld * 9.0)), 2.0) * 0.75 + 0.55 * pow(vn(vec2(th * 700.0 + 9.0, ld * 21.0)), 3.0)) * (0.30 + 0.95 * smoothstep(0.30, 0.75, vn(vec2(th * 85.0 + uTime * 0.03, ld * 150.0)) * 0.6 + vn(vec2(th * 40.0, ld * 420.0 - uTime * 0.2)) * 0.4)) * 0.62; // each lamp draws a line toward the eye
      vec3 s = vec3(0.004, 0.011, 0.017) * sky * 2.0 + hazeCol(R) * fres * 0.85 + uSunCol * sun * pow(max(dot(R, uSunDir), 0.0), 90.0) * 1.2 + uLamp * mix(vec3(1.0, 0.60, 0.28), vec3(0.85, 0.90, 1.0), step(0.72, vn(vec2(th * 520.0, 3.0)))) * min(reach, 1.3) * st * 1.2 * (0.7 + 0.6 * vn(p * vec2(0.05, 0.02)));
      c = mix(c, s, wet); if (wet > 0.99) return c; }
    if (k > 0.01) { // blocks along two street grids that meet at an angle
      float side = step(0.5, vn(p * 0.0007 + 4.0)), an = side * 0.62 + 0.21; vec2 q = mat2(cos(an), sin(an), -sin(an), cos(an)) * p, blk = vec2(92.0, 58.0), o = abs(fract(q / blk) - 0.5) * blk, id = floor(q / blk); float street = 1.0 - smoothstep(7.0 + foot * 0.5, 11.0 + foot, min(blk.x * 0.5 - o.x, blk.y * 0.5 - o.y)), plot = h21(floor(q / vec2(23.0, 29.0)));
      float dim = clamp(foot / 30.0, 0.0, 1.0); vec3 roof = mix(vec3(0.10, 0.11, 0.13), vec3(0.42, 0.45, 0.50), step(0.45, plot)) * (0.6 + 0.5 * plot); vec3 s = roof * (sky * 0.8 + uSunCol * sun * uSunDir.y) * mix(1.0, 0.55, street); vec3 glowS = mix(vec3(1.0, 0.55, 0.22), vec3(0.95, 0.85, 0.70), step(0.6, h21(id)));
      s += uLamp * k * (glowS * mix(street, 0.26, dim) * 0.42 + mix(vec3(1.0, 0.70, 0.38), vec3(0.75, 0.88, 1.0), fract(plot * 7.0)) * pow(fract(plot * 31.0), 5.0) * 0.5 * (1.0 - dim)) * (0.5 + 0.9 * vn(p * 0.0042)); c = mix(c, s, k * 0.92); }
    return c; }
  if (uVale.x < 2.5) { // a black river between white banks
    vec2 run = vec2(sin(uAxis.z), cos(uAxis.z)), r = p - uAxis.xy; float al = dot(r, run), w = river(p, al), wide = 24.0 + 22.0 * vn(vec2(al * 0.004, 2.0)), wet = smoothstep(wide + 2.0 + foot, wide - foot, w) * smoothstep(20.0, 6.0, up); return mix(c, vec3(0.012, 0.022, 0.028) * sky + hazeCol(R) * fres * 0.8 + uSunCol * sun * pow(max(dot(R, uSunDir), 0.0), 90.0), wet); }
  if (uVale.x < 3.5) { // the sea: dark water, wind on it, and ice that has come off the glaciers
    vec3 W = normalize(vec3((vn(p * 0.030 + uTime * 0.05) - 0.5) * 0.10 + (vn(p * 0.11 - uTime * 0.12) - 0.5) * 0.07, 1.0, (vn(p * 0.034 + 9.0 - uTime * 0.04) - 0.5) * 0.10)); R = reflect(-V, W); R.y = abs(R.y); fres = 0.02 + 0.98 * pow(1.0 - max(dot(W, V), 0.0), 5.0);
    vec3 s = vec3(0.006, 0.034, 0.048) * sky * 1.6 + hazeCol(R) * fres * 0.62 + uSunCol * sun * pow(max(dot(R, uSunDir), 0.0), 220.0) * 5.0; float shore = smoothstep(9000.0, 1200.0, p.y);
    vec2 q = p / 74.0 + 1.5 * vec2(vn(p * 0.006), vn(p * 0.006 + 5.0)), id = floor(q), o = fract(q) - 0.5; float r = h21(id), rad = 0.16 + 0.34 * fract(r * 31.0), d = length(o * vec2(1.0, 0.8 + 0.7 * fract(r * 7.0))) + 0.13 * vn(p * 0.09), floe = step(1.0 - 0.62 * shore * smoothstep(0.32, 0.62, vn(p * 0.0016)), r) * smoothstep(rad, rad - 0.05 - foot / 74.0, d);
    s = mix(s, vec3(0.80, 0.87, 0.92) * (sky + uSunCol * sun * 0.32) * (0.75 + 0.3 * r), floe); return mix(c, s, flatK); }
  // a town at the foot of the lifts: roofs under snow by day, windows and street lamps by night
  float town = exp(-dot(p - uTown.xy, p - uTown.xy) / (uTown.z * uTown.z)) * flatK; if (town < 0.015) return c;
  vec2 q = p / 26.0, id = floor(q), o = fract(q) - 0.5; float r = h21(id), here = step(1.0 - 0.75 * smoothstep(0.02, 0.6, town), r), e = foot / 26.0, house = here * smoothstep(0.30 + e, 0.30 - e, abs(o.x)) * smoothstep(0.24 + e, 0.24 - e, abs(o.y)) * smoothstep(1.2, 0.3, e); c *= 1.0 - 0.45 * house * (0.6 + 0.4 * step(0.0, o.x));
  vec3 win = mix(vec3(1.0, 0.52, 0.20), vec3(1.0, 0.82, 0.55), fract(r * 17.0)); if (fract(r * 91.0) > 0.93) win = vec3(0.35, 0.60, 1.0); vec2 lampP = (fract(q * vec2(1.0, 2.0) + 0.5) - 0.5) * vec2(26.0, 13.0); float px = max(foot * 1.1, 2.6), spot = exp(-dot(lampP, lampP) / (px * px)) * min(1.0, 7.0 / px), road = smoothstep(4.0 + foot, 0.0, abs(dot(p - uTown.xy, vec2(0.81, -0.58)) + 60.0 * sin(p.x * 0.006)));
  return c + uLamp * (win * here * spot * (0.4 + 1.2 * fract(r * 53.0)) * 2.6 + vec3(1.0, 0.56, 0.22) * (town * 0.10 + road * (0.05 + 0.9 * pow(0.5 + 0.5 * sin(p.x * 0.20), 8.0)) * smoothstep(0.02, 0.2, town))); }
vec3 sea(vec3 c, float sun, vec3 eye) { // cloud lying in the valley: the eye meets its top, lumps and all, before the ground below
  float top = -30.0; vec3 d = vPos - eye; if (vPos.y > top + 70.0 || eye.y < top + 60.0) return c; d /= length(d); vec2 at = eye.xz + d.xz * ((top - eye.y) / min(d.y, -0.02)), q = at / 520.0 + vec2(uTime * 0.0020, uTime * 0.0008), s = normalize(uSunDir.xz);
  float a = vn(q) * 0.60 + vn(q * 2.7 + 4.0) * 0.28 + vn(q * 7.1 + 1.0) * 0.12, b = vn(q + s * 0.16) * 0.60 + vn(q * 2.7 + 4.0 + s * 0.22) * 0.28, lean = clamp(0.5 + (a - 0.06 - b) * 2.4, 0.0, 1.0);
  float under = top + (a - 0.5) * 150.0 - vPos.y, k = (1.0 - exp(-max(under, 0.0) / max(-d.y, 0.10) * 0.0055)) * uSea * uSeaK; if (k < 0.004) return c;
  return mix(c, vec3(0.86, 0.89, 0.93) * (skylight(vec3(0.0, 1.0, 0.0)) * (0.70 + 0.55 * a) + uSunCol * (0.12 + 0.95 * lean * lean) * (0.34 + 0.66 * sun)), k); }
#endif
vec2 bend(sampler2D t, vec2 p, float turn) { float s = sin(turn), c = cos(turn); vec2 q = texture2D(t, vec2(c * p.x - s * p.y, s * p.x + c * p.y)).xy * 2.0 - 1.0; return vec2(c * q.x + s * -q.y, -s * q.x + c * -q.y); }
const vec3 LAMP = vec3(1.0, 0.50, 0.20); // the lamps under the banners
#ifndef TREE
// Bedded rock splits into blocks. Gives: a number for the block, how close the nearest crack is, height inside the bed, a second number.
vec4 blocks(vec3 p, float along, vec2 size, float px) {
  float d = (p.y + dot(p.xz, vec2(0.16, -0.09))) / size.y + 2.2 * vn(p.xz / (size.x * 1.7)) + 0.5 * vn(vec2(along, p.y) / size.y * 0.8), j = floor(d), f = d - j, r = h21(vec2(j, 3.7));
  float c = along / (size.x * (0.6 + 0.9 * r)) + r * 9.0 + 0.45 * vn(vec2(along * 0.4, p.y) / size.y + 7.0), i = floor(c), g = c - i; vec2 e = min(vec2(g, f), 1.0 - vec2(g, f)) * size, w = vec2(0.045 * size.y + px);
  return vec4(h21(vec2(i, j) + 0.5), max(1.0 - smoothstep(0.0, w.x, e.x), 0.75 - 0.75 * smoothstep(0.0, w.y, e.y)), f, h21(vec2(j, i) + 11.5));
}
#endif
void main() {
  vec3 V = normalize(cameraPosition - vPos); float dist = length(cameraPosition - vPos), sun = vLight.x, ao = vLight.y;
  #ifdef TREE
  vec4 px = vec4(0.055, 0.040, 0.032, 1.0); vec3 N = normalize(vNor); if (!gl_FrontFacing) N = -N; float load = 0.0, wide = length(fwidth(vPos)), out1 = vUv.y;
  if (vKind > 1.5) { // a bough: a photographed sprig, dark and blue-green, dusted from above
    vec4 t = texture2D(tPine, vUv); float lod = max(0.0, log2(max(length(dFdx(vUv * 512.0)), length(dFdy(vUv * 512.0))))); float al = t.a * (1.0 + lod * 0.30);
  #ifdef LOW
    if (al < 0.45) discard;
  #else
    px.a = clamp((al - 0.42) / max(fwidth(al), 0.05) + 0.5, 0.0, 1.0); if (px.a < 0.06) discard; // the graphics card turns this into part-covered pixels
  #endif
    vec3 g = pow(max(t.rgb / max(t.a, 0.35), 0.0), vec3(2.2)); float l = dot(g, vec3(0.3, 0.6, 0.1)); px.rgb = mix(vec3(l), g, 0.30) * vec3(0.50, 0.56, 0.60) * (0.55 + 0.45 * vSeed) + vec3(0.011, 0.016, 0.017);
    float dust = vn3(vPos * 3.1) * 0.6 + vnf(vPos.xz * 11.0 + vPos.y * 7.0, wide * 11.0) * 0.4; load = smoothstep(0.30, 0.66, dust + 0.34 * (N.y - 0.40) + 0.10 * (vUv.y - 0.5)) * 0.92 * smoothstep(-0.15, 0.35, N.y); out1 = 0.35 + 0.65 * vUv.y; ao *= 0.50 + 0.55 * smoothstep(0.1, 0.8, vUv.y); }
  else if (vKind < 0.5) { // the snow lying on the bough: a thick pad with a ragged edge
    float e = vUv.y, rag = vnf(vPos.xz * 5.5 + vPos.y * 4.0, wide * 5.5) * 0.6 + vnf(vPos.zx * 15.0 - vPos.y * 9.0, wide * 15.0) * 0.4, cut0 = 0.50 + 1.05 * (rag - 0.42) + 0.30 * (vn3(vPos * 1.9) - 0.5);
  #ifdef LOW
    if (e > cut0) discard;
  #else
    px.a = clamp((cut0 - e) / max(fwidth(cut0 - e), 0.03) + 0.5, 0.0, 1.0); if (px.a < 0.06) discard;
  #endif
    if (wide < 0.3) { vec3 lumps = vec3(vn3(vPos * 2.7), 0.5, vn3(vPos.zyx * 2.7 + 7.0)) - 0.5; if (wide < 0.09) lumps += (vec3(vn3(vPos * 9.0), 0.5, vn3(vPos.zyx * 9.0 + 3.0)) - 0.5) * 0.6 * smoothstep(0.09, 0.04, wide); N = normalize(N + lumps * vec3(1.5, 0.0, 1.5) * smoothstep(0.3, 0.05, wide)); } load = gl_FrontFacing ? 1.0 : 0.35; px.rgb = vec3(0.03, 0.045, 0.04); ao *= gl_FrontFacing ? 1.05 - 0.25 * smoothstep(0.4, 1.0, e) : 0.5; out1 = 0.4; }
  else if (vUv.x > 0.5) { // the thick of the tree: needles in shade, snow caught on every ledge of them
    float n = mix(vn3(vPos * vec3(5.1, 7.6, 5.1)), 0.5, smoothstep(0.08, 0.25, wide)), tier = fract(vUv.y); px.rgb = vec3(0.013, 0.021, 0.021) * (0.6 + 0.8 * n); load = smoothstep(0.50, 0.68, n * 0.80 + 0.20 * tier) * 0.62; N = normalize(N + vec3(n - 0.5, 0.35 * load, 0.5 - n)); ao *= 0.34 + 0.40 * tier; out1 = 0.2; }
  vec3 alb = mix(px.rgb, vec3(0.84, 0.88, 0.95), load * 0.95);
  float ndl = dot(N, uSunDir), back = pow(max(dot(-V, uSunDir), 0.0), 3.0); vec3 sunS = mix(uSunCol, vec3(dot(uSunCol, vec3(0.3, 0.5, 0.2))) * vec3(1.02, 1.0, 0.97), 0.5 * load);
  sun = mix(sun, 0.8, uSoft); vec3 c = alb * (skylight(normalize(N + vec3(0.0, 0.25, 0.0))) * ao + LAMP * (vLight.z * uLamp * 1.6) + sunS * sun * (gl_FrontFacing ? 1.0 : 0.15) * (max(ndl, 0.0) * 0.80 + 0.20 * clamp(ndl * 0.6 + 0.4, 0.0, 1.0))) + (alb * 0.45 + vec3(0.02, 0.025, 0.01)) * uSunCol * sun * back * 0.4 * smoothstep(0.4, 1.0, out1);
  #else
  vec3 G = normalize(vNor), N = G; float shade = 1.0;
  #if !defined(OUTER) && !defined(LOW)
  { vec2 at = (vPos.xz - uFace.xy) * uFace.zw * uGrid.xy + uGrid.zw; vec4 q = smooth4(tFine, at); vec3 S = vec3(q.x, sqrt(max(0.02, 1.0 - dot(q.xy, q.xy))), q.y); float k = smoothstep(0.60, 0.80, G.y); G = normalize(mix(G, S, k)); N = G; sun = mix(sun, q.z, k); ao = mix(ao, q.w, k); } // the ground is a net of 3 m: read its lean and light through a curve, so the net never shows
  #endif
  #ifdef OUTER
  { if (vHold > 0.01) { vec2 tile = abs(fract(vMap * 0.5) * 2.0 - 1.0); vec3 m = texture2D(tMap, uShift.z > 1.5 ? 1.0 - tile : vMap).rgb; vec3 M; M.xz = (m.xy * 2.0 - 1.0); if (uShift.z > 1.5) M.xz *= sign(0.5 - fract(vMap * 0.5)); M.y = sqrt(max(0.04, 1.0 - dot(M.xz, M.xz))); M.xz = vec2(dot(uTurn.xz, M.xz), dot(uTurn.yw, M.xz)); N = normalize(mix(G, M, vMix * vHold)); if (uShift.z < 1.5) sun = mix(sun, m.z, vMix); G = N; } }
  #else
  { vec2 q = sharp(dist); float woods = 1.0; if (q.y > 0.0) { vec2 z0 = vPos.xz;
  #ifndef LOW
    if (dist < 90.0) z0 += 0.34 * (vec2(vn(vPos.xz * 2.3), vn(vPos.xz * 2.3 + 19.0)) - 0.5) * exp(-dist * 0.03);
  #endif
    woods = 1.0 - smooth4(tMap, (z0 - uFace.xy) * uFace.zw).r; } shade = q.x * mix(1.0, woods, q.y); } // tree shadows out to the horizon are painted once
  #endif
  vec3 dx = dFdx(vPos), dy = dFdy(vPos); float foot = min(max(length(dx), length(dy)), 400.0); if (!(foot > 0.0)) foot = 400.0; // metres under one pixel
  sun = mix(sun, 0.8, uSoft); shade = mix(shade, 1.0, uSoft * 0.55); ao = mix(ao, 1.0, uSoft * 0.35);
  #ifdef OUTER
  if (uCloud > 0.0 && sun * vMix > 0.001) { vec2 q = (vPos.xz - uSunDir.xz / uSunDir.y * vPos.y) / 1500.0 + vec2(uTime * 0.0085, uTime * 0.0030); sun *= 1.0 - uCloud * vMix * smoothstep(0.46, 0.70, vn(q) * 0.66 + vn(q * 3.1 + 7.0) * 0.34); } // clouds pass between the sun and the range
  #endif
  if (uLocal > 0.0) {
  #ifdef OUTER
    sun *= 0.05 + 0.75 * exp(-vPos.y * 0.0) * smoothstep(520.0, 40.0, dist) * (1.0 - vMix);
  #else
    float pool = 0.5 + 0.5 * cos((vPos.z + 16.0 * sin(vPos.x * 0.013)) * 0.1257); sun = mix(sun, 1.0, 0.85) * mix(0.40, 1.10, pool) * mix(0.45, 1.0, smoothstep(75.0, 12.0, abs(vRide.x))); // lamps on masts every 50 metres: pools of light with dusk between them
  #endif
  }
  // wind-worked snow: broad swells from two scans, then ridges and scoops that shade themselves
  vec2 lie = vec2(vPos.x, vPos.z - vPos.y * 0.36), w = lie + 5.0 * vec2(vn(vPos.xz * 0.021), vn(vPos.xz * 0.021 + 40.0)); float patchy = vn(vPos.xz * 0.012 + 3.0), calm = 0.75 + 0.5 * patchy, closeUp = exp(-dist * uLens * 0.05), wall = smoothstep(0.76, 0.56, G.y);
  vec2 b = bend(tSnow2, w / 71.0, 0.4) * 0.60 + bend(tSnow1, w / 23.0, 1.1) * 0.40 * calm; float crest = 0.0, open = 0.5;
  #ifdef OUTER
  b += bend(tSnow2, w / 230.0, 1.4) * 0.45 * vMix + bend(tSnow1, w / 640.0, 0.3) * 0.30 * vMix;
  const float groom = 0.0, ice = 0.0;
  #else
  float groom = vGear.x * smoothstep(0.72, 0.86, G.y), ice = vGear.y > 0.001 ? vGear.y * smoothstep(0.90, 0.74, G.y + (vn(vPos.xz * 0.9) - 0.5) * 0.14) : 0.0;
  vec2 inP = vPos.xz - uTrod.xy; float trod = 0.0; if (abs(inP.x) < 42.0 && inP.y > -12.0 && inP.y < 70.0) { float rag = 9.0 * (vn(vPos.xz * 0.19) - 0.5); trod = smoothstep(34.0, 24.0, abs(inP.x) + rag) * smoothstep(-5.0, 3.0, inP.y + rag) * smoothstep(66.0, 54.0, inP.y + rag); groom *= 1.0 - trod; b *= 1.0 - 0.6 * trod; } // at the party no wind has worked the snow: feet have
  #endif
  vec2 wx = dFdx(w), wy = dFdy(w); if (dist < 1500.0 && foot < 1.6 && TROD < 0.98) { float k = smoothstep(1500.0, 700.0, dist) * mix(0.22, 0.86, exp(-dist * 0.010)) * smoothstep(1.6, 0.25, foot) * mix(0.62, 0.42, uDeep) * (0.34 + 0.85 * smoothstep(0.34, 0.80, patchy * 0.6 + vn(vPos.xz * 0.043) * 0.4)) * (1.0 - 0.92 * groom) * (1.0 - 0.7 * ice) * (1.0 - TROD);
    if (wall > 0.0) { vec2 side = abs(G.x) > abs(G.z) ? vec2(vPos.z, vPos.y) : vec2(vPos.x, vPos.y); vec2 sx = abs(G.x) > abs(G.z) ? dx.zy : dx.xy, sy = abs(G.x) > abs(G.z) ? dy.zy : dy.xy; vec4 q = worked(side / 9.0, sx / 9.0, sy / 9.0); b += q.xy * 0.45 * wall; open = mix(open, q.a, wall * 0.5); k *= 1.0 - 0.6 * wall; } // straight on to the wall, so nothing is stretched down it
    vec4 r1 = worked(w / 16.0, wx / 16.0, wy / 16.0); float k2 = smoothstep(0.42, 0.10, foot); vec2 lean = r1.xy * 0.92; crest = r1.b * k; open += (r1.a - 0.5) * k; if (k2 > 0.01) { vec4 r2 = worked(w / 4.3 + 0.37, wx / 4.3, wy / 4.3); lean += r2.xy * 0.44 * k2; crest = max(crest, r2.b * 0.75 * k * k2); open += (r2.a - 0.5) * 0.8 * k * k2; } // the small waves only where a pixel is narrower than they are, so the middle distance lies calm
  #if !defined(OUTER) && !defined(LOW)
    if (closeUp > 0.03 && foot < 0.06) { vec4 r3 = worked(w / 0.93 + 0.11, wx / 0.93, wy / 0.93); lean += r3.xy * 0.42 * closeUp * smoothstep(0.06, 0.02, foot); crest = max(crest, r3.b * 0.9 * closeUp * k); open += (r3.a - 0.5) * 0.9 * closeUp; }
  #endif
    b += lean * (0.55 + 0.36 * exp(-dist * 0.045)) * k; }
  #ifdef OUTER
  if (uVale.w > 0.0) { float st = smoothstep(0.84, 0.60, G.y) * uVale.w * smoothstep(1500.0, 200.0, foot * 60.0); if (st > 0.0) { bool side = abs(G.x) > abs(G.z); float al = side ? vPos.z : vPos.x, dn = vPos.y, q = al / 24.0 + 1.6 * vn(vec2(al * 0.012, dn * 0.004)) + 0.5 * vn(vec2(al * 0.05, dn * 0.012)), f = fract(q), rib = f < 0.7 ? -0.34 : 0.70; rib *= st * smoothstep(0.0, 0.14, min(f, 1.0 - f)) * smoothstep(12.0, 3.0, foot); if (side) b.y += rib; else b.x += rib; open += ((f < 0.7 ? f / 0.7 : (1.0 - f) / 0.3) - 0.5) * 0.35 * st; } } // the walls are ribbed too
  #endif
  #if !defined(OUTER) && !defined(LOW)
  float cutIn = 0.0; if (vRide.y > 0.02 && dist * uLens < 130.0 && foot < 1.6) { // where others have been: boards and skis, wandering beside each other, more of them where a take-off draws them in
    float al = vPos.z, fade = smoothstep(130.0, 50.0, dist * uLens); vec2 across = normalize(vec2(1.0, 0.0) - G.xz * G.x + 1e-4);
    for (int i = -1; i <= 1; i++) { float cell = floor(vRide.x / 1.15) + float(i), h = h21(vec2(cell, 4.7)), h2 = h21(vec2(cell, 9.1)); float at = (cell + 0.5) * 1.15 + (1.15 * sin(al * (0.045 + 0.075 * h2) + h * 40.0) + 0.42 * sin(al * (0.17 + 0.1 * h) + h2 * 30.0)) * (1.0 - 0.45 * vRide.y); if (abs(vRide.x - at) > 0.66 + 1.7 * foot) continue; float here = smoothstep(0.62, 0.74, vn(vec2(al * 0.021 + h * 50.0, cell * 3.3)) * 0.80 + vRide.y * 0.34 + (h2 - 0.5) * 0.12) * (0.45 + 0.55 * h); if (here < 0.01) continue;
      float d = vRide.x - at, wide = h2 > 0.42 ? 0.13 + 0.05 * sin(al * 0.31 + h * 9.0) : 0.045, off = h2 > 0.42 ? d : abs(d) - 0.13, soft = 0.045 + foot * 0.8, k0 = here * fade * min(1.0, wide * 2.2 / (foot + 0.02)); 
      float wall1 = exp(-pow((off - wide) / soft, 2.0)), wall2 = exp(-pow((off + wide) / soft, 2.0)), berm = exp(-pow((abs(off) - wide - 0.10) / 0.09, 2.0)), floor1 = smoothstep(wide + 0.02, wide - 0.03 - foot, abs(off)); float sgn = h2 > 0.42 ? 1.0 : sign(d);
      b += across * ((wall1 - wall2) * -0.17 * sgn + berm * sign(off) * 0.05 * sgn) * k0; b *= 1.0 - 0.4 * floor1 * k0; open -= (floor1 * 0.20 - berm * 0.10) * k0; cutIn = max(cutIn, floor1 * k0); } }
  #endif
  #ifndef OUTER
  if (uKind.x > 0.0) { float st = smoothstep(0.80, 0.60, G.y) * uKind.x * (1.0 - smoothstep(0.0, 0.5, vMix)) * smoothstep(8.0, 30.0, dist); if (st > 0.0) { float q = vPos.x / 7.5 + 2.4 * vn(vPos.xz * vec2(0.045, 0.016)) + 1.1 * vn(vPos.xz * vec2(0.17, 0.05)), f = fract(q), rib = smoothstep(0.0, 0.66, f) * smoothstep(1.0, 0.66, f), some = smoothstep(0.30, 0.65, vn(vPos.xz * vec2(0.03, 0.011) + 8.0)); b.x += (f < 0.66 ? -0.26 : 0.46) * st * some * rib * (1.0 - rib) * 4.0; open += (rib - 0.5) * 0.34 * st * some; } } // flutes: ribs the sliding snow leaves down the steepest faces, away from where people ride
  if (groom > 0.01) { float q = vPos.x / 0.125 + 0.25 * vn(vPos.xz * vec2(0.9, 0.35)), fine = smoothstep(0.44, 0.12, foot / 0.125) * (0.45 + 0.75 * vn(vPos.xz * vec2(1.1, 0.5) + 6.0)), lane = vPos.x / 5.2 + 0.03 * sin(vPos.z * 0.05), e = abs(fract(lane) - 0.5) * 2.0; b *= 1.0 - 0.6 * groom; b.x += cos(q * 6.2832) * (0.13 + 0.02 * uLocal) * groom * fine; open += (0.5 * sin(q * 6.2832) * (0.21 + 0.06 * uLocal) * fine + (step(0.5, fract(lane * 0.5)) - 0.5) * 0.16 - smoothstep(0.93, 1.0, e) * 0.3) * groom; } // corduroy, laid in lanes by the snowcat
  #endif
  #ifndef LOW
  float grain = 0.0; if (dist * uLens < 14.0) { float kg = smoothstep(14.0, 3.0, dist * uLens); vec2 g1 = vPos.xz / 0.021; grain = (vn(vPos.xz / 0.0085) - 0.5) * 0.9 * smoothstep(0.0085, 0.003, foot) + (vn(g1) - 0.5) * 1.1 * smoothstep(0.03, 0.008, foot) + (vn(vPos.xz / 0.062 + 5.0) - 0.5) * 0.5 * smoothstep(0.05, 0.015, foot); grain *= kg; b += (vec2(vn(g1 + 3.0), vn(g1 + 9.0)) - 0.5) * 0.12 * kg * smoothstep(0.02, 0.005, foot) + (bend(tSnow1, w / 1.9, 2.3) * 0.20 + bend(tSnow2, w / 0.67, 0.9) * 0.08) * kg; }
  #else
  const float grain = 0.0;
  #endif
  #ifndef OUTER
  float dug = 0.0; if (trod > 0.01) { // lumps kicked up and trodden flat again, and boot prints that go every way
    vec2 q = vPos.xz; vec3 l1 = lump(q * 0.9), l2 = lump(q * 2.7 + 7.0); float s2 = smoothstep(0.30, 0.08, foot), s3 = smoothstep(0.09, 0.025, foot), high = l1.x * 0.55 + 0.45 * mix(0.5, l2.x, s2); vec2 lean = -l1.yz * 0.13 - l2.yz * 0.17 * s2;
  #ifndef LOW
    if (s3 > 0.01) { vec3 l3 = lump(q * 7.9 + 3.0), l4 = lump(q * 21.0); lean -= (l3.yz * 0.13 + l4.yz * 0.07 * smoothstep(0.03, 0.01, foot)) * s3; high += (l3.x - 0.5) * 0.30 * s3; }
    for (int j = 0; j < 2; j++) {
  #else
    if (s3 > 0.01) { vec3 l3 = lump(q * 7.9 + 3.0), l4 = lump(q * 27.0); lean -= (l3.yz * 0.13 + l4.yz * 0.11 * smoothstep(0.03, 0.008, foot)) * s3; high += (l3.x - 0.5) * 0.30 * s3; } for (int j = 0; j < 1; j++) {
  #endif
      if (s3 < 0.01) break; vec2 g = q * (j == 0 ? 2.35 : 2.9) + float(j) * vec2(0.47, 0.31), cell = floor(g), jit = vec2(h21(cell + float(j) * 19.0), h21(cell + 7.3)), f = fract(g) - 0.5 - (jit - 0.5) * 0.32; f += 0.05 * (l2.yz * 0.4 + l1.yz * 0.3); if (jit.y < 0.30 + 0.45 * smoothstep(0.62, 0.34, l1.x)) continue; float an = jit.x * 6.283, ca = cos(an), sa = sin(an); f = vec2(ca * f.x - sa * f.y, sa * f.x + ca * f.y);
      vec2 e1 = (f - vec2(0.0, 0.10)) / vec2(0.098, 0.180), e2 = (f + vec2(0.0, 0.170)) / vec2(0.082, 0.092); float d1 = length(e1), d2 = length(e2), d = min(d1, d2); vec2 out1 = d1 < d2 ? e1 / max(d1, 0.01) : e2 / max(d2, 0.01); out1 = vec2(ca * out1.x + sa * out1.y, -sa * out1.x + ca * out1.y);
      float deep = (0.45 + 0.55 * jit.y) * s3, in1 = smoothstep(1.10, 0.62, d) * deep, wall1 = smoothstep(0.35, 0.90, d) * smoothstep(1.28, 0.96, d), lip = smoothstep(1.0, 1.25, d) * smoothstep(1.9, 1.3, d); lean *= 1.0 - 0.6 * in1; lean += out1 * (0.05 * lip - 0.22 * wall1) * deep; dug = max(dug, in1); high += 0.03 * lip * deep; }
    b += lean * trod * (1.0 - 0.5 * smoothstep(30.0, 90.0, dist)); open += ((high - 0.5) * 0.95 - 0.24 * dug) * trod; }
  #endif
  N = normalize(N + vec3(b.x, 0.0, b.y) * 1.7 * mix(1.0, 0.66, smoothstep(0.22, 0.45, 1.0 - G.y)));
  { float up = dot(G, uSunDir), tall = up / sqrt(max(1.0 - up * up, 0.05)); sun *= mix(1.0, smoothstep(-0.20, 0.16, tall - crest * 0.60), 0.42 * (1.0 - uSoft)); ao *= clamp(0.78 + 0.46 * open, 0.50, 1.14) * (1.0 + 0.16 * grain); }
  #ifndef OUTER
  { // where the rider, and anyone in uFeet, comes near the snow the sky is hidden
    vec3 r = vPos - uWho + vec3(0.0, 0.9, 0.0); float gap = max(-r.y, 0.0), rr = dot(r.xz, r.xz), wide1 = 0.55 + 0.16 * gap; float k = max(0.66 * exp(-rr / 0.24) * exp(-gap * 1.7), 0.34 * exp(-rr / (wide1 * wide1)) * exp(-gap * 0.16)); // tight and dark where he stands, wide and faint under him while he flies: it shows where he will come down 
  #ifndef LOW
    for (int i = 0; i < 12; i++) { vec4 f = uFeet[i]; if (f.w <= 0.0) break; vec3 q = vPos - f.xyz; if (dot(q.xz, q.xz) < 7.0 * f.w * f.w) k = max(k, 0.60 * exp(-dot(q.xz, q.xz) / (f.w * f.w)) * exp(-abs(q.y) * 1.4)); }
  #endif
    ao *= 1.0 - k; shade *= 1.0 - 0.35 * k; }
  #endif // small ridges throw small shadows
  // rock where it is too steep to hold snow
  float steep = 1.0 - G.y, mask = 0.0; vec3 stone = vec3(0.0), RN = N; float broad = 0.5, cut = steep - KEEP;
  #ifdef OUTER
  float r0 = 0.285 + 0.17 * uVale.w, r1 = 0.36 + 0.17 * uVale.w; // cold sea snow sticks to anything
  const float MID = 41.0, WIDE = 290.0, LEDGE = 17.0; const vec2 SMALL = vec2(14.0, 6.0);
  #else
  float r0 = 0.405 + uKind.y, r1 = 0.50 + uKind.y;
  const float MID = 23.0, WIDE = 90.0, LEDGE = 3.2; const vec2 SMALL = vec2(3.4, 1.5);
  #endif
  if (cut > r0 - 0.175) { broad = vn3(vPos * vec3(0.013, 0.017, 0.013)); cut += (broad - 0.5) * 0.13 + (foot < 13.0 ? (mix(vn3(vPos * vec3(0.07, 0.11, 0.07)), 0.5, smoothstep(5.0, 13.0, foot)) - 0.5) * 0.13 : 0.0); } else cut = -1.0;
  if (cut > r0 - 0.045) {
    float along = abs(G.x) > abs(G.z) ? vPos.z : vPos.x; float kS = smoothstep(0.45, 0.12, foot / SMALL.y); vec4 S = vec4(0.5, 0.0, 0.5, 0.5);
    #ifdef LOW
    kS = 0.0;
    #endif
    if (kS > 0.01) S = blocks(vPos, along, SMALL, foot);
    vec3 t = pow(abs(G), vec3(6.0)); t /= t.x + t.y + t.z; t = max(t - 0.20, 0.0); t /= t.x + t.y + t.z; vec3 rk = vec3(0.0), rn = vec3(0.0), hs = vec3(0.5, 0.0, 0.0); float sum = 0.0;
    for (int i = ROCK0; i < 3; i++) { float s = i == 0 ? 1.0 / 5.0 : i == 1 ? 1.0 / MID : 1.0 / WIDE, k = i == 0 ? smoothstep(1.2, 0.5, foot) * 1.1 : 1.0, h = 0.0; if (k < 0.01) { hs.x = 0.5; continue; } vec3 p = vPos * s + float(i) * 0.37, a; if (i < 2) sum += k; // three sizes of the same scan, seen from the sides that matter
      if (t.x > 0.0) { a = texture2D(tRockN, p.zy).xyz; if (i < 2) rk += texture2D(tRock, p.zy).rgb * t.x * k; h += a.z * t.x; rn += vec3(0.0, -(a.y * 2.0 - 1.0), a.x * 2.0 - 1.0) * t.x * k; }
      if (t.y > 0.0) { a = texture2D(tRockN, p.xz).xyz; if (i < 2) rk += texture2D(tRock, p.xz).rgb * t.y * k; h += a.z * t.y; rn += vec3(a.x * 2.0 - 1.0, 0.0, -(a.y * 2.0 - 1.0)) * t.y * k; }
      if (t.z > 0.0) { a = texture2D(tRockN, p.xy).xyz; if (i < 2) rk += texture2D(tRock, p.xy).rgb * t.z * k; h += a.z * t.z; rn += vec3(a.x * 2.0 - 1.0, -(a.y * 2.0 - 1.0), 0.0) * t.z * k; } hs[i] = h; }
    rk /= sum; float hgt = dot(hs, vec3(0.3, 0.35, 0.35)), dip = vPos.y + dot(vPos.xz, vec2(0.16, -0.09)) + 34.0 * vn(vPos.xz * 0.018), bed = vnf(vec2(dip * 0.085, along * 0.006), foot * 0.085) * 0.55 + vnf(vec2(dip * 0.31, along * 0.021 + 5.0), foot * 0.31) * 0.45, joint = abs(vn(vec2(along * 0.050 + 0.9 * vn(vPos.yx * 0.021), dip * 0.016)) * 2.0 - 1.0); // beds lie along the face, joints cut down through them
    float cleft = smoothstep(0.16, 0.0, joint) * smoothstep(3.0, 1.0, foot), warm = 1.0 - broad;
    RN = normalize(G + rn * 2.15 + (vec3(S.x, S.w, fract(S.x * 7.3)) - 0.5) * kS * 0.42); rk = pow(max(rk, 0.0), vec3(2.2)) / vec3(0.110, 0.0946, 0.0802); rk = mix(vec3(dot(rk, vec3(0.333))), rk, 0.34); rk = pow(max(rk, 0.02), vec3(mix(1.0, 1.55, smoothstep(1.0, 0.1, foot)))); // the scan as a share of its own middle, harder close by
    float kL = smoothstep(0.30, 0.10, foot / LEDGE), lq = dip / LEDGE * 0.9 + 1.7 * vn3(vPos * vec3(0.30, 0.10, 0.30) / LEDGE * 1.1) + 0.42 * vn3(vPos * 2.3 / LEDGE) + 0.20 * vn3(vPos * 6.1 / LEDGE) * smoothstep(0.12, 0.03, foot / LEDGE) + 0.16 * (dot(hs, vec3(0.3, 0.4, 0.3)) - 0.5), li = floor(lq), lf = lq - li, some = smoothstep(0.42, 0.74, vn(vec2(along / LEDGE * 0.55 + li * 13.7, li * 5.1)) + 0.55 * (vn(vec2(along / LEDGE * 2.7, li * 3.3)) - 0.5)) * kL; // the rock steps back in beds: snow lies along the top of a step, and the one above throws a line of shade
    float shelf = smoothstep(0.0, 0.05, lf) * smoothstep(0.10 + 0.26 * vn(vec2(along / LEDGE * 1.6, li * 7.7)), 0.02, lf - 0.05) * some, under = smoothstep(0.72, 1.0, lf) * some, facet = vn(vec2(along / LEDGE * 0.8 + li * 7.3, li * 9.7)) - 0.5; vec3 alongV = abs(G.x) > abs(G.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    RN = normalize(RN + vec3(0.0, shelf * 1.1 - under * 0.55, 0.0) + alongV * facet * 1.1 * kL);
    float soft1 = mix(vn3(vPos * vec3(0.16, 0.30, 0.16)), 0.5, smoothstep(2.0, 6.0, foot)), soft2 = mix(vn3(vPos * vec3(0.55, 0.80, 0.55)), 0.5, smoothstep(0.6, 1.8, foot)); // snow plastered on in patches by the wind
    float hold = vn3(vPos * vec3(0.045, 0.060, 0.045)) * 0.30 + soft1 * 0.20 + (1.0 - hs.y) * 0.22 + (1.0 - hs.z) * 0.20 + bed * 0.24 + (S.x - 0.5) * 0.08 * kS + cleft * 0.10, ledge = smoothstep(0.42, 0.66, RN.y + (hgt - 0.5) * 0.45 + (soft2 - 0.5) * 0.30 + (soft1 - 0.5) * 0.22 - under * 0.4 + shelf * 0.5); // where snow can sit: ledges, hollows, soft beds, clefts
    mask = smoothstep(r0, r1, cut + (hgt - 0.5) * 0.22 + (soft2 - 0.5) * 0.07) * (1.0 - ledge * 0.94) * (1.0 - 0.96 * smoothstep(0.35, 0.60, shelf * (0.70 + 0.6 * soft2) + (hgt - 0.5) * -0.35)) * (1.0 - 0.90 * smoothstep(0.55, 0.64, hold - max(steep - r1, 0.0) * 0.45)); { float far = smoothstep(2.0, 9.0, foot); mask = smoothstep(0.34 - 0.20 * far, 0.62 + 0.28 * far, mask) * (1.0 - ice) * mix(0.98, 0.84, far); }
    vec3 hue = max(uStone, vec3(0.30)); stone = clamp(rk, 0.25, 2.6) * 0.128 * hue * mix(vec3(0.88, 0.96, 1.08), vec3(1.12, 1.01, 0.90), smoothstep(0.34, 0.74, warm * 0.55 + bed * 0.45)) * vec3(0.93, 1.0, 1.09) * (0.66 + 0.62 * soft1) * (0.34 + 1.32 * hgt) * (0.80 + 0.40 * bed) * mix(1.0, 0.80 + 0.40 * S.x, kS) * (1.0 - 0.42 * S.y * kS * (0.4 + 0.6 * hs.y)) * (1.0 - 0.5 * cleft) * (1.0 - 0.50 * under); // iron-stained and grey beds, dark cracks
    { float rime = smoothstep(0.44, 0.70, soft2 * 0.45 + soft1 * 0.20 + (1.0 - hs.x) * 0.25 + 0.10 * S.x + 0.22 * (RN.y - 0.1)) * (0.30 + 0.45 * smoothstep(-0.1, 0.5, RN.y)); stone = mix(stone, vec3(0.62, 0.67, 0.74), rime * 0.55); } // hoar and blown snow caught in the grain of it, so no wall is one flat dark
    ao = mix(ao, ao * clamp(0.55 + 0.9 * hgt, 0.5, 1.1), mask);
  }
  float raw = dot(N, uSunDir), lit = sun * shade;
  // snow: light spreads inside it, so the edge of a shadow is soft and slightly warm
  float low1 = smoothstep(0.75, 0.15, uSunDir.y) * (1.0 - uSoft); vec3 wrap = clamp((vec3(raw) + mix(vec3(0.110, 0.090, 0.070), vec3(0.132, 0.096, 0.062), low1)) / vec3(1.11, 1.09, 1.07), 0.0, 1.0), sky = skylight(normalize(N + G * 0.8)) * ao, glow = mix(LAMP, vec3(0.50, 0.66, 0.86), uLocal) * (vLight.z * uLamp);
  vec3 sunS = mix(uSunCol, vec3(dot(uSunCol, vec3(0.3, 0.5, 0.2))) * vec3(1.04, 1.0, 0.95), 0.24); float day = smoothstep(0.7, 1.6, uSunCol.g) * (1.0 - uSoft) * (1.0 - uLocal); sky *= mix(vec3(1.0), vec3(0.96, 1.0, 1.05), 0.8 * (1.0 - uSoft)) * mix(vec3(1.0), vec3(0.96, 1.02, 1.02), day); // the eye sees sunlit snow white, warm only at its edges, and its shadows blue
  { float dark1 = (1.0 - smoothstep(0.0, 0.42, sun)) * (1.0 - uSoft), away = dot(b, normalize(uSunDir.xz)); sky *= mix(vec3(1.0), vec3(1.05, 1.10, 1.17) * clamp(1.0 + 1.0 * away + 0.55 * (open - 0.5), 0.60, 1.4), dark1); } // out of the sun a ridge still has a side toward the bright half of the sky and one away from it: shade with shapes in it, and a clearer blue
  vec3 c = vec3(0.90, 0.925, 0.95) * (1.0 + 0.10 * grain) * (sky * (0.90 + 0.25 * b.y) * (1.0 + uSoft * 0.70 * (max(raw, -0.05) - 0.25)) + mix(uSunCol, sunS, smoothstep(0.10, 0.42, wrap.g)) * wrap * (lit * mix(1.0, 0.83, day)) + glow * (1.0 + b.x * 0.6));
  c = mix(c, c * vec3(0.60, 0.71, 0.90) / (1.0 + c * 0.50), uLocal) * mix(1.0, 0.95, day); // under floodlights the snow is what is lit: held back, or its own grooves burn out
  vec3 Hv = normalize(V + uSunDir); float graze = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  c += uSunCol * lit * (pow(max(dot(N, Hv), 0.0), 24.0) * 0.10 + graze * (pow(max(dot(-V, uSunDir), 0.0), 4.0) * 0.55 + 0.20 * smoothstep(-0.35, 0.75, dot(-V, uSunDir)) * (1.0 - uLocal))); // a wind-crust sheen toward the light, and a bright line where a crest stands against it
  #if !defined(OUTER) && !defined(LOW)
  if (dist * uLens < 45.0 && lit + vLight.z * uLamp > 0.02) { // single flakes that catch the light as you pass: small mirrors, each turned its own way
    float lod = log2(max(dist * uLens, 1.0) / 4.0), fl = max(floor(lod), 0.0), keepA = lod > 0.0 ? 1.0 - fract(lod) : 1.0; vec3 spark = vec3(0.0);
    for (int i = 0; i < 2; i++) { float sz = 0.009 * exp2(fl + float(i)); vec2 cell = floor(vPos.xz / sz), in01 = fract(vPos.xz / sz) - 0.5; float r = h21(cell), q = h21(cell + 17.3), u = h21(cell + 5.1); if (r < 0.90) continue;
      vec3 face = normalize(N * 0.9 + vec3(q - 0.5, 0.0, u - 0.5) * 1.7); float hit = pow(max(dot(face, Hv), 0.0), 380.0) * (1.0 - smoothstep(0.7, 1.5, length(in01) * sz / max(foot, 0.0006))); spark += mix(vec3(1.0), 0.6 + 0.8 * vec3(q, u, 1.0 - q), 0.35) * hit * (i == 0 ? keepA : 1.0 - keepA) * (0.35 + 7.0 * pow(fract(r * 77.0), 5.0)); }
    c += (uSunCol * lit * 5.0 + glow * 3.0) * spark * exp(-dist * uLens * 0.040) * smoothstep(1.6, 4.0, dist) * mix(1.35, 2.6, day); }
  #endif
  #ifndef OUTER
  c *= 1.0 - trod * (0.03 + 0.07 * dug); if (uTrod.w > 0.0) { float far1 = dot(inP - vec2(0.0, 28.0), inP - vec2(0.0, 28.0)); if (far1 < 14000.0) { // after dark the party lights the hill round it, and every string of bulbs the snow of the way in
    float rows = 0.0, face1 = 0.75 + 0.9 * b.y; if (inP.y < 6.0) { vec4 z = inP.yyyy + vec4(8.2, 20.0, 33.0, 46.0); z = exp(-z * z * 0.050); rows = (z.x * 1.3 + z.y + z.z + z.w) * exp(-vRide.x * vRide.x * 0.0085); }
    c += uTrod.w * vec3(0.90, 0.92, 0.95) * ao * (vec3(1.0, 0.47, 0.20) * (0.85 * (1.0 - 0.86 * trod) * exp(-far1 * 0.00050)) + mix(vec3(1.0, 0.60, 0.26), vec3(1.0, 0.30, 0.42), 0.5 + 0.5 * sin(vRide.x * 0.55 + inP.y * 0.16)) * rows * 0.60 * face1); } }
  if (ice > 0.01) { // old ice: every winter is a band, it breaks into flat faces, light goes in, loses its red and comes back blue; far down there is no light at all
    float along = dot(vPos.xz, normalize(vec2(-G.z, G.x) + 1e-4)), deep = min(1.0, vGear.z * 2.7); vec4 B = blocks(vPos, along, vec2(3.8, 5.2), foot), B2 = blocks(vPos.yxz * 1.0 + 31.0, along * 0.8 + vPos.y * 0.35, vec2(1.3, 1.9), foot); float near = smoothstep(0.9, 0.2, foot);
    float dip = vPos.y + 0.9 * vn(vPos.xz * 0.13) + 0.25 * vn(vPos.xz * 0.6), year = vn(vec2(dip * 1.15, 3.0)), dust = smoothstep(0.62, 0.80, vn(vec2(dip * 2.9, 9.0))) * smoothstep(1.2, 0.3, foot), scoop = vn(vec2(along * 0.75, vPos.y * 0.55)) - 0.5, pit = (vn(vec2(along * 3.1, vPos.y * 2.6)) - 0.5) * near;
    vec3 IN = normalize(G + (vec3(B.x, B.w, fract(B.x * 7.3)) - 0.5) * 0.62 + (vec3(B2.x, B2.w, fract(B2.x * 5.1)) - 0.5) * 0.30 * near + vec3(scoop, pit, scoop) * 0.5);
    vec3 inside = mix(mix(vec3(0.42, 0.70, 0.82), vec3(0.085, 0.36, 0.58), smoothstep(0.02, 0.28, deep)), vec3(0.0015, 0.012, 0.040), smoothstep(0.16, 0.80, deep)); inside *= (0.62 + 0.62 * year) * (0.80 + 0.40 * B.x) * (1.0 - 0.30 * dust) * (1.0 + 0.45 * B.y * near);
    float open1 = exp(-deep * 3.4), shine = pow(1.0 - max(dot(IN, V), 0.0), 5.0); vec3 up1 = skylight(vec3(0.0, 1.0, 0.0)), s = inside * (up1 * (0.10 + 1.05 * open1) + uSunCol * (0.26 * open1 + max(dot(IN, uSunDir), 0.0) * lit * 0.75));
    float within = exp(-dist * 0.085); s += 2.6 * (vec3(0.024, 0.130, 0.225) * (0.55 + 0.75 * year) * (0.55 + 0.9 * B.x) + vec3(0.10, 0.20, 0.26) * (B.y * 0.5 + 0.35 * max(IN.y, 0.0) + 0.6 * max(scoop, 0.0)) * near) * up1 * within * (0.35 + 0.65 * smoothstep(1.0, 0.45, deep)); // once you are down there, your eyes get used to it
    s += skylight(reflect(-V, IN)) * (0.02 + 0.42 * shine) * open1 + uSunCol * lit * pow(max(dot(IN, Hv), 0.0), 120.0) * 2.0 * open1; float crust = smoothstep(0.13, 0.05, deep + (vn(vec2(along * 0.33, 4.0)) - 0.5) * 0.09); // the last winters are still snow, and make the bright lip
    c = mix(c, mix(s, c * 1.06, crust), ice); }
  #endif
  if (mask > 0.001) { float rl = max(dot(RN, uSunDir), 0.0); stone = max(stone, vec3(0.030)); vec3 bounce = (uSunCol * sun * 0.16 + skylight(vec3(0.0, 1.0, 0.0)) * 0.30) * clamp(0.6 - RN.y * 0.6, 0.0, 1.0); vec3 s = stone * ((skylight(RN) * 1.15 + bounce) * ao * (1.0 + uSoft * 0.6 * (rl - 0.3)) + uSunCol * rl * lit + glow) + vec3(0.03) * uSunCol * lit * pow(max(dot(RN, Hv), 0.0), 18.0); c = mix(c, s, mask); }
  #if defined(OUTER) && !defined(LOW)
  if (vPos.y < uVale.z + 330.0 && dist > 260.0) { // old forest on the lower slopes: single conifers against the snow, thinning toward the tree line and along slide paths
    float line = uVale.z + 260.0 * (vn(vPos.xz * 0.0013 + 5.0) - 0.4) + 110.0 * (vn(vPos.xz * 0.009) - 0.5), wood = smoothstep(line + 110.0, line - 170.0, vPos.y) * (abs(uVale.x - 2.0) < 0.5 ? glade() : max(smoothstep(0.015, 0.07, steep), step(4.5, uVale.x)) * smoothstep(3.0, 12.0, vPos.y - uVale.y)) * smoothstep(260.0, 520.0, dist);
    if (wood > 0.01) {
      wood *= smoothstep(-0.22, 0.74, wood * 0.60 + vn(vPos.xz * 0.012) * 0.30 + vn(vPos.xz * 0.0042 + 3.0) * 0.40 + vnf(vPos.xz * 0.05, foot * 0.12) * 0.10 - (uVale.x > 4.5 ? -0.12 : 0.24)) * (1.0 - 0.8 * mask); vec2 s2 = normalize(uSunDir.xz); vec4 tree = vec4(0.0); float tall = 19.0, cellM = 9.5, fine = smoothstep(0.42, 0.14, foot / cellM);
      if (fine > 0.0) for (int i = 0; i < 6; i++) { float f = 0.88 - 0.16 * float(i); vec2 q = (vPos + V * (f * tall / max(dot(V, G), 0.22))).xz / cellM, id = floor(q); float r = h21(id); if (r > wood * 1.15 || f > 0.55 + 0.5 * fract(r * 71.3)) continue; // where the eye meets each height of the canopy
        vec2 o = q - id - 0.5 - (vec2(fract(r * 91.7), fract(r * 37.3)) - 0.5) * 0.45; float d = length(o), rad = 0.42 * (1.08 - f) * (0.75 + 0.5 * fract(r * 13.1)); if (d < rad) { tree = vec4(0.5 + 0.5 * dot(o / max(d, 1e-3), s2), f, fract(r * 53.0), 1.0); break; } }
      vec3 light = skylight(normalize(N + vec3(0.0, 0.6, 0.0))) * ao, pine = vec3(0.034, 0.050, 0.046) * (0.65 + 0.8 * tree.z) + vec3(0.30, 0.32, 0.35) * smoothstep(0.25, 0.95, tree.y) * (0.25 + 0.75 * tree.z);
      pine *= 0.65 + 0.7 * vn(vPos.xz * 0.011 + 30.0); vec3 near3 = mix(c * (1.0 - (uVale.x > 4.5 ? 0.84 : 0.66) * wood), pine * (light * (0.55 + 0.9 * tree.y) + uSunCol * sun * tree.x * (0.55 + 0.65 * tree.y)), tree.w), far3 = mix(c, vec3(0.030, 0.050, 0.050) * (0.62 + 0.40 * vn(vPos.xz * 0.0045) + 0.45 * vnf(vPos.xz * 0.03, foot * 0.03) + 0.35 * vnf(vPos.xz * 0.075, foot * 0.075)) * (light + uSunCol * clamp(raw * 0.8 + 0.15, 0.0, 1.0) * lit), wood * ((uVale.x > 4.5 ? 0.90 : 0.76) + 0.10 * smoothstep(0.30, 0.55, vnf(vPos.xz * 0.045 + 9.0, foot * 0.045) * 0.6 + vnf(vPos.xz * 0.11, foot * 0.11) * 0.4))); c = mix(far3, near3, fine);
    }
  }
  #endif
  #ifdef OUTER
  #ifdef LOW
  { float wood = smoothstep(uVale.z + 90.0, uVale.z - 120.0, vPos.y + 90.0 * patchy) * smoothstep(3.0, 12.0, vPos.y - uVale.y + (uVale.x > 1.5 && uVale.x < 2.5 ? 20.0 : 0.0)) * (uVale.x > 1.5 && uVale.x < 2.5 ? glade() * 1.2 : smoothstep(0.015, 0.07, steep)) * smoothstep(0.35, 0.55, vn(vPos.xz * 0.012)) * (1.0 - mask); c = mix(c, vec3(0.05, 0.066, 0.070) * (sky + uSunCol * clamp(raw, 0.0, 1.0) * lit), wood * 0.8); }
  #endif
  if (uVale.x > 0.5 && vPos.y < uVale.y + (uVale.x > 4.5 ? 420.0 : 26.0)) c = vale(c, G, V, dist, foot, sun, sky);
  if (uSea * uSeaK > 0.0) c = sea(c, sun, cameraPosition);
  #endif
  #if !defined(OUTER) && !defined(LOW)
  if (uRush.x > 0.01 && dist < 42.0) { vec2 e = vPos.xz - uWho.xz, q = vec2(dot(e, uRush.yz), dot(e, vec2(uRush.z, -uRush.y))), g = vPos.xz + uRush.yz * uRush.w; vec2 s = vec2(dot(g, uRush.yz), dot(g, vec2(uRush.z, -uRush.y))); s.y += 0.7 * vn(s * vec2(0.09, 0.25)); // long low threads of loose snow, dragged along by the wind of his passing
    float near1 = smoothstep(42.0, 18.0, dist) * smoothstep(1.2, 4.0, dist) * smoothstep(0.35, 1.3, abs(q.y)) * exp(-q.y * q.y * 0.006), th = 0.0; if (near1 > 0.01) th = smoothstep(0.40, 0.76, (vn(vec2(s.x * 0.16, s.y * 1.7)) * 0.55 + vn(vec2(s.x * 0.42, s.y * 4.6)) * 0.45) * 1.02) * near1 * uRush.x; if (dist < 26.0) { float u = vn(vec2(s.x * 0.55, s.y * 7.5)) * 0.6 + vn(vec2(s.x * 1.3, s.y * 17.0)) * 0.4, side1 = smoothstep(26.0, 8.0, dist) * smoothstep(0.3, 1.6, abs(q.y)) * uRush.x; c *= 1.0 + (u - 0.5) * (0.62 - 0.32 * groom) * side1; } /* the grain of the snow, drawn out the way he goes */ c = mix(c, max(c, (sky * 1.16 + uSunCol * (0.16 + 0.50 * lit)) * mix(1.0, 0.36, uLocal)) * mix(1.06, 1.0, uLocal), th * mix(0.92, 0.55, uLocal)); }
  #endif
  if (uDrift > 0.0 && foot < 2.5) { vec2 q = vec2(dot(vPos.xz, vec2(0.94, 0.34)), dot(vPos.xz, vec2(-0.34, 0.94))); float d = vn(vec2(q.x * 0.10 - uTime * 1.7, q.y * 0.55 + 2.0 * vn(q * 0.05))) * vn(vec2(q.x * 0.031 - uTime * 0.55, q.y * 0.09)); c = mix(c, sky * 1.05, uDrift * smoothstep(0.22, 0.60, d) * 0.45 * smoothstep(2.0, 9.0, dist) * smoothstep(2.5, 0.9, foot)); } // snow running along the ground
  #endif
  #ifdef TREE
  gl_FragColor = vec4(clamp(air(c, vPos, cameraPosition), 0.0, 40.0), clamp(px.a, 0.0, 1.0));
  #else
  if (!(c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0 && c.r + c.g + c.b < 1e4)) c = skylight(vec3(0.0, 1.0, 0.0)) * 0.9 + uSunCol * vLight.x * 0.25; // less than no light, or not a number: one such pixel would be smeared by the bloom
  vec3 o = air(c, vPos, cameraPosition);
  #ifdef OUTER
  { vec2 e = (vPos.xz - uMap.xy) / uMap.z * 2.0; float edge = max(length(e) * 0.93, max(abs(e.x), abs(e.y))), dn = V.y; o = mix(o, hazeCol(-V), max(smoothstep(0.55, 0.97, edge), smoothstep(0.30, 0.95, edge) * 0.85 * smoothstep(0.16, 0.05, dn)) * step(9000.0, uMap.z)); } // the end of the survey melts into the haze, never a line
  #endif
  if (!(o.r + o.g + o.b > 1e-4 && o.r + o.g + o.b < 1e4)) o = c; gl_FragColor = vec4(clamp(o, 0.0, 40.0), 1.0);
  #endif
}`;

export function makeMat({ tree = false, outer = false, map = null, mapAt = [0, 750, 6400], face = [0, 0, 1, 1], kind = [0, 0], low = false, fine = null, grid = [1, 1, 0, 0], place = {}, mapped = [1, 0, 0, 1, 0, 0, 1] } = {}) { // kind: how fluted the steeps are, how much steeper snow holds before rock shows
  LOOK.tRelief.value = relief();
  const lights = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  return new THREE.ShaderMaterial({
    uniforms: { ...lights, ...LOOK, tMap: { value: map }, uMap: { value: new THREE.Vector3(...mapAt) }, uFace: { value: new THREE.Vector4(...face) }, uKind: { value: new THREE.Vector2(...kind) }, uTurn: { value: new THREE.Vector4(...mapped.slice(0, 4)) }, uShift: { value: new THREE.Vector3(...mapped.slice(4)) }, tFine: { value: fine }, uGrid: { value: new THREE.Vector4(...grid) }, uSeaK: { value: place.city ? 0 : place.sea ?? 1 }, uCity: { value: Array.from({ length: 6 }, (_, i) => { const c = place.cityAt || [], q0 = typeof c[0] === 'number' ? (i ? null : c) : c[i], q = Array.isArray(q0) ? { x: q0[0], z: q0[1], r: q0[2], dense: q0[3] } : q0; return new THREE.Vector4(q?.x || 0, q?.z || 0, q ? q.r : 0, q ? (q.dense ?? 1) : 0); }) }, uStone: { value: new THREE.Vector3(...(place.stone || [1, 1, 1])) }, uVale: { value: new THREE.Vector4(place.city ? 5 : place.vale || 0, place.city ? place.water ?? place.floor ?? -1e5 : place.floor ?? -1e5, place.wood ?? 60, place.flute || 0) }, uAxis: { value: new THREE.Vector3(...(place.axis || [0, 0, 0]).slice(0, 3)) }, uTown: { value: new THREE.Vector3((place.axis?.[0] || 0) - 250, (place.axis?.[1] || 0) + 120, 620) } }, vertexShader: VERT, fragmentShader: FRAG, lights: true,
    alphaToCoverage: tree && !low, defines: { TAPS: low ? 4 : 13, ROCK0: low ? 1 : 0, COS_T: Math.cos(TURN).toFixed(6), SIN_T: Math.sin(TURN).toFixed(6), ...(low && { LOW: 1 }), ...(tree && { TREE: 1 }), ...(outer && { OUTER: 1 }) }, side: tree ? THREE.DoubleSide : THREE.FrontSide,
  });
}
