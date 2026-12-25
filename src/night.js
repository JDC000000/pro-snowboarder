// The park after dark: where the floodlights stand, the light they throw on the snow, on things and on snow in the air, and the glow round every lamp.
// Nothing here is drawn or worked out by day: uNight is 0 unless the mood turns the lamps on.
import * as THREE from 'three';
import { LOOK, AIR_GLSL } from './shade.js';

export const LAMPS = 10, WARM = new THREE.Color(1.0, 0.60, 0.25);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Shared by everything that can be lit by them: where each lamp is and how strong (w), which way it looks, and whether they are on.
export const BULB = { uBulbAt: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, 1e5, 0, 0)) }, uBulbTo: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3(0, -1, 0)) }, uNight: { value: 0 } };
const REACH = 40, spot = (c) => soft(0.12, 0.80, c), fall = (d) => 1 / (0.35 + (d / REACH) ** 2 * (1 + d / 95)); // the same two lines are in the shader below
export const BULB_GLSL = `uniform vec4 uBulbAt[${LAMPS}]; uniform vec3 uBulbTo[${LAMPS}]; uniform float uNight;
  vec3 bulbs(vec3 p) { vec3 s = vec3(0.0); if (uNight < 0.01) return s; for (int i = 0; i < ${LAMPS}; i++) { vec3 L = uBulbAt[i].xyz - p; float d = length(L); L /= d; s += L * (uBulbAt[i].w * smoothstep(0.12, 0.80, dot(-L, uBulbTo[i])) / (0.35 + d * d / ${(REACH * REACH).toFixed(1)} * (1.0 + d / 95.0))); } return s * uNight; } // which way the light comes from, as long as it is strong
`;
export const isNight = () => soft(0.6, 1, LOOK.uLamp.value);

// Towers beside the jumps, and on the other side beside the rails, each looking at what it is there for.
export function lampPlan(t) {
  if (t.mountain?.kind !== 'park') return []; const out = [], clear = (x, z) => (t.rails ?? []).every((r) => r.pts.every((p) => Math.hypot(p[0] - x, p[2] - z) > 7)) && !(t.hitTree?.(x, t.height(x, z) + 1, z, 1.5));
  const put = (x, z, tx, tz, h = 14) => { if (out.length >= LAMPS) return; for (const e of [0, 3, -3, 6, -6]) if (clear(x + e, z)) { x += e; break; } const y = t.height(x, z), to = new THREE.Vector3(tx, t.height(tx, tz) + 1, tz), at = new THREE.Vector3(x, y + h, z); out.push({ x, y, z, h, at, to: to.sub(at).normalize(), yaw: Math.atan2(tx - x, tz - z) }); };
  put(-36, 46, 0, 52); for (const f of t.features) if (/lip|hip|quarter/.test(f.type)) put(f.x + 27, f.z + 7, f.x - 3, f.z + 3); // low enough to rake across the landing
  const jibs = (t.rails ?? []).map((r) => r.pts[r.pts.length >> 1]).filter((p) => p[0] < 8).sort((a, b) => a[2] - b[2]), zs = []; for (const p of jibs) { const q = zs.at(-1); if (q && p[2] - q.z0 < 90) { q.z1 = p[2]; } else zs.push({ z0: p[2], z1: p[2], x: p[0] }); }
  for (const q of zs.filter((q) => out.every((o) => o.x > 0 || Math.abs(o.z - (q.z0 + q.z1) / 2) > 60)).sort((a, b) => (b.z1 - b.z0) - (a.z1 - a.z0))) put(Math.min(-34, q.x - 14), (q.z0 + q.z1) / 2, q.x + 3, (q.z0 + q.z1) / 2 + 2);
  return out;
}
export function lampAt(plan, x, y, z, out) { // the same sum as in the shader, for the light on the rider
  out.set(0, 0, 0); for (const q of plan) { const dx = q.at.x - x, dy = q.at.y - y, dz = q.at.z - z, d = Math.hypot(dx, dy, dz) || 1, k = spot(-(dx * q.to.x + dy * q.to.y + dz * q.to.z) / d) * fall(d) / d; out.x += dx * k; out.y += dy * k; out.z += dz * k; } return out;
}

// glints: { p, size, col, beam: { dir, len, wide } }, one for every lamp anywhere on the hill.
export function makeNight(t, plan, glints, { low = false } = {}) {
  const group = new THREE.Group(), add = (g, m, order) => { const q = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; q.frustumCulled = false; q.renderOrder = order; group.add(q); return q; };
  BULB.uBulbAt.value.forEach((v, i) => { const q = plan[i]; if (q) { v.set(q.at.x, q.at.y, q.at.z, 1); BULB.uBulbTo.value[i].copy(q.to); } else v.set(0, 1e5, 0, 0); });
  let sun = null; if (plan.length) { // the snow, on the very triangles it is drawn with, so the light lies flat on it. What rises in between throws a shadow
    const nx = t.nx, nz = t.nz, E = new Float32Array(nx * nz), v = new THREE.Vector3(), P = [], A = [], I = [], id = new Int32Array(nx * nz).fill(-1);
    for (const q of plan) { const R = 92, i0 = Math.max(0, Math.floor((q.x - R - t.x0) / t.cell)), i1 = Math.min(nx - 1, Math.ceil((q.x + R - t.x0) / t.cell)), j0 = Math.max(0, Math.floor((q.z - R) / t.cell)), j1 = Math.min(nz - 1, Math.ceil((q.z + R) / t.cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i, x = t.x0 + i * t.cell, z = j * t.cell, y = t.h[k]; v.copy(q.at); v.x -= x; v.y -= y; v.z -= z; const d = v.length(); if (d > R) continue; v.multiplyScalar(1 / d); const n = t.normals, c = v.x * n[k * 3] + v.y * n[k * 3 + 1] + v.z * n[k * 3 + 2]; let e = Math.max(0, c * 0.80 + 0.17) * spot(-v.dot(q.to)) * fall(d) * soft(R, R * 0.7, d); if (e < 0.004) continue;
        let open = 1; for (let u = 0.08; u < 0.9; u += 0.10) open = Math.min(open, clamp((y + 0.5 + v.y * d * u - t.height(x + v.x * d * u, z + v.z * d * u)) / 0.9)); E[k] += e * (0.12 + 0.88 * open); } }
    const at = (k) => { if (id[k] < 0) { id[k] = P.length / 3; P.push(t.x0 + (k % nx) * t.cell, t.h[k], Math.floor(k / nx) * t.cell); A.push(E[k]); } return id[k]; };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; if (Math.max(E[a], E[a + 1], E[a + nx], E[a + nx + 1]) > (low ? 0.05 : 0.012)) I.push(at(a), at(a + nx), at(a + 1), at(a + 1), at(a + nx), at(a + nx + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
    add(g, new THREE.ShaderMaterial({ uniforms: { ...LOOK, ...BULB, uWarm: { value: WARM }, uEdge: { value: low ? 0.05 : 0.012 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, // it multiplies what is there, so ruts, corduroy and shadows stay in it
      vertexShader: 'attribute float aE; varying float vE; varying vec3 vW; void main(){ vE = aE; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${AIR_GLSL} varying float vE; varying vec3 vW; uniform float uNight, uEdge; uniform vec3 uWarm; void main(){ float l = distance(vW, cameraPosition), e = max(vE - uEdge, 0.0) * uNight * exp(-l * (uAir.x + uAir.y) * 1.2); e *= 0.94 + 0.12 * vn(vW.xz * 0.35); vec3 warm = uWarm * vec3(5.0, 4.9, 4.3); float glit = step(0.9965, h21(floor(vW.xz * 38.0))) * smoothstep(26.0, 5.0, l); gl_FragColor = vec4(warm * e * (1.0 + glit * 5.0), 1.0); }` }), 1);
    sun = new THREE.PointLight(WARM.clone(), 0, 70, 0); group.add(sun);
  }
  if (glints.length) { const P = [], D = [], Q = [], S = [], C = [], I = []; // halos turned to the lens, and beams turned round their own length
    const quad = (q, dir, w0, w1, k) => { const o = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(q.p.x, q.p.y, q.p.z); D.push(dir.x, dir.y, dir.z); Q.push(a, b, k); S.push(w0, w1); C.push(q.col.r, q.col.g, q.col.b); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (const q of glints) { quad(q, q.dir ?? new THREE.Vector3(0, 0, 0), q.size, q.dir ? 1 : 0, 0); if (q.beam) quad(q, q.beam.dir.clone().multiplyScalar(q.beam.len), q.size * 0.42, q.beam.wide, 1); }
    const g = new THREE.BufferGeometry(), a = (n, d, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, s)); a('position', P, 3); a('aDir', D, 3); a('aQ', Q, 3); a('aS', S, 2); a('aCol', C, 3); g.setIndex(I);
    add(g, new THREE.ShaderMaterial({ uniforms: { ...LOOK, ...BULB }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aDir, aQ, aCol; attribute vec2 aS; varying vec3 vQ, vC, vW; varying float vK, vWide; void main(){ vQ = aQ; vC = aCol; vec3 p = position, see = cameraPosition - position; float d = length(see); see /= d;
        if (aQ.z < 0.5) { vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), see)), u = cross(see, r); float s = aS.x * (1.0 + 0.010 * d); p += (r * aQ.x + u * aQ.y) * s + see * min(1.2, d * 0.5); vK = smoothstep(1.0, 5.0, d) * (aS.y > 0.5 ? 0.30 + 0.70 * smoothstep(-0.35, 0.6, dot(aDir, see)) : 1.0); vWide = 1.0; }
        else { float u = aQ.y * 0.5 + 0.5, L = length(aDir), w = mix(aS.x, aS.y, u); vec3 ax = aDir / L, mid = position + ax * L * 0.4, to = normalize(cameraPosition - mid), x = cross(ax, to); float side = length(x); x /= max(side, 0.001); p += aDir * u + x * aQ.x * w; vK = smoothstep(0.25, 0.75, side) * smoothstep(4.0, 22.0, distance(cameraPosition, p)); vWide = w; }
        vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `${AIR_GLSL} varying vec3 vQ, vC, vW; varying float vK, vWide; uniform float uNight; void main(){ float a; if (vQ.z < 0.5) { float r = length(vQ.xy); if (r > 1.0) discard; float e = 1.0 - r; a = e * e * e * 0.34 + pow(e, 9.0) * 1.7; a += 0.022 * smoothstep(0.09, 0.0, abs(r - 0.52)) * e; } // a hot heart, a wide soft bloom, the faint ring cold air puts round a lamp
        else { float u = vQ.y * 0.5 + 0.5, x = abs(vQ.x), n = vn(vec2(vW.x + vW.z, vW.y) * 0.28 + vec2(uTime * 0.25, uTime * 0.40)) * 0.6 + vn(vec2(vW.x - vW.z, vW.y) * 0.9 + vec2(-uTime * 0.3, uTime * 0.9)) * 0.4; a = 0.060 * exp(-x * x * 3.2) * smoothstep(1.0, 0.45, x) * pow(1.0 - u, 1.3) / (0.45 + u) * 1.5 * smoothstep(0.0, 0.03, u) * (0.45 + 1.1 * n);
          vec2 q = vec2((vW.x + vW.z) * 3.1, vW.y * 3.1 + uTime * 2.6) + vec2(sin(uTime * 0.7 + vW.y) * 0.4, 0.0), c = floor(q); float h = h21(c), fl = length(fract(q) - 0.5 - (vec2(h, fract(h * 37.0)) - 0.5) * 0.6); a += step(0.86, h) * smoothstep(0.13, 0.02, fl) * 0.30 * exp(-x * x * 4.0) * pow(1.0 - u, 1.5) * smoothstep(70.0, 20.0, distance(vW, cameraPosition)); } // snow drifting through the light
        gl_FragColor = vec4(vC * a * vK * uNight * exp(-distance(vW, cameraPosition) * uAir.x * 0.8), 1.0); }` }), 6);
  }
  const v = new THREE.Vector3();
  return { group, sun, update(who) { const on = BULB.uNight.value = isNight(); for (const q of group.children) if (q.isMesh) q.visible = on > 0.01; if (sun) { lampAt(plan, who.x, who.y + 1, who.z, v); const k = v.length(); sun.intensity = on * k * 6.5; if (k > 1e-4) v.multiplyScalar(1 / k); else v.set(0, 1, 0); sun.position.set(who.x + v.x * 20, who.y + 1 + v.y * 20, who.z + v.z * 20); } } };
}
