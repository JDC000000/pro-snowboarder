// The wide shot: a small rider and a big mountain, always both. The opening watches them drop in, the ending lets the lens rise as they go, and when the slide won it looks back up at the last anyone saw of them.
// A stateless function of the recording, like every other camera of the film. The rest of them are in camera.js.
import { filmCam } from './camera.js';
import { F } from './recorder.js';

const S = new Float32Array(F), B = new Float32Array(F), DEG = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, PLANS = new WeakMap();
function where(rec, t) { let x = 0, y = 0, z = 0; const n = 7; for (let i = 0; i < n; i++) { rec.sample(Math.max(0, Math.min(rec.duration, t + (i / (n - 1) * 2 - 1) * 0.4)), B); x += B[1] / n; y += B[2] / n; z += B[3] / n; } return [x, y, z]; }
const KIND = { // how far, how high above them, the lens, and the angles it may stand at: 0 is straight up the hill from them, looking down
  open: { far: [13, 17], up: [3.2, 5.2], fov: 38, turns: [0.45, -0.45, 0.8, -0.8, 0.2, -0.2, 1.2, -1.2] },
  gone: { far: [10, 27], up: [2.6, 11], fov: 40, turns: [0.25, -0.25, 0.5, -0.5, 0, 0.8, -0.8, 1.2, -1.2] },
  buried: { far: [15, 30], up: [2.4, 5], fov: 38, turns: [2.75, -2.75, 3.1, 2.4, -2.4, 2.0, -2.0] }, // from below, clear of the slide, looking back up at them and what is coming
};
const kindOf = (s) => KIND[s.end === 'buried' ? 'buried' : s.moment?.last ? 'gone' : 'open'];
function stand(terrain, p, m, a, k) { const d = mix(...m.far, k), x = p[0] + Math.sin(a) * d, z = Math.max((terrain.bounds?.z0 ?? -1e9) + 2, p[2] - Math.cos(a) * d); let g = -1e9; for (const [i, j] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) g = Math.max(g, terrain.height(x + i, z + j)); return [x, Math.max(p[1] + mix(...m.up, k), g + 1.8), z]; }
function plan(terrain, rec, shot, m) {
  const had = PLANS.get(shot); if (had?.rec === rec && had.terrain === terrain) return had; let best = null, top = -1e9;
  m.turns.forEach((a, n) => { let v = -n * 0.05; for (const k of [0, 0.35, 0.7, 1]) { const t = mix(shot.t0, shot.t1, k), p = where(rec, t), e = stand(terrain, p, m, a, k), dx = p[0] - e[0], dy = p[1] + 0.9 - e[1], dz = p[2] - e[2];
      if (terrain.hitTree(e[0], e[1] - 1, e[2], 3)) v -= 3; for (const q of terrain.props || []) if (Math.hypot(q.x - e[0], q.z - e[2]) < (/cabin|snowcat|house|heli/.test(q.type) ? 9 : 4)) v -= 2;
      for (let i = 1; i < 14; i++) { const u = i / 14, x = e[0] + dx * u, y = e[1] + dy * u, z = e[2] + dz * u; if (terrain.height(x, z) > y - 0.1 || u < 0.94 && terrain.hitTree(x, y - 0.3, z, 0.8)) { v -= 2; break; } }
      let sky = 0; for (const b of [-0.5, 0, 0.5]) { const L = Math.hypot(dx, dz) || 1, ex = dx / L + dz / L * b, ez = dz / L - dx / L * b; let hit = false; for (let r = 30; r < 700 && !hit; r *= 1.25) hit = terrain.height(e[0] + ex * r, e[2] + ez * r) > e[1] + 0.12 * r; sky += !hit; } v += sky * 0.12; } // some sky over them
    if (v > top) { top = v; best = a; } });
  const out = { a: best, rec, terrain }; PLANS.set(shot, out); return out;
}
// side: which third of the picture they stand in, 1 the right. u: 0 to 1 through the shot by the film's clock.
export function wideCam(camera, terrain, rec, shot, t, u = -1) {
  rec.sample(t, S); const m = kindOf(shot), k0 = u >= 0 ? u : Math.max(0, Math.min(1, (t - shot.t0) / Math.max(0.1, shot.t1 - shot.t0))), k = k0 * k0 * (3 - 2 * k0), p = where(rec, t), e = stand(terrain, p, m, plan(terrain, rec, shot, m).a + (k0 - 0.5) * 0.10, k);
  const w = (camera.aspect || 2.39), half = Math.tan(m.fov * DEG / 2), off = Math.atan(half * w * 0.36), dx = S[1] - e[0], dy = S[2] + 0.9 - e[1], dz = S[3] - e[2], yaw = Math.atan2(dx, dz) + off, pitch = Math.atan2(dy, Math.hypot(dx, dz)) + Math.atan(half * 0.42);
  camera.up.set(0, 1, 0); camera.far = 34000; camera.near = 0.5; camera.fov = m.fov; camera.position.set(e[0], e[1], e[2]); camera.lookAt(e[0] + Math.sin(yaw) * Math.cos(pitch), e[1] + Math.sin(pitch), e[2] + Math.cos(yaw) * Math.cos(pitch)); camera.updateProjectionMatrix(); return S;
}
export const shotCam = (camera, terrain, rec, shot, t, u = -1) => (shot.cam === 'wide' ? wideCam : filmCam)(camera, terrain, rec, shot, t, u);
