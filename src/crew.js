// The crew as people: real characters on boards, posed from the tape in the 'chaser' event. They lean from their own path, watch the rider, laugh, reach out, fly off lips, go over in the snow and stand up again.
// Nothing here remembers the last picture, so the film may visit any moment in any order.
import * as THREE from 'three';
import { hash01 } from './rng.js';
import { c01, smooth } from './slabpath.js';
import { huntAt, mateAt, chaserOf, TAPE, G, REACH } from './chase.js';
import { makeDust } from './beasts.js';
import { LOOK, AIR_GLSL } from './shade.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), sin = Math.sin, cos = Math.cos, mix = (a, b, k) => a + (b - a) * k, TAU = 6.28319;
const NAMES = ['crew1', 'crew2', 'crew3', 'crew4'], FAR = 24, REST = ['laugh', 'wave', 'point', 'stand'], TAIL = 14; // FAR: from here the light body does. TAIL: seconds they stand about after it is over

export function makeCrew(scene, terrain, people, { family = false, low = false, sunAt = null } = {}) {
  if (!chaserOf(terrain.mountain) || chaserOf(terrain.mountain) === 'yeti') return { update() {}, dispose() {}, people: [] };
  const cast = NAMES.map((n) => { const p = people.makePerson(n, { family, light: low }); p.root.visible = false; p.root.rotation.order = 'YXZ'; p.root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.defines && !m.defines.MATE) { m.defines.MATE = 1; m.needsUpdate = true; } }); /* the same soft light from beside the lens that the rider has */ scene.add(p.root); return { p, face: p.meshes.find((m) => m.morphTargetInfluences)?.morphTargetInfluences || [], names: Object.keys(p.bones), keepQ: {}, keepP: V(), board: null }; }), uSunK = { value: 1 }, D_ = makeDust(terrain, uSunK, low), { dust, puff, dark, burst } = D_; scene.add(dust);
  const tracks = makeTracks(scene, terrain), o = {}, was = {}, sn = new Float32Array(32), n3 = [0, 1, 0], X = V(), U = V(), F = V(), M = new THREE.Matrix4(), q1 = Q(), q2 = Q(), a1 = V(), a2 = V(), a3 = V(), want = V(), chest = V(), hips = V(); let known = null, stops = [];

  // ---- turning single bones after the pose, all in the space of the person ----
  const chain = (b, out) => { out.copy(b.quaternion); for (let q = b.parent; q && q.isBone; q = q.parent) out.premultiply(q.quaternion); return out; }, spot = (b, out) => { out.copy(b.position); for (let q = b.parent; q && q.isBone; q = q.parent) out.applyQuaternion(q.quaternion).add(q.position); return out; };
  const swing = (b, from, to, k, most = 9) => { // turns bone b so that the way `from` points `to`, k of it and never past `most`
    q1.setFromUnitVectors(from, to); const ang = 2 * Math.acos(Math.min(1, Math.abs(q1.w))), part = k * Math.min(1, most / Math.max(ang, 1e-4)); q1.slerp(q2.identity(), 1 - part); chain(b, q2); const all = q1.multiply(q2); if (b.parent?.isBone) all.premultiply(chain(b.parent, q2).invert()); b.quaternion.copy(all); };
  function arm(B, s, target, k) { const u = B[`uarm${s}`], f = B[`farm${s}`], h = B[`hand${s}`]; if (!u || !f || !h || k <= 0) return; const S = spot(u, a1).clone(), E = spot(f, a2).clone(), to = target.clone().sub(S).normalize(); swing(u, E.sub(S).normalize(), to, k); const e = spot(f, a2).clone(), w = spot(h, a3).clone(); to.copy(target).sub(e); if (to.length() < 0.12) return; swing(f, w.sub(e).normalize(), to.normalize(), k * 0.92); }
  function gaze(B, at, k) { for (const [n, part, most] of [['neck', 0.35, 0.4], ['head', 0.95, 0.95]]) { const b = B[n]; if (!b) continue; const from = V(0, 0, 1).applyQuaternion(chain(b, q2)), to = at.clone().sub(spot(b, a1)).normalize(); swing(b, from.normalize(), to, k * part, most); } }

  // When each of them came to a stop, read from the tape.
  function halts(e) { const D = e.data; if (known === D && stops.end === D.end) return stops; known = D; stops = Array.from({ length: D.n }, (_, i) => { const w = G * D.n, n = D.tape.length / w; let k = n - 1; if (k < 0 || D.tape[k * w + i * G + 3] > 0.45) return 1e9; while (k > 0 && D.tape[(k - 1) * w + i * G + 3] < 0.45) k--; return k * TAPE; }); stops.end = D.end; if (D.end === undefined) known = null; return stops; }

  function mate(e, i, t, eye, rec) {
    const D = e.data, age = t - e.t, c = cast[D.who[i]], p = c.p, r = (k) => hash01(D.seed + i * 71 + k), g = mateAt(D, i, age, o), side = r(2) > 0.5 && D.n > 2 || i % 2 ? -1 : 1, root = p.root, B = p.bones;
    { const s = i % 2 ? 1 : -1, dx = (g.x - eye.x) * s, dz = g.z - eye.z, k = Math.exp(-dz * dz / 10) * smooth(-3.6, -1.6, dx); g.x += s * Math.max(0, 2.3 - dx) * k; } // she goes round the camera, never through it
    const halt = halts(e)[i], still = age - halt, gone = D.end !== undefined ? age - D.end : 0, away = Math.hypot(g.x - eye.x, g.y - eye.y, g.z - eye.z); if (gone > TAIL || away < 1.7 || age < 0.02 && !D.tape.length) { root.visible = false; return; }
    root.visible = true; p.light(low || away > FAR);
    const out = g.out ? age - g.out.t : -1, over = out >= 0 && g.out.how !== 'trick', ground = terrain.height(g.x, g.z), high = Math.max(0, g.y - ground), air = smooth(0.08, 0.45, high) * (over ? 0 : 1), v = Math.max(0, g.speed), up = g.out && g.out.how !== 'trick' ? smooth(1.05, 1.55, age - g.out.t) : still > 0 ? smooth(0, 0.55, still) : 0, lap = age * (0.9 + 0.2 * r(3)) + r(4) * 9; // lap: her own clock, so no two move as one
    rec.sample(t, sn);
    // where she stands and which way: along her path and the slope, tipped into the turn, upright in the air
    terrain.normal(g.x, g.z, n3); const climb = air ? mix(g.climb, Math.max(-0.45, Math.min(0.35, g.climb * 0.5)), air) : Math.max(-1.1, Math.min(0.7, g.climb)), carve = g.lean * (1 - air), look = Math.atan2(sn[1] - g.x, sn[3] - g.z), head = up ? turnTo(g.head, look, up) : g.head + 0.30 * g.lean * (1 - 0.6 * air) + 0.05 * sin(lap * 2.3);
    const flat = up > 0 ? 1 - up : 1, cl = climb * flat, k = 1 / Math.hypot(1, cl); F.set(sin(head) * k, cl * k, cos(head) * k); const sky = mix(mix(0.34, 1, air), 0.94, up); U.set(n3[0] * (1 - sky) + cos(head) * carve * 0.20, n3[1] * (1 - sky) + sky, n3[2] * (1 - sky) - sin(head) * carve * 0.20); X.crossVectors(U, F).normalize(); U.crossVectors(F, X).normalize(); if (up) { U.lerp(a1.set(0, 1, 0), up * 0.8).normalize(); X.crossVectors(U, F).normalize(); F.crossVectors(X, U).normalize(); }
    M.makeBasis(X, U, F); root.quaternion.setFromRotationMatrix(M); root.scale.set(side, 1, 1); root.position.set(g.x, over ? g.y : Math.max(g.y, ground) + 0.015, g.z);
    // the pose: riding, or on her feet when it is over
    const ride = -g.lean * side * (1 - air) * 1.25 + 0.10 * sin(lap * 1.9) + air * 0.15 * sin(lap * 3), rest = REST[over ? 0 : (i + Math.floor(r(6) * 4)) % 4], done = over ? smooth(1.05, 1.55, out) : 0, turn = Math.max(up * (over ? 0 : 1), done);
    if (turn < 1) { p.pose('shred', lap, Math.max(-1, Math.min(1, ride))); if (!c.board) c.board = root.children.find((q) => q.isGroup && q.visible && q !== B.pelvis?.parent) || null; if (turn > 0) { for (const n of c.names) (c.keepQ[n] ||= Q()).copy(B[n].quaternion); c.keepP.copy(B.pelvis.position); } }
    if (turn > 0) { p.pose(rest, lap, 0); if (turn < 1) { for (const n of c.names) B[n].quaternion.slerp(c.keepQ[n], 1 - turn); B.pelvis.position.lerp(c.keepP, 1 - turn); } }
    if (c.board && turn > 0) { c.board.visible = true; c.board.position.set(0.02 * turn, 0, mix(0, 0.03, turn)); c.board.rotation.set(0, turn * 1.5, 0); root.position.y += 0.012; } // she stands across her board
    // head over heels in the thrown snow, once round, and up again laughing
    if (over) { const a = smooth(0, 1.05, out) * TAU * 1.0, lift = 0.55; q1.setFromAxisAngle(a1.set(1, 0, 0.35).normalize(), a); a2.set(0, lift, 0).applyQuaternion(root.quaternion); root.quaternion.multiply(q1); a3.set(0, lift, 0).applyQuaternion(root.quaternion); root.position.add(a2).sub(a3); }
    // eyes, arms and a face for the rider
    root.updateMatrixWorld(true); want.set(sn[1], sn[2] + 1.05, sn[3]); const dist = Math.hypot(sn[1] - g.x, sn[2] - g.y, sn[3] - g.z); chest.copy(want); root.worldToLocal(chest); const ahead = chest.z > -dist * 0.55;
    if (!over || done > 0.9) { if (dist < 16 && dist > 0.7) gaze(B, chest, (ahead || up ? 1 : 0.45) * smooth(16, 11, dist) * (up ? 0.7 : 0.9)); }
    if (!turn) {
      if (air < 0.5) { const w = (1 - air) * 0.85, h = D.habit[i], b = 0.06 * sin(lap * 2.7); if (h === 'draft') { arm(B, 'L', a1.set(-0.42, 0.72 + b, 0.30).clone(), g.reach ? 0 : w); arm(B, 'R', a1.set(-0.30, 0.70 - b, -0.22).clone(), w); } else if (h === 'cut') { arm(B, 'L', a1.set(-0.10, 1.32 + b, 0.80).clone(), g.reach ? 0 : w); arm(B, 'R', a1.set(0.06, 0.78, -0.50).clone(), w); } else if (h === 'weave') { arm(B, 'R', a1.set(0.02, 1.42 + b, -0.80).clone(), w); } } // each rides in a way of her own
      if (g.reach) { const u = age - g.reach.t, w = smooth(0.0, 0.32, u) * (1 - smooth(REACH + 0.08, REACH + 0.45, u)); hips.copy(chest); if (hips.length() > 0.5) arm(B, chest.z > -0.25 ? 'L' : 'R', hips, w); } // the hand goes out to his shoulder
      if (air > 0.05) { const w = air * 0.75, fl = 0.12 * sin(lap * 7); arm(B, 'L', a1.set(-0.25, 1.65 + fl, 0.85).clone(), g.reach ? 0 : w); arm(B, 'R', a1.set(0.1, 1.55 - fl, -0.85).clone(), w); } // arms up like wings
    }
    if (c.face.length) { const ha = Math.max(g.laugh, g.reach ? 0.8 : 0, air * 0.7, over ? 0.9 * done : 0); if (ha > 0) { c.face[0] = Math.max(c.face[0], ha); c.face[1] = Math.max(c.face[1], ha * (0.55 + 0.30 * sin(age * 17 + i))); c.face[2] = Math.max(c.face[2] * (1 - ha), ha * 0.25); } }
    // what her board does to the snow
    if (high < 1.5 && !up) dark(g.x, g.z, 0.95 + high * 0.4, 0.42 / (1 + 1.5 * high));
    if (over) burst(at(D, i, g.out.t).x, was.z, out, 2.1, 40 + i, low ? 10 : 26, cos(was.head) * was.speed * 0.6, sin(was.head) * was.speed * 0.6);
    if (v > 2) { const n = away > 40 ? 5 : low ? 6 : 16, each = 0.045; for (let j = 0; j < n; j++) { const b = Math.floor(age / each) - j, a = age - b * each; if (b < 1 || a > 0.75) continue; at(D, i, b * each); if (was.y > terrain.height(was.x, was.z) + 0.12) continue; const hard = Math.abs(was.lean), skid = was.speed > 6 ? c01((hard - 0.25) / 0.6) : 0, s = Math.sign(was.lean || 1), r1 = hash01(b * 7 + i * 911), r2 = hash01(b * 7 + i * 911 + 1), th = (0.5 + 3.2 * skid * r1) * a, x = was.x - cos(was.head) * s * (0.15 + th) - sin(was.head) * 0.45 + (r2 - 0.5) * 0.3, z = was.z + sin(was.head) * s * (0.15 + th) - cos(was.head) * 0.45; puff(x, terrain.height(x, z) + 0.08 + (0.6 + 2.6 * skid * r2) * a - 2.6 * a * a * skid, z, 0.10 + (0.35 + 0.8 * skid) * a, (0.13 + 0.50 * skid) * (1 - a / 0.75) ** 1.3, 0, r2 * 6, r1); if (skid > 0.4 && j % 2 && !low) puff(x, terrain.height(x, z) + 0.1 + 3.0 * r1 * a - 4.9 * a * a, z, 0.02 + 0.03 * r2, 1 - a, 1, r1 * 6, r2); } }
    // coming down off a lip
    { const w = G * D.n, last = Math.min(D.tape.length / w - 1, Math.floor(age / TAPE)); for (let j = Math.max(1, last - 28); j <= last; j++) { const a = (j - 1) * w + i * G, b = a + w, T = D.tape, h0 = T[a + 1] - terrain.height(T[a], T[a + 2]), h1 = T[b + 1] - terrain.height(T[b], T[b + 2]); if (h0 > 0.3 && h1 < 0.12) burst(T[b], T[b + 2], age - j * TAPE, 1.1 + 0.8 * c01(h0), 70 + j + i, low ? 6 : 14, (T[b + 2] - T[a + 2]) / TAPE * 0.6, (T[b] - T[a]) / TAPE * 0.6); } }
  }
  const at = (D, i, age) => { mateAt(D, i, age, was); return was; }, turnTo = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
  const hide = () => { for (const c of cast) c.p.root.visible = false; dust.visible = false; tracks.hide(); };
  return {
    people: cast.map((c) => c.p),
    update(rec, t, eye) { const e = huntAt(rec, t); if (!e || e.data.kind !== 'crew') return hide(); const D = e.data; for (let i = 0; i < 4; i++) if (!D.who.includes(i)) cast[i].p.root.visible = false; D_.clear(); if (sunAt) uSunK.value = 0.12 + 0.88 * sunAt(eye.x, eye.z); for (let i = 0; i < D.n; i++) mate(e, i, t, eye, rec); D_.flush(); tracks.draw(D, t - e.t); },
    dispose() { for (const c of cast) c.p.dispose(); scene.remove(dust); dust.geometry.dispose(); dust.material.dispose(); tracks.dispose(); },
  };
}

// The grooves their boards leave: one strip a rider, that only darkens and brightens the snow already there.
function makeTracks(scene, terrain) {
  const MAX = 640, XS = [-0.34, -0.17, -0.10, 0.10, 0.17, 0.34], TONE = [0, 0.7, -1, -1, 0.7, 0], K = XS.length, pos = new Float32Array(4 * MAX * K * 3), look = new Float32Array(4 * MAX * K * 2), I = new Uint32Array(4 * MAX * (K - 1) * 6), g = new THREE.BufferGeometry(), o = {}; g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aLook', new THREE.BufferAttribute(look, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...LOOK }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, vertexShader: 'attribute vec2 aLook; varying vec2 vL; varying vec3 vP; void main() { vL = aLook; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${AIR_GLSL} varying vec2 vL; varying vec3 vP; void main() { float d = distance(vP, cameraPosition), a = vL.y * smoothstep(70.0, 25.0, d), n = vn(vP.xz * 17.0) * 0.5 + vn(vP.xz * 5.0) * 0.5, s = vL.x; vec3 k = s < 0.0 ? mix(vec3(1.0), vec3(0.74, 0.80, 0.89), -s * a * (0.65 + 0.6 * n)) : vec3(1.0 + 0.10 * s * a * n); gl_FragColor = vec4(k, 1.0); }` })); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; scene.add(m); let owner = null, rows = 0;
  return {
    hide() { m.visible = false; }, dispose() { scene.remove(m); g.dispose(); m.material.dispose(); },
    draw(D, age) { // one more row for every new mark on the tape; the same rows whenever it is asked
      const n = Math.min(MAX, D.tape.length / (G * D.n)); if (owner !== D || rows > n) { owner = D; rows = 0; } if (rows < n) { for (let i = 0; i < D.n; i++) for (let k = rows; k < n; k++) { const T = D.tape, w = G * D.n, c = k * w + i * G, a = Math.max(0, k - 1) * w + i * G, b = Math.min(n - 1, k + 1) * w + i * G, dx = T[b] - T[a], dz = T[b + 2] - T[a + 2], h = Math.hypot(dx, dz) || 1, on = T[c + 1] < terrain.height(T[c], T[c + 2]) + 0.12 && T[c + 3] > 0.5 ? 1 : 0, wide = 1 + 1.2 * Math.max(0, Math.abs(T[c + 4]) - 0.3); for (let j = 0; j < K; j++) { const q = ((i * MAX + k) * K + j), x = T[c] + dz / h * XS[j] * wide, z = T[c + 2] - dx / h * XS[j] * wide; pos[q * 3] = x; pos[q * 3 + 1] = terrain.height(x, z) + 0.03; pos[q * 3 + 2] = z; look[q * 2] = TONE[j]; look[q * 2 + 1] = on; } } rows = n; g.attributes.position.needsUpdate = g.attributes.aLook.needsUpdate = true; }
      const upto = Math.min(rows, Math.floor(age / TAPE) + 1); let c = 0; for (let i = 0; i < D.n; i++) for (let k = Math.max(1, upto - 200); k < upto; k++) for (let j = 0; j < K - 1; j++) { const b = (i * MAX + k) * K + j, a = b - K; I[c++] = a; I[c++] = b; I[c++] = a + 1; I[c++] = a + 1; I[c++] = b; I[c++] = b + 1; } g.index.needsUpdate = true; g.setDrawRange(0, c); m.visible = c > 0;
    },
  };
}
