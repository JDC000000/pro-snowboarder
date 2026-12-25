// Moving snow. Worked out from the recording alone, so any moment looks the same live, replayed or slowed down.
import * as THREE from 'three';
import { hash01 } from './rng.js';
import { F, RATE } from './recorder.js';
import { LOOK, AIR_GLSL } from './shade.js';
import { wisp } from './slab.js'; import { BULB, BULB_GLSL } from './night.js'; import { GROUND } from './rider.js';

const LIFE = 1.7, SLOUGH = 3.4, MIST = 5.5; // seconds: thrown snow, snow running downhill, the haze that stays hanging
export function makeSpray(scene, terrain, { max = 5200 } = {}) {
  GROUND.height = (x, z) => terrain.height(x, z); // the rider's legs look for the landing on this hill
  const slough = Math.round(max * 0.22), mist = Math.round(max * 0.10), total = max + slough + mist, pos = new Float32Array(total * 3), look = new Float32Array(total * 4), geo = new THREE.BufferGeometry(), n3 = [0, 1, 0];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...LOOK, uPx: { value: 800 }, uSunK: { value: 1 }, tWis: { value: wisp() }, ...BULB }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `${BULB_GLSL} varying vec3 vB; attribute vec4 aLook; varying float vA; varying float vOld; varying vec3 vPos; varying vec2 vS; varying float vGrain; uniform float uPx, uGrow; uniform vec3 uWho; // aLook: size, strength, seed, kind (0 crystal, 1 fresh puff to 2 worn out)
      void main(){ vec4 m = viewMatrix * vec4(position, 1.0); vPos = position; vB = bulbs(position); vS = vec2(aLook.z, aLook.z * 7.31); vGrain = 1.0 - min(1.0, aLook.w); vOld = clamp(aLook.w - 1.0, 0.0, 1.0); gl_Position = projectionMatrix * m; float s = aLook.x * uPx * projectionMatrix[1][1] / max(-m.z, 0.2);
      gl_PointSize = clamp(s, 1.2, 460.0); vA = aLook.y * (aLook.w < 0.5 ? smoothstep(uPx * 0.030, uPx * 0.010, s) : 1.0) * min(1.0, s / 1.2) * smoothstep(0.25 * aLook.x, 0.4 + 1.6 * aLook.x, -m.z); if (aLook.w > 0.5) { vec3 to = uWho - cameraPosition, me = position - cameraPosition; float far = length(to), along = dot(me, to) / far; vA *= 1.0 - mix(0.90, 0.985, uGrow) * smoothstep(far + 2.0, far - 0.2, along) * smoothstep(1.55, 0.75, length(me - to / far * along) / (1.0 + 0.75 * aLook.x)); vA *= 1.0 - uGrow * 0.35 * smoothstep(3.5, 1.2, distance(position, uWho)); } } // the powder thins where it would hide the rider: more so while riding than in films`,
    fragmentShader: `${AIR_GLSL} uniform sampler2D tWis; varying float vA; varying float vOld; varying vec3 vPos; varying vec2 vS; varying float vGrain; varying vec3 vB; uniform float uSunK;
      void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; vec3 V = normalize(vPos - cameraPosition); float a, thick, crease = 1.0;
      vec2 bump = vec2(0.0); if (vGrain > 0.5) { a = (1.0 - r) * (1.0 - r) * vA * (0.35 + 0.65 * step(0.55, fract(vS.x * 37.7))); thick = 0.15; }
      else { vec2 p = q * 0.21 + vS * 3.7; vec4 w = texture2D(tWis, p), y = texture2D(tWis, p.yx * 3.7 + 0.3); float d = w.z * 0.62 + y.z * 0.38; bump = (w.xy - 0.5) * 1.2 + (y.xy - 0.5) * 1.0; a = smoothstep(0.0, 0.85, (1.0 - r) * mix(1.25, 0.95, vOld) - (1.0 - d) * mix(0.75, 1.15, vOld)) * vA; thick = d * a; crease = smoothstep(0.22, 0.72, d); } // lumpy while fresh, torn into threads as it ages
      if (a < 0.003) discard; vec3 rgt = normalize(cross(V, vec3(0.0, 1.0, 0.0))), up = cross(rgt, V), N = normalize(rgt * (q.x + bump.x) - up * (q.y + bump.y) - V * sqrt(max(0.0, 1.0 - r)));
      float mu = dot(V, uSunDir), low1 = smoothstep(1.1, 0.5, uSunCol.b / max(uSunCol.r, 0.01)), through = 0.40 + 3.4 * pow(max(mu, 0.0), 7.0) + 0.9 * pow(max(mu, 0.0), 2.0); vec3 gold = mix(vec3(1.0), vec3(1.16, 0.96, 0.66), low1 * smoothstep(0.1, 0.8, mu) * (1.0 - 0.4 * thick)); // snow in the air glows when the sun is behind it
      vec3 c = vec3(0.93, 0.95, 0.97) * (skylight(N) * (vGrain > 0.5 ? 0.95 : 0.86 + 0.24 * crease) + gold * uSunCol * uSunK * (vGrain > 0.5 ? 1.0 : 0.70 + 0.55 * crease * crease) * (0.52 * clamp(dot(N, uSunDir) * 0.6 + 0.4, 0.0, 1.0) + 0.44 * through * mix(1.15, 0.50, thick)));
      float lamp = length(vB); if (lamp > 0.001) { float f = max(dot(V, vB) / lamp, 0.0); c += vec3(1.0, 0.70, 0.40) * (max(dot(N, vB), 0.0) * 0.7 + lamp * (0.35 + 2.2 * f * f * f * f)) * 1.1; } // floodlight shines through it even more than the sun does
      gl_FragColor = vec4(air(c * (vGrain > 0.5 ? 1.05 + 1.9 * step(0.72, fract(vS.x * 91.7 + uTime * 3.1)) : 1.0), vPos, cameraPosition) * a, a); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  // A grain is thrown once and then only falls, so what it was thrown with is worked out once and kept: place, speed, throw, size, strength. mark and mark2 are the piece of tape it came from; when the tape is cut and ridden again they no longer fit and the grain is made anew.
  const W = 20, C = new Float32Array(max * W), key = new Int32Array(max).fill(-1), own = (k, n) => hash01(k * 5 + n), lot = (k, c, n, w) => hash01(c * 5 + n + 9e5) * w + own(k, n) * (1 - w), ph = geo.attributes.position, lh = geo.attributes.aLook; let owner = null, out = 0;
  let deep = 0.7; const rate = max / LIFE, rateS = slough / SLOUGH, rateM = mist / MIST, wild = terrain.mountain?.kind === 'alaska' ? 1 : 0;
  function put(x, y, z, size, a, seed, kind) { const p = out * 3, l = out * 4; pos[p] = x; pos[p + 1] = y; pos[p + 2] = z; look[l] = size; look[l + 1] = a; look[l + 2] = seed; look[l + 3] = kind; out++; }
  function born(d, o, s, k, w, lush) { // [w]: 0 nothing here, 1 grain, 2 puff
    C[w] = 0; C[w + 18] = d[o + 1]; C[w + 19] = d[o + 8]; const mode = d[o + 11]; if (mode === 1) return; const rail = mode === 4, plush = 0.45 + 0.79 * deep; // 1 at the depth the game was tuned on
    const back = Math.max(0, s - 10) * F, touched = d[back + 11] === 1, sp = d[o + 17], slide = Math.abs(mode === 2 ? 0.9 : d[o + 19]), load = Math.abs(d[o + 12]);
    let amt = touched ? 1 : Math.min(1, Math.max(slide * 1.0, d[o + 16] * 0.8, load * 0.85) * sp / 11 + sp * (0.020 + 0.016 * lush)); if (sp < 1.5) amt = 0; if (rail) amt = sp > 3 ? 0.11 : 0; else amt *= Math.min(1.1, plush);
    if (own(k, 1) > (mode === 2 ? amt * (d[o + 19] > 1.1 ? 0.22 : d[o + 19] > 0.35 ? 0.55 : 0.85) : amt)) return;
    // snow leaves the edge in handfuls: a dozen grains share most of one throw, so the fan has ribs and gaps
    const c = Math.floor(k / 12), r1 = lot(k, c, 2, 0.62), r2 = lot(k, c, 3, 0.55), r3 = lot(k, c, 4, 0.4), r4 = own(k, 5), e1 = own(k, 2), e2 = own(k, 3);
    let hit = 0; if (touched) { terrain.normal(d[o + 1], d[o + 3], n3); hit = Math.min(1, Math.max(0, -(d[back + 8] * n3[0] + d[back + 9] * n3[1] + d[back + 10] * n3[2]) - 2) / 7); } // how deep the landing goes in
    const vx = d[o + 8], vz = d[o + 10], h = Math.sqrt(vx * vx + vz * vz) || 1, lx = vz / h, lz = -vx / h; // l: left of travel
    const loose = touched || mode === 2 || (slide < 0.25 && load < 0.12), side = loose ? (r3 * 2 - 1) * (0.45 + 0.55 * r4) : slide > 0.3 ? -Math.sign(d[o + 19]) : -Math.sign(d[o + 12]), fell = mode === 2, puff = !rail && r4 > (fell ? 0.28 : 0.46) + 0.25 * (0.7 - deep) - 0.16 * lush; // off the loaded edge, away from the turn
    const force = (rail ? 0.10 : 1) * plush * (touched ? 0.46 + 0.34 * hit : 0.16 + 0.10 * lush + 0.42 * Math.max(slide, load * 0.75)) * Math.min(sp, 22), climb = touched ? 0.35 + 0.95 * r2 : 0.16 + 0.88 * r2 * r2, power = force * (0.30 + 0.62 * r1 + 0.30 * r4 * r1) * (puff ? 0.82 : 1), thrown = -side * power * Math.cos(climb) * (fell ? 1.7 : 1), along = (e2 - 0.75) * 1.4; // a fan, flat and fast at the bottom, tall and thin at the top
    C[w] = puff ? 2 : 1; C[w + 1] = d[o + 1] + vx / h * along + (e1 - 0.5) * 0.25; C[w + 2] = d[o + 2] + 0.05; C[w + 3] = d[o + 3] + vz / h * along + (e2 - 0.5) * 0.25; C[w + 4] = vx; C[w + 5] = d[o + 9]; C[w + 6] = vz; C[w + 7] = lx * thrown; C[w + 8] = lz * thrown; C[w + 9] = power * Math.sin(climb) * (touched ? 1.0 : fell ? 1.7 : 0.92) + (rail ? 0.9 : 0.5);
    C[w + 10] = (touched ? 0.42 + 0.50 * hit * r1 : 0.26) + 0.26 * r3; // a deep landing throws it forward too: a face shot
    C[w + 11] = puff ? 0.20 + 0.22 * e1 : 0.007 + 0.020 * e1 * e1 * e1 + (e2 > 0.97 ? 0.012 : 0); C[w + 12] = puff ? (0.35 + 0.85 * e2) * (0.45 + (touched ? Math.min(force * 0.15, 1.3) : force * 0.115)) * (1 + (touched ? 0.15 : 0.55) * lush) * (fell ? 1.8 : 1) : 0; // a fall ploughs up a plume to both sides
    C[w + 13] = puff ? (touched ? 0.62 : 1) * Math.min(1, 0.14 + 0.14 * lush + force * 0.115) * (fell ? 1.9 : 1.3) * (1.12 - 0.72 * r1 * (0.4 + 0.6 * r2)) : 0.95; C[w + 14] = r2 + r3 + e1;
  }
  return {
    points: pts, deep(v) { v = Math.max(0, Math.min(1, v)); if (v !== deep) key.fill(-1); deep = v; }, // 0 a hard piste, 1 snow to the knee
    update(rec, t, px, sun) {
      mat.uniforms.uPx.value = px * 0.5; mat.uniforms.uSunK.value = sun; const d = rec.data, n = rec.count; out = 0; const lush = Math.max(0, Math.min(1, (deep - 0.72) / 0.28)); if (owner !== d) { owner = d; key.fill(-1); } // lush: 1 in snow to the thigh
      if (n > 2) {
        const t0 = d[0], newest = Math.floor((t - t0) * rate);
        for (let i = 0; i < max; i++) {
          const k = newest - i; if (k < 0) break; const j = k % max, w = j * W, tk = k / rate, s = Math.min(n - 1, Math.floor(tk * RATE)), o = s * F; if (key[j] !== k || C[w + 18] !== d[o + 1] || C[w + 19] !== d[o + 8]) { born(d, o, s, k, w, lush); key[j] = k; }
          const kind = C[w]; if (kind === 0) continue; const puff = kind === 2, age = t - t0 - tk, q = age / LIFE, drag = 1 / (1 + (puff ? 2.1 : 0.75) * age), kv = C[w + 10] * age * (puff ? 1 / (1 + 0.9 * age) : drag), go = age * drag;
          const x = C[w + 1] + C[w + 4] * kv + C[w + 7] * go, z = C[w + 3] + C[w + 6] * kv + C[w + 8] * go, size = puff ? C[w + 11] + (1 - Math.exp(-age * 2.3)) * C[w + 12] : C[w + 11]; let y = C[w + 2] + C[w + 5] * kv + C[w + 9] * go - (puff ? 0.75 : 4.1) * age * age * (puff ? drag * 1.6 : 1); const floor = terrain.height(x, z) + size * 0.34; if (y < floor) { if (!puff && age > 0.3) continue; y = floor; }
          put(x, y, z, size, puff ? C[w + 13] * Math.min(1, 0.25 + age * 16) * (1 - q) * Math.exp(-2.1 * q) : 0.95 * (1 - q * q), C[w + 14], puff ? 1 + Math.min(1, q * 1.7) : 0);
        }
        // slough: loose snow that lets go around the rider on the steeps and runs down the hill beside them
        const first = Math.floor((t - d[0]) * rateS);
        for (let i = 0; i < slough; i++) {
          const k = first - i; if (k < 0) break; const tk = k / rateS, age = t - d[0] - tk, s = Math.min(n - 1, Math.floor(tk * RATE)), o = s * F; if (d[o + 11] === 1 || d[o + 11] === 4 || d[o + 17] < 7) continue;
          terrain.normal(d[o + 1], d[o + 3], n3); const steep = Math.max(0, 1 - n3[1] - 0.17 + 0.06 * wild) * (9 + 5 * wild), work = 0.35 + Math.abs(d[o + 12]) + Math.abs(d[o + 19]), r0 = hash01(k * 7 + 901); if (r0 > steep * work) continue;
          const r1 = hash01(k * 7 + 902), r2 = hash01(k * 7 + 903), r3 = hash01(k * 7 + 904), m = Math.sqrt(n3[0] * n3[0] + n3[2] * n3[2]) || 1, fx = n3[0] / m, fz = n3[2] / m, run = (d[o + 17] * 0.62 * (0.7 + 0.5 * r1)) * age + 1.2 * age * age, off = (r2 - 0.5) * (2.4 + age * 3.2), x = d[o + 1] + fx * run + fz * off, z = d[o + 3] + fz * run - fx * off, size = 0.5 + age * 0.75 + r3 * 0.6;
          put(x, terrain.height(x, z) + size * 0.30, z, size, (0.34 + 0.16 * wild) * Math.min(1, age * 3) * Math.pow(1 - age / SLOUGH, 1.5), r1 + r3, 1.8);
        }
        // haze: the finest of it stays up behind the rider, drifts across the hill and thins away
        if (lush > 0) { const now = Math.floor((t - d[0]) * rateM); for (let i = 0; i < mist; i++) { const k = now - i; if (k < 0) break; const tk = k / rateM, age = t - d[0] - tk, s = Math.min(n - 1, Math.floor(tk * RATE)), o = s * F, sp = d[o + 17]; if (d[o + 11] === 1 || d[o + 11] === 4 || sp < 6) continue;
          const r1 = hash01(k * 11 + 1701), r2 = hash01(k * 11 + 1702), r3 = hash01(k * 11 + 1703), q = age / MIST, work = Math.min(1, 0.35 + 0.8 * Math.abs(d[o + 12]) + 0.8 * Math.abs(d[o + 19]) + sp * 0.012), h = Math.sqrt(d[o + 8] * d[o + 8] + d[o + 10] * d[o + 10]) || 1, side = (r1 - 0.5) * (1.2 + age * 0.9), puffed = 1 - Math.exp(-age * 0.8), x = d[o + 1] + d[o + 10] / h * side + (0.55 + 0.5 * r2) * age + d[o + 8] * 0.10 * puffed, z = d[o + 3] - d[o + 8] / h * side + (0.10 + 0.4 * r3) * age + d[o + 10] * 0.10 * puffed, size = 0.7 + r3 * 0.5 + puffed * (1.2 + 1.3 * r2);
          put(x, terrain.height(x, z) + size * 0.32 + (0.25 + 1.0 * r2) * puffed, z, size, lush * work * 0.115 * Math.min(1, age * 2.2) * (1 - q) ** 1.4, r1 * 3 + r2, 1.45 + 0.5 * q); } }
      }
      geo.setDrawRange(0, out); if (out) { ph.clearUpdateRanges(); ph.addUpdateRange(0, out * 3); lh.clearUpdateRanges(); lh.addUpdateRange(0, out * 4); ph.needsUpdate = lh.needsUpdate = true; } // only what is drawn is sent
    },
  };
}

// The trench a board leaves in deep snow: a strip with its own cross-section, lit like the snow around it.
export function makeTrack(scene, terrain) {
  const X = [-2.7, -1.9, -1.42, -1.04, -0.72, 0.72, 1.04, 1.42, 1.9, 2.7], Y = [0, 0.045, 0.06, 0.02, -0.02, -0.02, 0.02, 0.06, 0.045, 0], NS = [0, -0.42, 0.05, 1.10, 0.35, -0.35, -1.10, -0.05, 0.42, 0], DARK = [0, 0, 0.12, 0.62, 0.72, 0.72, 0.62, 0.12, 0, 0], M = X.length;
  const MAX = 300 * 30, pos = new Float32Array(MAX * M * 3), nor = new Float32Array(MAX * M * 3), ed = new Float32Array(MAX * M * 3), fl = new Float32Array(MAX * M * 3), idx = new Uint32Array((MAX - 1) * (M - 1) * 6), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aEdge', new THREE.BufferAttribute(ed, 3)); geo.setAttribute('aFlat', new THREE.BufferAttribute(fl, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const uSunK = { value: 1 }, uCut = { value: 1 }, off = (m) => m === 1 || m === 4, mat = new THREE.ShaderMaterial({
    uniforms: { ...LOOK, uSunK, uCut }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, // it only shades the snow that is already there, so shadows, sparkle and haze carry straight through it
    vertexShader: 'attribute vec3 aEdge; attribute vec3 aFlat; centroid varying vec3 vFlat; centroid varying vec3 vE; centroid varying vec3 vPos; centroid varying vec3 vN; void main(){ vE = aEdge; vFlat = aFlat; vPos = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${AIR_GLSL} centroid varying vec3 vFlat; centroid varying vec3 vE; centroid varying vec3 vPos; centroid varying vec3 vN; uniform float uSunK, uCut; uniform vec3 uWho; uniform sampler2D tSnow1, tRelief; void main(){ float e = abs(vE.x), dist = distance(vPos, cameraPosition), a = smoothstep(2.6, 1.1, e + (vn(vPos.xz * 6.0) - 0.5) * 0.9 + (vn(vPos.xz * 21.0) - 0.5) * 0.5) * uCut * smoothstep(0.0, 0.9, vE.y) * smoothstep(0.10, 1.15, length(vPos.xz - uWho.xz) + (vn(vPos.xz * 4.0) - 0.5) * 0.5) * exp(-dist * 0.0035);
      vec4 b = texture2D(tRelief, vPos.xz / 1.3); b.xy = b.xy * 2.0 - 1.0; vec3 N = normalize(vN + vec3(b.x, 0.0, b.y) * 0.75); float raw = dot(N, uSunDir), flat0 = dot(normalize(vFlat), uSunDir), ao = mix(1.0, 0.74, vE.z) * (0.80 + 0.4 * b.a), hid = 1.0 - 0.50 * vE.z * smoothstep(0.75, 0.1, uSunDir.y);
      vec3 off = vec3(0.14, 0.09, 0.05), c = skylight(N) * ao + uSunCol * uSunK * hid * clamp((vec3(raw) + off) / 1.1, 0.0, 1.0), was = skylight(normalize(vFlat)) + uSunCol * uSunK * clamp((vec3(flat0) + off) / 1.1, 0.0, 1.0); vec3 k = mix(vec3(1.0), clamp(c / max(was, 1e-3), 0.42, 1.25), clamp(a, 0.0, 1.0)); if (!(k.r > 0.0 && k.g > 0.0 && k.b > 0.0) || !(dist < 1e5)) k = vec3(1.0); gl_FragColor = vec4(k, 1.0); }` /* seen edge on, a strip can work out to not a number: a black dot */,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh); const upto = new Uint32Array(MAX), stamp = new Float32Array(MAX), mark = new Float32Array(MAX), n3 = [0, 1, 0]; let done = 0, ni = 0, plush = 1, owner = null, seen = 0, lastT = 0, lastX = 0;
  return {
    mesh, sun: uSunK, deep(v) { const k = 0.35 + 0.93 * Math.max(0, Math.min(1, v)); LOOK.uDeep.value = Math.max(0, Math.min(1, v)); if (k !== plush) { plush = k; done = 0; ni = 0; } uCut.value = Math.min(1, 0.4 + 0.86 * v); },
    update(rec, t) {
      const d = rec.data; if (owner !== rec) { owner = rec; done = 0; ni = 0; }
      else if (rec.count < seen || (seen && (d[(seen - 1) * F] !== lastT || d[(seen - 1) * F + 1] !== lastX))) { let keep = Math.min(done, Math.floor(rec.count / 2)); while (keep > 0 && (stamp[keep - 1] !== d[(keep - 1) * 2 * F] || mark[keep - 1] !== d[(keep - 1) * 2 * F + 1])) keep--; done = keep; ni = keep ? upto[keep - 1] : 0; } // the tape was wound back and cut: rebuild from the last piece that is still the same
      seen = rec.count; lastT = seen ? d[(seen - 1) * F] : 0; lastX = seen ? d[(seen - 1) * F + 1] : 0; const have = Math.min(MAX, Math.floor(rec.count / 2)), p0 = done, i0 = ni;
      for (; done < have; done++) {
        const o = done * 2 * F, vx = d[o + 8], vz = d[o + 10], h = Math.hypot(vx, vz) || 1, lx = vz / h, lz = -vx / h, w = 0.16 + 0.34 * Math.abs(d[o + 11] === 2 ? 0.25 : d[o + 19]) + 0.10 * d[o + 16] + 0.05 * Math.abs(d[o + 12]), on = off(d[o + 11]) ? 0 : 1, lean = d[o + 12];
        let deepness = on; for (let e = 1; on && e <= 7; e++) { const q = o - e * 2 * F; if (q < 0 || off(d[q + 11])) { deepness = (e - 1) / 7; break; } } // a landing sinks in over a metre or two, it does not start with a square edge
        for (let s = 0; s < M; s++) {
          const x = d[o + 1] + lx * w * X[s], z = d[o + 3] + lz * w * X[s], k = (done * M + s) * 3, berm = 1 + Math.max(-0.7, Math.min(1.6, lean * Math.sign(X[s]) * 1.7)); terrain.normal(x, z, n3);
          pos[k] = x; pos[k + 1] = terrain.height(x, z) + 0.035 + Y[s] * berm * plush; pos[k + 2] = z; const q = NS[s] * 0.8; nor[k] = n3[0] + lx * q; nor[k + 1] = n3[1]; nor[k + 2] = n3[2] + lz * q; fl[k] = n3[0]; fl[k + 1] = n3[1]; fl[k + 2] = n3[2]; ed[k] = X[s]; ed[k + 1] = deepness; ed[k + 2] = DARK[s];
        }
        const jump = done && Math.hypot(d[o + 1] - d[o + 1 - 2 * F], d[o + 3] - d[o + 3 - 2 * F]) > 4; if (done && on && !jump && !off(d[o + 11 - 2 * F])) for (let s = 0; s < M - 1; s++) { const a = done * M + s, b = a - M; idx[ni++] = b; idx[ni++] = a; idx[ni++] = b + 1; idx[ni++] = b + 1; idx[ni++] = a; idx[ni++] = a + 1; }
        upto[done] = ni; stamp[done] = d[o]; mark[done] = d[o + 1];
      }
      if (done !== p0) {
        for (const a of [geo.attributes.position, geo.attributes.normal, geo.attributes.aEdge, geo.attributes.aFlat]) { a.clearUpdateRanges?.(); a.addUpdateRange?.(p0 * M * 3, (done - p0) * M * 3); a.needsUpdate = true; }
        geo.index.clearUpdateRanges?.(); geo.index.addUpdateRange?.(i0, ni - i0); geo.index.needsUpdate = true;
      }
      const at = Math.min(done - 1, Math.max(0, Math.floor((t - d[0]) * 30))); geo.setDrawRange(0, done > 1 ? upto[at] : 0);
    },
  };
}

// The line to follow, for riding only: short chevrons of warm light, all one size, each lying flat on its own piece of slope and running toward the next take-off.
export function makeGuide(scene, terrain) {
  const P = [], N = [], A = [], K = [], jumps = terrain.features.filter((f) => /lip|cliff|hip|crevasse/.test(f.type)).map((f) => f.z), n3 = [0, 1, 0], STEP = 7, a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  for (let z = 14; z < terrain.finishZ + 14; z += STEP) { let near = 1e3; for (const j of jumps) if (j - z > -1) near = Math.min(near, j - z); if (near < 5) continue; const x = terrain.lineX(z), dx = (terrain.lineX(z + 2) - terrain.lineX(z - 2)) / 4; n.set(0, 0, 0); for (const [i, j] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) { terrain.normal(x + i, z + j, n3); n.add(a.set(...n3)); } n.normalize(); // the plane under it, not each bump
    a.set(dx, 0, 1); a.addScaledVector(n, -a.dot(n)).normalize(); b.crossVectors(n, a); let lift = 0; const y = terrain.height(x, z); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = b.x * i * 1.2 + a.x * j, Z = b.z * i * 1.2 + a.z * j; lift = Math.max(lift, terrain.height(x + X, z + Z) - y - (b.y * i * 1.2 + a.y * j)); } if (lift > 0.9) continue;
    P.push(x, y + lift + 0.07, z, near); A.push(a.x, a.y, a.z); K.push(b.x, b.y, b.z); }
  const g = new THREE.InstancedBufferGeometry(), I = (v, k) => new THREE.InstancedBufferAttribute(new Float32Array(v), k); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iAt', I(P, 4)); g.setAttribute('iDown', I(A, 3)); g.setAttribute('iSide', I(K, 3)); g.instanceCount = P.length / 4; const uAt = { value: 0 };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...LOOK, uAt }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 iAt; attribute vec3 iDown, iSide; uniform float uAt, uTime; varying vec2 vQ; varying float vA, vRun; void main(){ vQ = position.xy; float d = distance(cameraPosition, iAt.xyz), ahead = iAt.z - uAt, size = 1.15 + 1.7 * smoothstep(15.0, 100.0, d); vA = smoothstep(4.0, 11.0, ahead) * smoothstep(105.0, 55.0, ahead) * smoothstep(9.0, 15.0, d) * smoothstep(0.30, 0.62, abs(dot(normalize(iAt.xz - cameraPosition.xz), normalize(iDown.xz)))); vRun = pow(0.5 + 0.5 * cos((iAt.z - uTime * 30.0) * 0.1122), 4.0); if (vA < 0.01) size = 0.0; vec3 up = normalize(cross(iDown, iSide)); float down = dot(normalize(cameraPosition - iAt.xyz), up), flatness = max(down, 0.02); vA *= smoothstep(0.025, 0.065, down); float longer = clamp(0.36 / flatness, 1.0, 3.1 / size); vec3 p = iAt.xyz + iSide * position.x * 1.15 * size + iDown * position.y * 0.95 * size * longer + up * 0.26 * (position.y + 1.0) * size; /* drawn long, like paint on a road, so it reads as an arrow from low down; the point is lifted a little toward the eye */ gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying float vA, vRun; uniform float uLamp; void main(){ float x = abs(vQ.x), y = vQ.y + x * 0.95 - 0.30, d = max(abs(y) - 0.21, x - 0.86), w = fwidth(d), a = smoothstep(w, -w, d), spill = exp(-max(d, 0.0) * 9.0) * smoothstep(1.0, 0.8, max(x, abs(vQ.y))); // a crisp bar of light and a little spill on the snow round it
      vec3 warm = mix(vec3(1.30, 0.22, 0.012), vec3(2.5, 0.62, 0.05), vRun); float k = vA * a * (0.80 + 0.20 * vRun); gl_FragColor = vec4(warm * k + vec3(0.60, 0.12, 0.01) * spill * vA * (0.12 + 0.25 * vRun) * (1.0 - a), k); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh); return { mesh, at: uAt };
}
