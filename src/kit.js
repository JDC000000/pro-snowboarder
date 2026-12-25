// Loads everything that is not code: scans, the sky photograph, the surrounding range and the rider's body.
import * as THREE from 'three';
import { LOOK } from './shade.js';

const at = (f) => new URL(globalThis.VP_FILES?.[f] || `assets/${f}`, document.baseURI); // the one-file copy carries its own
const bytes = async (f) => { const r = await fetch(at(f)); if (!r.ok) throw new Error(`${f} did not load`); return r.arrayBuffer(); };
function range(buf) { // a square of heights: size, cell, low, high, then heights and how open each point is to the sky
  const [n, cell, lo, hi] = new Float32Array(buf, 0, 4), N = n | 0, q = new Uint16Array(buf, 16, N * N), h = new Float32Array(N * N), k = (hi - lo) / 65535; for (let i = 0; i < h.length; i++) h[i] = lo + q[i] * k;
  const half = (N - 1) * cell / 2, x0 = -half, z0 = 750 - half;
  return { n: N, cell, h, ao: new Uint8Array(buf, 16 + N * N * 2, N * N), x0, z0, size: half * 2, height(x, z) { const gx = Math.max(0, Math.min(N - 1.001, (x - x0) / cell)), gz = Math.max(0, Math.min(N - 1.001, (z - z0) / cell)), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, o = j * N + i; return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + N] * (1 - u) + h[o + N + 1] * u) * v; } };
}
export async function loadKit(renderer) {
  const loader = new THREE.TextureLoader(), fine = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = async (f, { repeat = true, srgb = false, sharp = fine } = {}) => { const t = await loader.loadAsync(at(f).href); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = sharp; return t; };
  const [sky, s1, s2, rock, rockn, pine, nearMap, farMap, fabric, crease, near, far, bin, meta] = await Promise.all([
    tex('sky.jpg', { srgb: true }), tex('snow1.jpg'), tex('snow2.jpg'), tex('rock.jpg'), tex('rockn.jpg'), tex('pine.png', { repeat: false }), tex('near.jpg', { repeat: false }), tex('far.jpg', { repeat: false }), tex('fabric.jpg'), tex('rider_crease.jpg'),
    bytes('near.bin').then(range), bytes('far.bin').then(range), bytes('rider.bin'), fetch(at('rider.json')).then((r) => r.json())]);
  const art = await tex('board_art.webp', { repeat: false }); // distances to the edges of the lettering on the boards, not colours
  const logo = await tex('logo.webp', { repeat: false, srgb: true }).catch(() => null); if (logo) { logo.premultiplyAlpha = true; logo.needsUpdate = true; } // the band's own colours, for the sticker
  sky.wrapT = THREE.ClampToEdgeWrapping; sky.generateMipmaps = false; sky.minFilter = THREE.LinearFilter; for (const t of [nearMap, farMap]) t.flipY = false; for (const t of [nearMap, farMap]) t.needsUpdate = true;
  LOOK.tSky.value = sky; LOOK.tSnow1.value = s1; LOOK.tSnow2.value = s2; LOOK.tRock.value = rock; LOOK.tRockN.value = rockn; LOOK.tPine.value = pine;
  return { near, far, nearMap, farMap, fabric, crease, body: { bin, meta }, art, logo };
}
