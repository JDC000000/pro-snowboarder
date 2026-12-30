// The trail signs: one beside every take-off that has a name, big enough to be read from sixty metres on an upright phone. A dark board with cream letters on two posts, the run's mark on top.
// They are only drawn. Nothing here can be touched, and none stands where a rider goes over the lip or comes down. One mesh and one picture a hill.
import * as THREE from 'three';
import { outdoors } from './shade.js';
import { mesher } from './props.js';
import { jokePlaces } from './jokes.js';
import { SAFE } from './signs.js';

export const WIDE = 6.8, TALL = 2.6, UP = 1.5, TOP = 1.05; // metres: the board, how far its foot is off the snow, the plate with the mark
export const BAR = { 'peak-chair': ['LONGHORN', 1352] }; // and one that says what waits at the bottom: [the bar, z]
const GROW = 0.8; // like the pints, a sign grows a little with distance, so its words can still be read far off; and one about to touch the lens ducks into the snow, as the trees do
const LANE = 6.6; // no part of a sign is nearer than this to the middle of any way down
export const wordOf = (name, family) => { const s = (family && SAFE[name]) || name; return s[0].toUpperCase() + s.slice(1); };

// Where each stands: beside the edge of its jump and a little before it, on the side with more room. Only from the terrain, so the same for everybody.
export function trailPlaces(t) {
  const all = [...(t.named || []).filter((n) => n.name).map((n) => ({ ...n, way: 0 })), ...(t.labels || []), ...(BAR[t.mountain?.id] && t.at && t.labels ? [{ name: BAR[t.mountain.id][0], bar: 1, ...t.at(BAR[t.mountain.id][1]), way: 0, wide: 12 }] : [])]; if (!all.length) return []; const line = t.lineX || (() => 0), B = t.bounds || { x0: -1e9, x1: 1e9 }, jokes = t.mountain && t.routes ? jokePlaces(t) : [], out = [];
  const things = [...(t.props || []).filter((q) => q.type !== 'fence' && q.type !== 'flagline'), ...(t.scenes || []).filter((q) => q.type !== 'clear')], ridden = (t.routes || []).filter((q) => q.risk === 2);
  for (const n of all) { // on the right if both sides are as good: on an upright phone the commentators cover the left
    const own = n.way ? ridden[n.way - 1]?.lineX || line : line, want = Math.max(10.2, Math.min(13, (n.wide || 8) * 0.45 + 5)), lip = t.height(n.x, n.z); let best = null, most = -1e9;
    for (const e of [-1, 1]) for (const off of [10, 11, 12, 13, 14.5]) for (const back of [1, 3.5, 6, 9, 12]) {
      const Z = n.z - back, th = t.at ? t.at(Z, 0, n.way).yaw : 0, x = own(Z) + e * off * Math.cos(th), z = Z - e * off * Math.sin(th), yaw = Math.PI + Math.atan2(x - own(z - 40), 40) * 0.8, c = Math.cos(yaw), s = Math.sin(yaw); if (x < B.x0 + 8 || x > B.x1 - 8 || t.hole?.(x, z)) continue;
      let v = (e > 0 ? -6 : 0) - Math.abs(off - want) * 1.5 - Math.abs(back - 4) * 0.8 - (Math.abs(off) < 10.5 ? 1 : 0);
      for (const f of [line, ...ridden.filter((q) => z > q.z0 + 12 && z < q.z1 - 12).map((q) => q.lineX)]) for (const a of [-WIDE / 2, 0, WIDE / 2]) { const d = Math.abs(f(z - s * a) - x - c * a) * Math.cos(t.headAt?.(z) || 0); if (d < LANE) v -= 60 + (LANE - d) * 30; }
      for (const q of things) { const d = Math.hypot(q.x - x, q.z - z); if (d < 9) v -= 40 + (9 - d) * 4; } for (const q of jokes) { const d = Math.hypot(q.x - x, q.z - z); if (d < 13) v -= 50 + (13 - d) * 4; for (const far of [60, 40]) { const z0 = n.z - far; if (q.z < z0 + 4 || q.z > z) continue; const u = (q.z - z0) / (z - z0), X = own(z0) + (x - own(z0)) * u; if (Math.abs(X - q.x) < 3.8 + 4 * u) v -= 6; } } // a hoarding must not stand before it
      for (const q of out) { const d = Math.hypot(q.x - x, q.z - z); if (d < 12) v -= 50 + (12 - d) * 4; else if (Math.abs(z - q.z) < 45 && q.e === e && !q.way === !n.way) v -= 7; } // two that are close stand on two sides
      for (const q of t.pickups || []) if (Math.hypot(q.x - x, q.z - z) < 5) v -= 12; for (const q of t.lift?.towers || []) if (Math.hypot(q.x - x, q.z - z) < 6) v -= 50; for (const r of t.rails || []) if (r.pts.some((p) => Math.hypot(p[0] - x, p[2] - z) < 8)) v -= 60;
      for (const a of [-2.6, 0, 2.6]) { if (t.hitTree?.(x + c * a, -1e6, z - s * a, 1.6)) v -= 16; if (t.rocky?.(x + c * a, z - s * a) > 0.4) v -= 6; }
      const y = Math.max(...[-2.8, 0, 2.8].map((a) => t.height(x + c * a, z - s * a))), mid = y + UP + TALL * 0.4; v -= Math.max(0, lip - y - 1.5) * 4 + Math.max(0, y - lip - 4) * 3 + Math.abs(t.height(x - c * 2.7, z + s * 2.7) - t.height(x + c * 2.7, z - s * 2.7)) * 1.5;
      for (const far of [60, 45, 30]) { const z0 = n.z - far, x0 = own(z0), y0 = t.height(x0, z0) + 3.2; let shut = 0; for (let k = 1; k < 14; k++) { const u = k / 14, X = x0 + (x - x0) * u, zz = z0 + (z - z0) * u, Y = y0 + (mid - y0) * u; if (t.height(X, zz) > Y) shut = 1; else if (t.hitTree?.(X, Y, zz, 1.1)) shut = Math.max(shut, 0.6); } v -= shut * 14; } // seen from the way, over the ground and past the trees
      if (v > most) { most = v; best = { x, z, y: t.height(x, z), yaw, e, off, back }; }
    }
    if (best) out.push({ name: n.name, bar: n.bar, at: n.z, way: n.way, ...best, score: most });
  }
  return out.sort((a, b) => a.at - b.at);
}

// Two columns of boards, as many rows as it takes, and a last one: the timber, the mark on its plate.
const CW = 1024, CH = 396, INK = '#170b2b', CREAM = '#fff7ea';
function sheetOf(names, rating, low, bar = -1) {
  if (typeof document === 'undefined') return null; const rows = Math.ceil(names.length / 2) + 1, k = low ? 0.5 : 0.75, cv = document.createElement('canvas'); cv.width = CW * 2 * k; cv.height = Math.ceil(CH * rows * k); const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = low ? 4 : 8; let fam = false, gone = false;
  const FONT = 'italic 900 100px "Washed Heavy", "Arial Black", sans-serif', cell = (i, f) => { g.save(); g.setTransform(k, 0, 0, k, (i % 2) * CW * k, Math.floor(i / 2) * CH * k); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); f(); g.restore(); };
  const size = (s) => { g.font = FONT; const m = g.measureText(s); return [m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m]; }, CAP = 74; // how high a capital is at 100 px
  const word = (s, y, high, wide, hue = CREAM) => { const [w, m] = size(s), ky = high / CAP, kx = Math.min(ky * 1.1, wide / w); g.save(); g.translate(CW / 2, y); g.scale(kx, Math.min(ky, kx * 1.7)); g.fillStyle = hue; g.fillText(s, m.actualBoundingBoxLeft - w / 2, CAP / 2); g.restore(); };
  const lines = (s) => { const w = s.toUpperCase().split(' '); let best = [w.join(' ')], most = Math.min(230 / CAP, 910 / size(best[0])[0] * 1.35); for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], v = Math.min(142 / CAP, 910 / Math.max(...l.map((q) => size(q)[0])) * 1.35); if (v > most * 1.06) { most = v; best = l; } } return best; };
  const mark = () => { g.fillStyle = INK; g.fillRect(0, 0, 512, CH); g.fillStyle = CREAM; g.fillRect(16, 16, 480, CH - 32); g.translate(256, CH / 2); const dia = (x, r) => { g.beginPath(); g.moveTo(x, -r); g.lineTo(x + r, 0); g.lineTo(x, r); g.lineTo(x - r, 0); g.fill(); }; g.fillStyle = INK; if (rating === 'double') { dia(-104, 132); dia(104, 132); } else if (rating === 'black') dia(0, 158); else if (rating === 'park') { g.fillStyle = '#ff7a1a'; g.beginPath(); g.ellipse(0, 0, 190, 118, 0, 0, Math.PI * 2); g.fill(); } else { g.fillStyle = '#1268c8'; g.fillRect(-124, -124, 248, 248); } };
  const all = () => { g.fillStyle = '#5a3c26'; g.fillRect(0, 0, cv.width, cv.height); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    names.forEach((n, i) => cell(i, () => { if (i === bar) { g.fillStyle = '#8f1c12'; g.fillRect(0, 0, CW, CH); g.strokeStyle = '#ffc04a'; g.lineWidth = 15; g.strokeRect(18, 18, CW - 36, CH - 36); word(n, 158, 196, 920); word('BAR AT THE BOTTOM', 318, 68, 800, '#ffc04a'); return; } g.fillStyle = INK; g.fillRect(0, 0, CW, CH); g.strokeStyle = CREAM; g.lineWidth = 13; g.strokeRect(17, 17, CW - 34, CH - 34); const l = lines(wordOf(n, fam)); l.forEach((s, j) => word(s, l.length > 1 ? (j ? 283 : 117) : CH / 2, l.length > 1 ? 136 : 216, 910)); })); cell((rows - 1) * 2, mark); tex.needsUpdate = true; };
  all(); document.fonts?.load?.(FONT).then(() => { if (!gone) all(); }).catch(() => {});
  return { tex, rows, family(on) { if (on !== fam) { fam = on; all(); } }, dispose() { gone = true; tex.dispose(); } };
}

export function makeTrailSigns(parent, terrain, { low = false, sunAt = null } = {}) {
  const at = trailPlaces(terrain); if (!at.length) return null; const m = mesher(true), UV = [], rows = Math.ceil(at.length / 2) + 1, spans = [], wood = [0.75, 0.5 / rows], plain = () => { while (UV.length / 2 < m.verts()) UV.push(...wood); }, face = (x0, x1, row, w, h, y) => { m.patch(1, 1, (a, b) => [(a - 0.5) * w, y + (b - 0.5) * h, 0.03], { out: new THREE.Vector3(0, 0, 1) }); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) UV.push(x0 + (x1 - x0) * (0.004 + a * 0.992), 1 - (row + 1 - (0.008 + b * 0.984)) / rows); };
  at.forEach((p, i) => { const n0 = m.verts(), s = Math.sin(p.yaw), c = Math.cos(p.yaw), g = (a) => terrain.height(p.x + c * a, p.z - s * a) - p.y, y = Math.max(g(-2.8), 0, g(2.8)) + UP; m.at(p.x, p.y, p.z, p.yaw).style(0xffffff, 0.8);
    for (const e of [-1, 1]) { const f = g(e * 2.35); m.box(e * 2.35, (y + TALL + f - 1) / 2, -0.16, 0.22, y + TALL - f + 1, 0.2, 0); } m.box(0, y + TALL + TOP / 2 - 0.1, -0.12, 0.16, TOP, 0.1, 0); plain();
    m.at(0, y + TALL / 2, 0, 0, 1, -0.03).box(0, 0, -0.03, WIDE + 0.14, TALL + 0.14, 0.08, 0); plain(); face((i % 2) * 0.5, (i % 2) * 0.5 + 0.5, Math.floor(i / 2), WIDE, TALL, 0); m.box(0, TALL / 2 + TOP / 2 + 0.12, -0.05, TOP * 1.36, TOP + 0.06, 0.06, 0); plain(); face(0, 0.25, rows - 1, TOP * 1.3, TOP, TALL / 2 + TOP / 2 + 0.12);
    for (const e of [-1, 1]) m.pillow(e * (WIDE / 4 + 0.36), TALL / 2 + 0.05, 0, WIDE / 2 - 0.7, 0.32, 0.22, low ? 4 : 9, 3, i * 2 + e + 3); plain(); m.pop(); m.pop(); spans.push([p, n0, m.verts()]); });
  const geo = m.geometry(), foot = new Float32Array(m.verts() * 3); for (const [p, a, b] of spans) for (let i = a; i < b; i++) foot.set([p.x, p.y, p.z], i * 3); geo.setAttribute('aFoot', new THREE.BufferAttribute(foot, 3)); const sheet = sheetOf(at.map((p) => p.name), terrain.mountain?.rating, low, at.findIndex((p) => p.bar)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); const kind = geo.attributes.aSurf, snow = new Float32Array(UV.length / 2); for (let i = 0; i < snow.length; i++) snow[i] = Math.round(kind.getZ(i)) === 4 ? 1 : 0; geo.setAttribute('aSnow', new THREE.BufferAttribute(snow, 1)); geo.computeBoundingSphere();
  const mat = outdoors(new THREE.MeshStandardMaterial({ map: sheet?.tex ?? null, roughness: 0.62, side: THREE.DoubleSide }), { uniforms: { uSunK: { value: sunAt ? at.reduce((s, p) => s + sunAt(p.x, p.z), 0) / at.length : 1 }, uWind: { value: 0 } }, vert: `vSnow = aSnow; transformed = aFoot + (transformed - aFoot) * (1.0 + ${GROW.toFixed(2)} * smoothstep(22.0, 62.0, distance(cameraPosition, aFoot))) * smoothstep(3.2, 5.6, distance(cameraPosition.xz, aFoot.xz));`, pars: 'varying float vSnow;', color: 'if (vSnow > 0.5) diffuseColor.rgb = vec3(0.86, 0.89, 0.93);' }), base = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { base(s); s.vertexShader = s.vertexShader.replace('attribute float aAO;', 'attribute float aAO; attribute float aSnow; attribute vec3 aFoot; varying float vSnow;'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (1.0 - vSnow) * 0.55;'); }; // a little light of its own, so the words are read at night and in the shade
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'signs'; mesh.matrixAutoUpdate = false; mesh.castShadow = !low; mesh.receiveShadow = !low; parent.add(mesh);
  return { mesh, places: at, sheet, tris: m.tris, update() { sheet?.family(typeof document !== 'undefined' && !!document.body?.classList.contains('family')); }, dispose() { parent.remove(mesh); geo.dispose(); mat.dispose(); sheet?.dispose(); } };
}
