// The song and its beat grid. Clip time 0 is the first beat; the song itself starts `phase` seconds earlier.
import { CFG } from './config.js';
export const beatLen = () => 60 / CFG.bpm;
export const BEATS = 32;

// Nudge the stored first beat by up to 40 ms if the onsets clearly say so.
export function fitPhase(x, rate, bpm, phase) {
  const hop = Math.round(rate * 0.005), n = Math.floor(x.length / hop), on = new Float32Array(n); let prev = 0;
  for (let i = 0; i < n; i++) { let e = 0; for (let j = i * hop; j < (i + 1) * hop; j++) e += x[j] * x[j]; e = Math.log(1e-6 + e / hop); on[i] = Math.max(0, e - prev); prev = e; }
  const score = (p) => { let s = 0, c = 0; for (let t = p; t * rate < x.length; t += 60 / bpm) { const k = Math.round(t * rate / hop); if (k < n) { s += Math.max(on[k], on[k - 1] || 0, on[k + 1] || 0); c++; } } return s / Math.max(1, c); };
  let best = phase, top = score(phase), sum = 0, m = 0; const home = top;
  for (let d = -0.04; d <= 0.0401; d += 0.005) { const v = score(phase + d); sum += v; m++; if (v > top) { top = v; best = phase + d; } }
  return top > home * 1.35 && top > (sum / m) * 1.3 ? best : phase;
}

export async function loadSong(url) {
  const bytes = await (await fetch(url)).arrayBuffer(), C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const buffer = await new C(2, 44100, 44100).decodeAudioData(bytes); CFG.phase = fitPhase(buffer.getChannelData(0), buffer.sampleRate, CFG.bpm, CFG.phase); return buffer;
}
