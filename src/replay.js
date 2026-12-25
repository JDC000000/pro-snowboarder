// Plays the cut: for a moment of clip time, puts the rider, the snow and the right camera in place and finishes one frame of film.
import * as THREE from 'three';
import { shotAt, runTime } from './edit.js';
import { shotCam } from './vista.js';
import { canLetter } from './punch.js';
import { punchesOf, punchAt } from './hits.js';
import { LOOK } from './shade.js';
import { makeTitles, cleanName, PINK, poster } from './titles.js';
import { trickName } from './tricks.js';
import { F } from './recorder.js';
const TITLE = 'JON CARTWRIGHT PRO SNOWBOARDER';

export const FPS = 24;
export const LENS = { long: 0.022, heli: 0.011, follow: 0.010, dolly: 0.020, lead: 0.018, drone: 0.004, chase: 0.003, wide: 0.002, dive: 0.008, fish: 0.002, tail: 0.006, away: 0.006, still: 0.020 }; // how shallow the focus is
// The closing card: the name low on the held picture, away from the rider, with the last trick under it. The picture stays.
function endCard(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.premultiplyAlpha = true; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; let now = null;
  const line = (s, x, y, px, track, max) => { const set = (p) => { g.font = track ? `700 ${p}px "Washed Text", sans-serif` : `italic 900 ${p}px "Washed Heavy", sans-serif`; g.letterSpacing = `${p * track}px`; }; set(px); const m = g.measureText(s).width; if (m > max) set(px *= max / m); g.fillText(s, x, y); return px; };
  return { tex, show(name, trick, side) { const id = `${name}|${trick}|${side}`; if (id === now) return; now = id; g.clearRect(0, 0, w, h); const x = side < 0 ? w * 0.06 : w * 0.56, q = g.createLinearGradient(side < 0 ? 0 : w, 0, side < 0 ? w * 0.62 : w * 0.38, 0); q.addColorStop(0, 'rgba(6,14,24,.62)'); q.addColorStop(0.55, 'rgba(6,14,24,.36)'); q.addColorStop(1, 'rgba(6,14,24,0)'); g.shadowColor = 'transparent'; g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(4,12,20,.55)'; g.shadowBlur = h * 0.03; g.fillStyle = PINK; g.fillRect(x, h * 0.38, h * 0.1, Math.max(1, h * 0.012)); g.fillStyle = '#fff'; line(poster(name), x, h * 0.58, h * 0.19, 0, w * 0.38); line(trick, x, h * 0.67, h * 0.058, 0.02, w * 0.38); tex.needsUpdate = true; } };
}
export function makeReplay({ punch = null, lens, post, scene, ground, dress, flurry, w, h }) {
  const titles = makeTitles(w, h), camera = new THREE.PerspectiveCamera(40, w / h, 0.3, 34000), ghost = camera.clone(), prev = new THREE.Matrix4(), was = new THREE.Vector3(), who = new THREE.Vector3(), move = new THREE.Vector3(); const P = new Float32Array(F); let sideOf = null, side = -1, signs = null, signsOf = null; const card = endCard(w, h);
  const find = () => { signs = []; scene.traverse((o) => { if (o.geometry?.attributes?.aFoot && o.geometry.attributes.aWave) signs.push(o); }); }; // the course banners are for riding, not for the film
  return {
    camera, titles,
    frame(edit, rec, clip, name, bare = false) { const terrain = ground(); // clip seconds; below 0 is black, past the end is the last frame
      LOOK.uGrow.value = 0; const U = post.U, f = Math.floor(clip * FPS + 1e-4), c = Math.max(0, Math.min(edit.seconds, f / FPS)), beat = 60 / edit.bpm, i = shotAt(edit, c), s = edit.shots[i], since = f - Math.ceil(s.beat0 * beat * FPS - 1e-4), t = runTime(s, c), t1 = runTime(s, c - 0.6 / FPS);
      if ((s.freezeAt !== null || s.hero || s.card) && sideOf !== s) { sideOf = s; const E = shotCam(ghost, terrain, rec, s, s.hero ? s.moment.t1 : runTime(s, s.freezeAt ?? s.card + 1), 0.5); ghost.updateMatrixWorld(true); ghost.updateProjectionMatrix(); side = was.set(E[1], E[2] + 0.9, E[3]).project(ghost).x > 0 ? -1 : 1; } // the trick name goes on the side the rider does not end up on
      const c0 = s.beat0 * beat, u = (q) => Math.max(0, Math.min(1, (q - c0) / (s.beats * beat))); let q = shotCam(ghost, terrain, rec, s, t1, u(c - 0.6 / FPS)); was.set(q[1], q[2], q[3]); ghost.updateMatrixWorld(true); prev.multiplyMatrices(ghost.projectionMatrix, ghost.matrixWorldInverse);
      const S = shotCam(camera, terrain, rec, s, t, u(c)); who.set(S[1], S[2] + 0.9, S[3]); move.set(S[1], S[2], S[3]).sub(was); lens(camera); post.resize(w, h); dress(rec, t, h, s.cam === 'wide' ? 90 : s.cam === 'drone' || s.cam === 'heli' ? 60 : s.cam === 'away' || s.cam === 'dive' || s.cam === 'long' ? 40 : 24, camera);
      flurry(camera, t, h); const b = c / beat, title = s.moment.type === 'title' && !s.moment.last, still = s.moment.type === 'still', out = still ? s.freezeAt + 0.45 * beat : edit.seconds - 1.7 * beat, // the held picture belongs to the name
         press = s.end === 'ink' && !!punch?.on && canLetter(cleanName(name)), shut = s.card !== undefined && !press, lost = edit.ending === 'buried', n = cleanName(name), T = edit.enderTrick, len = s.beats; let on = 0; U.tT.value = titles.tex;
      if (title) { on = Math.min(1, Math.max(0, (b - 0.9) / 0.8)) * Math.min(1, Math.max(0, (len - 0.05 - b) / 0.35)); titles.show('name', n || TITLE, n ? TITLE : ''); }
      else if (shut) { if (!bare && c >= s.card) { on = Math.min(1, (c - s.card) / 0.35); card.show(lost ? 'THE MOUNTAIN WINS' : n || TITLE, lost ? n || (T ? trickName(T) : TITLE) : T ? trickName(T) : TITLE, s.cam === 'wide' ? -1 : side); U.tT.value = card.tex; } else titles.show('none'); }
      else if (!bare && !press && s.freezeAt !== null && c >= out) { on = Math.min(1, (c - out) / 0.35); if (still) { card.show(n || TITLE, T ? trickName(T) : TITLE, side); U.tT.value = card.tex; } else titles.show('end', n || TITLE, T ? trickName(T) : TITLE); }
      else if (!bare && s.hero && T && t >= (T.t0 + T.t1) / 2) { on = Math.min(1, (t - (T.t0 + T.t1) / 2) / 0.12); titles.show('trick', trickName(T), '', side); } else titles.show('none');
      U.uTitle.value = on; U.uFrame.value = f + 100; U.uFlash.value = still ? 0.30 * Math.max(0, 1 - since / 5) ** 2 : 0; U.uDim.value = !bare && s.freezeAt !== null && !still ? 0.5 * Math.min(1, Math.max(0, (c - out) / 0.3)) : 0; U.uFade.value = clip > edit.seconds ? Math.max(0, 1 - (clip - edit.seconds) / 0.28) : title ? Math.min(1, Math.max(0, clip) / 0.55) : 1;
      if (signsOf !== terrain) { signsOf = terrain; find(); } const hid = signs.filter((o) => o.visible && o.parent); for (const o of hid) o.visible = false;
      const dist = camera.position.distanceTo(who); post.render(scene, camera, { prev: since > 0 ? prev : null, who, move, shutter: s.cam === 'drone' ? 0.08 : 0.20, focus: dist, aperture: LENS[s.cam] ?? 0.02, film: true, fish: s.cam === 'fish' ? 0.32 : 0 }); for (const o of hid) o.visible = true;
      if (punch && !bare && clip >= 0 && clip <= edit.seconds + 0.3) { const h = punchAt(edit.punches ||= punchesOf(rec, edit), c); if (h && (h.kind !== 'poster' || press)) { rec.sample(h.kind === 'air' ? t : h.run, P); const ball = h.kind === 'stomp' || h.kind === 'slam' ? P : S; punch.show(h.kind, c - h.at, { ...punch.where({ camera, p: [ball[1], ball[2], ball[3]], v: [ball[8], ball[9], ball[10]] }), power: h.power, text: h.kind === 'poster' ? n || TITLE : h.text }); } }
      return { shot: i, runT: t, S };
    },
  };
}
