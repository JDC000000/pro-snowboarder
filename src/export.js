// Records the film while it plays: the canvas for picture, the song for sound. Nothing leaves the computer.
// Recording costs a lot of work on a phone, so it is meant for when somebody asks: play the film again with a recorder on it. RECORD.auto = true brings back a recording of every film.
export const RECORD = { auto: false, bits: 10e6 };
// H.264 with AAC first: it plays on phones. Chrome can also put VP9 in an mp4, which iPhones refuse, so that is not asked for.
const TYPES = [['video/mp4;codecs=avc1.640028,mp4a.40.2', 'mp4'], ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'mp4'], ['video/webm;codecs=vp9,opus', 'webm'], ['video/webm;codecs=vp8,opus', 'webm'], ['video/webm', 'webm']];
export function pickType(only) { const M = window.MediaRecorder; if (!M) return null; return TYPES.find(([t, e]) => (!only || e === only) && M.isTypeSupported(t)) || null; }

export function startRecording(canvas, audioTrack, only) {
  const type = pickType(only); if (!type || !canvas.captureStream) return null;
  const stream = canvas.captureStream(30); if (audioTrack) stream.addTrack(audioTrack);
  const rec = new MediaRecorder(stream, { mimeType: type[0], videoBitsPerSecond: RECORD.bits * Math.min(1, Math.max(0.3, canvas.width * canvas.height / 1.54e6)), audioBitsPerSecond: 192e3 }), parts = [], t0 = performance.now(); let failed = null;
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.onerror = (e) => { failed = e.error || new Error('recording failed'); }; rec.start(500);
  const stop = () => { stream.getVideoTracks().forEach((t) => t.stop()); };
  return {
    cancel() { rec.ondataavailable = null; if (rec.state !== 'inactive') rec.stop(); stop(); },
    finish() { return new Promise((ok, no) => { const seconds = (performance.now() - t0) / 1000; rec.onstop = async () => { stop(); if (failed || !parts.length) return no(failed || new Error('nothing was recorded')); const blob = new Blob(parts, { type: type[0].split(';')[0] }); ok({ blob: type[1] === 'webm' ? await stampWebm(blob, seconds) : blob, ext: type[1], mime: blob.type, seconds }); }; if (rec.state !== 'inactive') rec.stop(); else rec.onstop(); }); },
  };
}

// Chrome leaves the length out of a live webm, so players show none. Write it into the Info block.
export async function stampWebm(blob, seconds) {
  const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer()); let i = -1; for (let k = 0; k < head.length - 12; k++) if (head[k] === 0x15 && head[k + 1] === 0x49 && head[k + 2] === 0xa9 && head[k + 3] === 0x66) { i = k + 4; break; }
  if (i < 0) return blob; let n = 1, m = 0x80; while (n < 9 && !(head[i] & m)) { n++; m >>= 1; } if (n > 8) return blob;
  let size = head[i] & (m - 1); for (let k = 1; k < n; k++) size = size * 256 + head[i + k]; const start = i + n, end = start + size; if (end > head.length) return blob;
  for (let k = start; k < end - 2; k++) if (head[k] === 0x44 && head[k + 1] === 0x89 && (head[k + 2] === 0x88 || head[k + 2] === 0x84)) { const dv = new DataView(head.buffer), w = head[k + 2] === 0x88; if (w) dv.setFloat64(k + 3, seconds * 1000); else dv.setFloat32(k + 3, seconds * 1000); return new Blob([head.slice(0, end), blob.slice(end)], { type: blob.type }); }
  const add = new Uint8Array(11); add.set([0x44, 0x89, 0x88]); new DataView(add.buffer).setFloat64(3, seconds * 1000); const len = new Uint8Array(8); len[0] = 1; let v = size + 11; for (let k = 7; k > 0; k--) { len[k] = v & 255; v = Math.floor(v / 256); }
  return new Blob([head.slice(0, i), len, add, head.slice(start, end), blob.slice(end)], { type: blob.type });
}

const ask = () => Promise.resolve(window.claude?.use?.('downloads')).catch(() => null); if (typeof window !== 'undefined') ask(); // asked early, so Save does not have to wait
export async function saveClip(clip) { // returns a sentence to show, or '' when all is well
  const filename = `pro-snowboarder.${clip.ext}`;
  { const d = await ask(); if (d) { await d.save({ filename, data: clip.blob }); return ''; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(clip.blob); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return '';
}

const asFile = (blob) => { const t = blob.type.split(';')[0] || 'video/mp4'; return new File([blob], `pro-snowboarder.${/webm/.test(t) ? 'webm' : /png/.test(t) ? 'png' : 'mp4'}`, { type: t }); };
export function canShare(blob) { try { return !!(blob && navigator.canShare?.({ files: [asFile(blob)] })); } catch { return false; } }
// Hands the clip to the phone's own share sheet. Call it straight from a tap: browsers refuse it otherwise.
// Gives 'shared', 'stopped' when the person closed the sheet, 'tap' when a fresh tap is needed, or '' when this device cannot share files (then use saveClip).
export async function shareClip(blob, text = '') {
  if (!canShare(blob)) return ''; try { await navigator.share({ files: [asFile(blob)], title: 'Jon Cartwright Pro Snowboarder', ...(text && { text }) }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'stopped'; if (e.name === 'NotAllowedError') return 'tap'; return ''; }
}
