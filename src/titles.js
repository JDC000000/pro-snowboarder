// Lettering on the film: the name over the opening shot and the trick on the last one. Drawn on a 2D canvas.
import * as THREE from 'three';
export const cleanName = (s) => String(s || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’&!?-]/gu, '').trim().slice(0, 16).toUpperCase();
export const PINK = '#ff3a86', poster = (s) => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()); // the title face is a script: capitals only where a name has them
export function makeTitles(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.premultiplyAlpha = true; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; let now = null;
  const line = (s, y, px, track, max) => { // wide-set capitals, centred
    const set = (p) => { g.font = track ? `700 ${p}px "Washed Text", sans-serif` : `italic 900 ${p}px "Washed Heavy", sans-serif`; g.letterSpacing = `${p * track}px`; }; set(px); const m = g.measureText(s).width; if (m > max) set(px *= max / m); g.fillText(s, g.textAlign === 'center' ? w / 2 + px * track / 2 : g.textAlign === 'left' ? w * 0.06 : w * 0.94 + px * track, y); return px; };
  const shade = (y0, y1, y2, k) => { const q = g.createLinearGradient(0, y0 * h, 0, y2 * h), c = (a) => `rgba(6,14,24,${a})`; q.addColorStop(0, c(0)); q.addColorStop((y1 - y0) / (y2 - y0), c(k)); q.addColorStop(1, c(y2 >= 1 ? k : 0)); g.shadowColor = 'transparent'; g.fillStyle = q; g.fillRect(0, y0 * h, w, (y2 - y0) * h); g.shadowColor = 'rgba(4,12,20,.6)'; }; // a soft dark band, so white letters read over white snow
  return {
    tex, show(kind, text = '', small = '', side = -1) {
      const id = `${kind}|${text}|${small}|${side}`; if (id === now) return; now = id; g.clearRect(0, 0, w, h); g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(4,12,20,.55)'; g.shadowBlur = h * 0.03;
      if (kind === 'name') { shade(0, 0.36, 0.86, 0.42); g.fillStyle = '#fff'; const px = line(poster(text), h * 0.40, h * 0.21, 0, w * 0.84); if (small) { line(small, h * 0.40 + px * 0.42 + h * 0.04, h * 0.05, 0.08, w * 0.6); } }
      else if (kind === 'trick') { shade(0.60, 0.92, 1, 0.55); g.fillStyle = PINK; g.fillRect(side < 0 ? w * 0.06 : w * 0.94 - h * 0.1, h * 0.755, h * 0.1, Math.max(1, h * 0.012)); g.fillStyle = '#fff'; g.textAlign = side < 0 ? 'left' : 'right'; line(text, h * 0.90, h * 0.125, 0, w * 0.56); }
      else if (kind === 'end') { shade(0, 0.5, 1, 0.5); g.fillStyle = '#fff'; const px = line(poster(text), h * 0.50, h * 0.19, 0, w * 0.84); line(small, h * 0.50 + px * 0.42 + h * 0.05, h * 0.055, 0.04, w * 0.8); }
      tex.needsUpdate = true;
    },
  };
}
