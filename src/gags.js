// The warm-up at the gate: about one run in three he downs a litre of beer, or takes a hit and blows a cloud he then rides out of. With the family switch on it is only ever root beer.
// It happens in the first two and a half seconds after the drop-in, while he is already rolling. Nothing waits and nothing is written on the tape: clock, physics, ghost, rival and saved rides are the same with it and without it,
// and because every bit of it is worked out from the ride's own time, a replay or a film of the run shows it again.
//   const gags = makeGags({ scene, rider, host, sound });  gags.start(run, { family, tryNo }) at every drop-in;  gags.update(t) each frame with the ride's time, before the rider is drawn;  gags.skip() on any fresh key;  gags.stop() on leaving the ride
import * as THREE from 'three';
import { hash01, hashText } from './rng.js';
import { mesher } from './props.js';
import { outdoors } from './shade.js';
import { makeDust } from './beasts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, c01 = (v) => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { v = c01((v - a) / (b - a)); return v * v * (3 - 2 * v); }, pulse = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t)), mix = (a, b, k) => a + (b - a) * k;
export const UNTIL = 2.6, THROW = { beer: 1.98, bong: 2.1 }, SAY = { beer: 1.9, bong: 2.1 };

// Which ride of a hill gets one: worked out from the first ride on, so that no two rides in a row have it, and never the first. null, 'beer' or 'bong'
export function gagFor(zone, tryNo, family = false) {
  const n = tryNo | 0, z = hashText(String(zone)) | 0; if (n < 1) return null; let was = false; for (let i = Math.max(1, n - 60); i <= n; i++) was = !was && hash01(z + i * 7919) < 0.5; // half of those not barred by the ride before: one in three
  return was ? (family || hash01(z * 3 + n * 104729) < 0.55 ? 'beer' : 'bong') : null;
}

function stein(root) { // two litres, a handle for a fist, and too much head
  const m = mesher(), H = 0.40, R = 0.125; m.style(root ? 0x4a1c08 : 0xf09a12, 0.12).tube([V(0, 0.03, 0), V(0, 0.30, 0)], R * 0.97, 14).style(0xe9f2f4, 0.08).tube([V(0, 0, 0), V(0, 0.035, 0)], R * 1.06, 14);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; m.style(root ? 0x74340f : 0xffc04a, 0.1).ball(Math.cos(a) * R * 0.93, 0.16, Math.sin(a) * R * 0.93, 0.026, 0.085, 0.026, 6); }
  m.style(0xe9f2f4, 0.08).tube([V(R, 0.31, 0), V(R + 0.10, 0.29, 0), V(R + 0.115, 0.18, 0), V(R + 0.08, 0.08, 0), V(R, 0.06, 0)], 0.021, 8);
  m.style(0xfffaf0, 0.95).tube([V(0, 0.29, 0), V(0, 0.36, 0)], R * 1.05, 14); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = hash01(i * 7); m.ball(Math.cos(a) * R * 0.78, 0.35 + 0.05 * q, Math.sin(a) * R * 0.78, 0.055 + 0.02 * q, 0.05, 0.055 + 0.02 * q, 7); if (i % 2) m.ball(Math.cos(a) * R * 1.04, 0.26 - 0.07 * q, Math.sin(a) * R * 1.04, 0.026, 0.07, 0.026, 6); } m.ball(0, 0.40, 0, 0.08, 0.055, 0.08, 8);
  const k = 1.3; return { geo: m.geometry().scale(k, k, k), h: H * k, r: R * 0.8 * k, grip: 0.45, out: (R + 0.10) * k };
}
function pipe() { // as tall as a child, in the colours of a van
  const m = mesher(), G = (h) => m.style(h, 0.06, 0.05); G(0xff2e7e).tube([V(0, 0, 0), V(0, 0.03, 0), V(0, 0.10, 0), V(0, 0.20, 0), V(0, 0.27, 0)], [0.135, 0.15, 0.145, 0.085, 0.052], 14); G(0x29e6e6).tube([V(0, 0.27, 0), V(0, 0.40, 0)], 0.05, 12); G(0xffb52e).tube([V(0, 0.40, 0), V(0, 0.53, 0)], 0.05, 12); G(0x8a4bff).tube([V(0, 0.53, 0), V(0, 0.68, 0)], 0.05, 12);
  for (const y of [0.27, 0.40, 0.53]) m.style(0xfff7ea, 0.1).tube([V(0, y - 0.012, 0), V(0, y + 0.012, 0)], 0.066, 12); m.style(0xfff7ea, 0.1).tube([V(0, 0.67, 0), V(0, 0.71, 0)], 0.068, 12); m.style(0xfff7ea, 0.1).tube([V(0.09, 0.10, 0.02), V(0.21, 0.24, 0.05)], 0.018, 7).style(0x2f9a5c, 0.3).tube([V(0.20, 0.23, 0.05), V(0.235, 0.29, 0.06)], [0.028, 0.052], 9).style(0xff5a14, 0.9).ball(0.238, 0.295, 0.06, 0.042, 0.022, 0.042, 7); // the bowl, lit
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; m.style(0xffe14a, 0.4).ball(Math.cos(a) * 0.128, 0.09, Math.sin(a) * 0.128, 0.035, 0.035, 0.035, 6); } return { geo: m.geometry(), h: 0.71, r: 0.0, grip: 0.62, grip2: 0.28, out: 0.075 };
}

export function makeGags({ scene, rider, host = null, sound = null, low = false } = {}) {
  const mat = outdoors(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.0 }), { uniforms: { uSunK: { value: 1 }, uWind: { value: 0 } }, pars: '/* gag */', color: 'diffuseColor.rgb *= 1.15;' }), made = {}, S = new Float32Array(32), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = V(), p0 = V(), v0 = V(), fly = new THREE.Mesh(new THREE.BufferGeometry(), mat); fly.visible = false; fly.frustumCulled = false; fly.castShadow = true; fly.userData.stays = true; scene.add(fly);
  let now = null, cloud = null, foam = null, land = null, last = false; const shape = (kind) => (made[kind] ||= (() => { const s = kind === 'bong' ? pipe() : stein(kind === 'root'); s.mesh = new THREE.Mesh(s.geo, mat); s.mesh.castShadow = true; s.mesh.frustumCulled = false; s.mesh.visible = false; rider.prop?.add(s.mesh); return s; })());
  const air = (terrain) => { if (land === terrain && cloud) return; wipe(); land = terrain; const sunK = { value: 0.9 }; cloud = makeDust(terrain, sunK, low); foam = makeDust(terrain, sunK, true); cloud.dust.material.fragmentShader = cloud.dust.material.fragmentShader.replaceAll('vec3(0.92, 0.94, 0.97)', 'vec3(0.80, 0.86, 0.70)'); foam.dust.material.fragmentShader = foam.dust.material.fragmentShader.replaceAll('vec3(0.90, 0.925, 0.96)', 'vec3(1.9, 1.7, 1.4)').replaceAll('vec3(0.92, 0.94, 0.97)', 'vec3(1.5, 1.4, 1.2)'); cloud.dust.renderOrder = 7; scene.add(cloud.dust, foam.dust); };
  const wipe = () => { for (const d of [cloud, foam]) if (d) { scene.remove(d.dust); d.dust.geometry.dispose(); d.dust.material.dispose(); } cloud = foam = land = null; };
  const hush = () => { rider.gag = null; if (rider.prop) rider.prop.visible = false; fly.visible = false; for (const d of [cloud, foam]) if (d) { d.clear(); d.flush(); } };
  // what his arms and head do at t; skipped: the moment a key was pressed, from which he is done in a quarter of a second
  const pose = (t) => { if (!now || t >= UNTIL + 0.4) return null; const { kind, s, cut } = now, bong = kind === 'bong', over = bong ? THROW.bong : THROW.beer, off = cut < 1e8 ? 1 - smooth(cut, cut + 0.25, t) : 1; if (off <= 0) return null; const G = now.G; G.two = bong ? 1 : 0; G.r = s.r; G.h = s.h; G.grip = s.grip; G.grip2 = s.grip2; G.out = s.out; G.show = t < over && t < cut + 0.12;
    if (bong) { G.k = off * smooth(-0.4, 0.35, t) * (1 - smooth(over + 0.05, over + 0.4, t)); G.phi = 0.10 + 0.52 * pulse(t, 0.05, 0.5, 1.45, 1.75) - 1.1 * smooth(1.8, over, t); G.tip = -0.10 * pulse(t, 0.2, 0.5, 1.2, 1.4) + 1.0 * pulse(t, 1.35, 1.6, 2.35, 2.6); G.lift = -0.5; }
    else { const glug = 0.05 * Math.sin(t * 21) * pulse(t, 0.6, 0.8, 1.5, 1.7); G.k = off * smooth(-0.45, 0.25, t) * (1 - smooth(over + 0.10, over + 0.45, t)); G.phi = 2.25 * pulse(t, 0.22, 0.75, 1.55, 1.85) + glug - 0.9 * smooth(1.85, over, t); G.tip = 0.98 * pulse(t, 0.25, 0.75, 1.55, 1.95) + glug; G.lift = mix(-0.5, 0.35, pulse(t, 0.25, 0.7, 1.5, 1.8)); } return G; };
  // Where his mouth was at ride time t, near enough, from the tape
  const mouth = (t, out, up = 1.42, on = 0.30) => { now.run.rec.sample(Math.max(0, t), S); q.set(S[4], S[5], S[6], S[7]); const m = rider.goofy ? -1 : 1; out.set(-on * m, up, 0).applyQuaternion(q); out.x += S[1]; out.y += S[2]; out.z += S[3]; return out; };
  function draw(t) {
    const { kind, cut } = now, r = (i) => hash01(now.seed + i), over = THROW[kind === 'bong' ? 'bong' : 'beer'], end = Math.min(cut, 99); cloud.clear(); foam.clear();
    if (kind === 'bong') { // the smoke: first a wisp off the bowl, then the whole lungful, thrown forward, hanging where he left it
      for (let i = 0; i < 12; i++) { const te = 0.25 + i * 0.12, a = t - te; if (a < 0 || a > 0.9 || te > end) continue; mouth(te, p, 1.15, 0.62); cloud.puff(p.x + 0.12 * Math.sin(a * 5 + i), p.y + 0.7 * a, p.z + S[10] * 0.9 * a, 0.05 + 0.22 * a, 0.45 * (1 - a / 0.9), 0, r(i) * 6, r(i + 40)); }
      const N = low ? 40 : 110; for (let i = 0; i < N; i++) { const te = 1.50 + 0.85 * i / N, a = t - te, life = 2.2 + 1.2 * r(i + 9); if (a < 0 || a > life || te > end) continue; mouth(te, p); const go = (1 - Math.exp(-1.9 * a)) / 1.9, sp = 0.5 + 2.0 * r(i + 1) ** 1.5, an = (r(i + 2) - 0.5) * 2.0, m = rider.goofy ? -1 : 1; v0.set(-m * Math.cos(an) * sp, 0.15 + 1.1 * r(i + 3), Math.sin(an) * sp).applyQuaternion(q.set(0, S[5], 0, S[7]).normalize()); const keep = 1.0; p.x += (v0.x + S[8] * keep) * go; p.y += (v0.y + S[9] * keep * 0.5) * go + 0.10 * a; p.z += (v0.z + S[10] * keep) * go; p.y = Math.max(p.y, land.height(p.x, p.z) + 0.25); cloud.puff(p.x, p.y, p.z, 0.14 + 0.85 * (1 - Math.exp(-2.0 * a)) * (0.7 + 0.6 * r(i + 5)), 0.80 * Math.min(1, a * 9) * (1 - a / life) ** 1.2, 0, r(i + 6) * 6 + a * 0.4, r(i + 7)); }
    } else { // the head goes everywhere: down the chin, over the shoulder, onto the snow
      const N = low ? 26 : 70; for (let i = 0; i < N; i++) { const te = 0.45 + 1.35 * i / N, a = t - te; if (a < 0 || a > 0.9 || te > end) continue; mouth(te, p, 1.55 + 0.1 * r(i), 0.22); const an = r(i + 2) * TAU, sp = 0.4 + 1.3 * r(i + 3), lump = i % 3; p.x += (Math.cos(an) * sp + S[8] * 0.9) * a; p.z += (Math.sin(an) * sp + S[10] * 0.9) * a; p.y += (0.9 + 1.4 * r(i + 4)) * a - 4.9 * a * a + S[9] * a; if (p.y < land.height(p.x, p.z)) continue; foam.puff(p.x, p.y, p.z, lump ? 0.035 + 0.045 * r(i + 5) : 0.10 + 0.12 * a, (lump ? 1 : 0.55) * (1 - a / 0.9), lump ? 1 : 0, r(i + 6) * 6, r(i + 7)); } }
    // the empty goes over the shoulder, toward whoever is watching
    const a = t - over; fly.visible = a > 0 && a < 2.2 && cut > over; if (fly.visible) { mouth(over, p0, 1.75, 0.15); p.copy(p0); p.x += S[8] * 0.75 * a - 0.7 * a * (rider.goofy ? -1 : 1); p.z += (S[10] * 0.75 - 1.6) * a; p.y += (S[9] * 0.6 + 5.2) * a - 4.9 * a * a; const g = land.height(p.x, p.z), y = Math.max(p.y, g - 0.04); fly.position.set(p.x, y, p.z); const spin = p.y > g ? a : now.down ?? a; if (p.y <= g) now.down ??= a; fly.quaternion.setFromAxisAngle(v0.set(1, 0.3, 0.2).normalize(), -spin * 11); }
    cloud.flush(); foam.flush();
  }
  return {
    get on() { return now && now.t < UNTIL ? now.kind : null; },
    start(run, { family = !!run?.family, tryNo = run?.tryNo ?? 0, force = null } = {}) { // -> { until, kind } or null. force: for pictures
      hush(); now = null; const zone = run?.terrain?.mountain?.id ?? run?.mountain?.id ?? '', pick = force || (last ? null : gagFor(zone, tryNo, family)); last = !!pick; if (!pick || !run?.rec || !rider.prop) return null; const kind = family ? 'root' : pick, s = shape(kind); air(run.terrain); for (const k in made) made[k].mesh.visible = k === kind; fly.geometry = s.geo; now = { run, kind, s, t: 0, cut: 1e9, said: 0, sips: 0, seed: (tryNo | 0) * 977, G: {} }; rider.gag = pose; return { until: UNTIL, kind: pick }; },
    update(t) { if (!now) return; if (t > 6) { hush(); now = null; return; } const n = now, bong = n.kind === 'bong', fwd = t - n.t; n.t = t; draw(t);
      if (fwd <= 0 || fwd > 0.5 || t > n.cut) return; // a rewind or a film is silent
      const beats = bong ? [0.3, 0.55, 0.8, 1.05, 1.3] : [0.7, 0.92, 1.14, 1.36]; while (n.sips < beats.length && t > beats[n.sips]) { n.sips++; try { sound?.hit?.('land', bong ? 0.08 : 0.14); } catch { /* no such sound */ } }
      if (!n.said && t > (bong ? SAY.bong : SAY.beer)) { n.said = 1; try { sound?.hit?.('whoosh', 0.5); if (host && host.say(bong ? 'bong' : 'chug', t) === false) n.said = 0; } catch { /* he goes on without her */ } if (t > UNTIL + 1.2) n.said = 1; } },
    skip(t = now?.t ?? 0) { if (!now || t < 0.35 || t > UNTIL || now.cut < 1e8) return false; now.cut = t; now.said = 1; return true; }, // the key that started the ride does not count
    stop() { hush(); now = null; },
    dispose() { hush(); now = null; wipe(); scene.remove(fly); for (const k in made) { rider.prop?.remove(made[k].mesh); made[k].geo.dispose(); } mat.dispose(); },
  };
}
