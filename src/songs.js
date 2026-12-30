// The soundtrack. This list is the only place to change: the menus, the N key, the ride and the film all read it.
//
// TO ADD A SONG: put the file (mp3, m4a or ogg) in assets/ and add one line like the first one below.
//   id     a short name of its own, never used twice (it is what a player's choice is saved under)
//   file   the name of the file in assets/
//   bpm    beats a minute
//   beat   seconds to the first strong beat
//   film   seconds to a chorus, on a strong beat: the film at the end of a ride starts there. Leave it out for the start of the song
//   level  how loud, 1 as it is
// The first line is the one a new player hears. The game plays the Royal Sundowners and nobody else.
export const SONGS = [
  { id: 'lucky', title: 'Lucky Ticket', by: 'Royal Sundowners', file: 'lucky.mp3', bpm: 102, beat: 0.6815, film: 57.1525, level: 0.85 }, // more choruses at 123.035, 141.859 and 179.506
  { id: 'asking', title: "I'm Asking You", by: 'Royal Sundowners', file: 'asking.mp3', bpm: 128, beat: 1.615, film: 16.615, level: 0.85 },
  { id: 'togo', title: 'Take It To Go', by: 'Royal Sundowners', file: 'togo.mp3', bpm: 120, beat: 1.625, film: 33.625, level: 0.85 },
];
// Four pieces the game once had of its own, played by music.js. They are in no list the player sees; the sound tests measure with them.
export const MADE = [
  { id: 'cornice', title: 'Cornice', by: 'Made for this game', made: true, level: 1.05 },
  { id: 'lift', title: 'Last Lift Home', by: 'Made for this game', made: true, level: 0.9 },
  { id: 'serac', title: 'Blue Ice', by: 'Made for this game', made: true, level: 0.85 },
  { id: 'hotlap', title: 'Hot Lap', by: 'Made for this game', made: true, level: 0.79 },
];
export const OLD_ORDER = ['lucky', 'cornice', 'lift', 'serac', 'hotlap']; // saves from before version 6 hold a place in this list instead of an id
export const LEAD = 0.25; // how much of the song plays before the film's first beat, over black
export const FILM = 46;   // the longest film, and a little more (s)

// Where the sound of a song is: a file beside the game, the copy packed into the one-file game, or the player's own file.
const blobs = new Map();
export async function addressOf(s) {
  if (blobs.has(s.id)) return blobs.get(s.id); let u = s.blob ? URL.createObjectURL(s.blob) : globalThis.VP_FILES?.[s.file] || new URL(`assets/${s.file}`, document.baseURI).href;
  if (u.startsWith('data:')) u = URL.createObjectURL(await (await fetch(u)).blob()); blobs.set(s.id, u); return u;
}
export function forget(s) { const u = blobs.get(s.id); if (u?.startsWith('blob:')) URL.revokeObjectURL(u); blobs.delete(s.id); }
// A file may be left out of a copy of the game: then its song is not offered.
export async function isThere(s) { if (!s.file || globalThis.VP_FILES) return !s.file || !!globalThis.VP_FILES[s.file]; try { return ![404, 410].includes((await fetch(await addressOf(s), { method: 'HEAD' })).status); } catch { return true; } } // a bad connection is not a missing song

const decode = async (s, rate) => { const C = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; return new C(2, 100, rate).decodeAudioData(await (await fetch(await addressOf(s))).arrayBuffer()); };
// An mp3 of one steady rate is a row of pieces that each stand (nearly) on their own, so a few seconds can be opened without the rest: three minutes of music, opened, are 70 MB.
// Answers { rate, at: [where each piece starts, and where the last one ends], secs }, or null for anything else.
const RATES = [44100, 48000, 32000], KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], LATE = 1105, SPP = 1152; // LATE: what a decoder leaves off the front of a whole file; one that gets a slice does not
export function mp3Row(buf) {
  const u = new Uint8Array(buf); let i = u[0] === 0x49 && u[1] === 0x44 && u[2] === 0x33 ? 10 + (u[6] << 21 | u[7] << 14 | u[8] << 7 | u[9]) : 0, rate = 0; const at = []; while (i + 4 < u.length && u[i] === 0xff && (u[i + 1] & 0xfe) === 0xfa) { const k = KBPS[u[i + 2] >> 4], r = RATES[u[i + 2] >> 2 & 3]; if (!k || !r || rate && r !== rate) return null; rate = r; at.push(i); i += Math.floor(144000 * k / r) + (u[i + 2] >> 1 & 1); }
  if (at.length < 9) return null; at.push(Math.min(i, u.length)); { const o = at[0], tag = String.fromCharCode(...u.subarray(o + 4, o + 40)); if (/Xing|Info/.test(tag)) at.shift(); } return { rate, at, secs: ((at.length - 1) * SPP - LATE) / rate };
}
export function mp3Slice(buf, row, from, secs) { // { data, skip }: a small mp3, and how far into it `from` lies. A few pieces more in front, because each one leans on those before it
  const n = row.at.length - 1, s = from * row.rate + LATE, a = Math.max(0, Math.min(n - 1, Math.floor(s / SPP) - 4)), b = Math.max(a + 1, Math.min(n, Math.ceil((s + secs * row.rate) / SPP) + 2)); return { data: buf.slice(row.at[a], row.at[b]), skip: (s - a * SPP) / row.rate };
}
// The piece the film is cut to. The whole song is opened for a moment and only this piece is kept, so 200 seconds do not stay in memory.
export async function filmPiece(s, lean = false) { // lean: on a phone only the piece itself is cut out, still squeezed, and opened each time a film asks: open, it is sixteen megabytes
  const raw = lean ? await (await fetch(await addressOf(s))).arrayBuffer() : null, row = raw && mp3Row(raw), all = row ? null : await decode(s, 44100), b = 60 / s.bpm, last = (row ? row.secs : all.duration) - 60 * b - 1; let from = s.film ?? s.beat ?? 0; while (from > last && from - 4 * b >= (s.beat || 0)) from -= 4 * b; // a song too short past its chorus starts whole bars earlier
  const lead = Math.min(LEAD, from); if (row) { const C = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, q = mp3Slice(raw, row, from - lead, FILM); return { open: () => new C(2, 1, row.rate).decodeAudioData(q.data.slice(0)), lead, from: from - lead, skip: q.skip }; }
  const a = Math.round((from - lead) * all.sampleRate), n = Math.max(1, Math.min(all.length - a, Math.round(FILM * all.sampleRate))), out = new (globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext)(2, 1, all.sampleRate).createBuffer(2, n, all.sampleRate);
  for (const k of [0, 1]) out.getChannelData(k).set(all.getChannelData(Math.min(k, all.numberOfChannels - 1)).subarray(a, a + n)); return { buffer: out, lead, from: from - lead };
}

// ---- the player's own songs ----
// They stay in this browser, in its own store. Nothing is sent anywhere.
const DB = 'video-part-songs', BIG = 60e6, LONG = 900;
const store = (mode, f) => new Promise((ok, no) => { let q; try { q = indexedDB.open(DB, 1); } catch (e) { no(e); return; } q.onupgradeneeded = () => q.result.createObjectStore('songs', { keyPath: 'id' }); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('busy')); q.onsuccess = () => { const d = q.result, t = d.transaction('songs', mode), r = f(t.objectStore('songs')); t.oncomplete = () => { d.close(); ok(r?.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; });
export async function ownSongs() { try { return (await store('readonly', (s) => s.getAll())).filter((s) => s?.id && s.blob && s.bpm).sort((a, b) => a.at - b.at); } catch { return []; } }
export async function dropSong(s) { forget(s); try { await store('readwrite', (q) => q.delete(s.id)); } catch { /* it was only here for this visit */ } }
// Takes a file, finds its beat, keeps it. Returns { song, kept } or throws an Error with words for the player.
export async function addSong(file, at = Date.now()) {
  if (!file) throw new Error('No file was chosen'); if (file.size > BIG) throw new Error('That file is too big. Up to 60 MB works');
  const title = String(file.name || 'My song').replace(/\.[^.]{1,5}$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 40) || 'My song', song = { id: `own-${at.toString(36)}`, title, by: 'Your song', own: true, blob: file, at, level: 0.85 }; let x;
  try { x = await decode(song, 22050); } catch { forget(song); throw new Error('This browser cannot play that file. Try an mp3'); } if (x.duration > LONG) { forget(song); throw new Error('That is longer than 15 minutes'); } if (x.duration < 20) { forget(song); throw new Error('That is too short to ride to'); }
  Object.assign(song, findBeat(x.getChannelData(0), x.sampleRate)); song.level = Math.max(0.3, Math.min(1.3, 0.85 * 0.2 / Math.max(0.02, song.loud))); let kept = true; try { await store('readwrite', (q) => q.put(song)); } catch { kept = false; } return { song, kept };
}

// The beat of a song nobody has measured: how sharply the sound rises, folded over every speed from 80 to 160 a minute. sure is false when nothing stood out; the film then keeps its own time at 100.
export function findBeat(x, rate) {
  const hop = Math.round(rate * 0.01), n = Math.floor(x.length / hop), on = new Float32Array(n), amp = new Float32Array(n); let prev = -14;
  for (let i = 0; i < n; i++) { let e = 0; for (let j = i * hop; j < (i + 1) * hop; j++) e += x[j] * x[j]; e /= hop; amp[i] = e; const l = Math.log(1e-6 + e); on[i] = Math.max(0, l - prev); prev = l; }
  const dt = hop / rate, sec = Math.round(1 / dt), sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + amp[i];
  // the loudest forty seconds that leave room for a film are taken for the chorus
  const L = Math.min(n, 40 * sec); let from = 0, top = -1; for (let i = 0; i + L <= n; i += sec) { const e = sum[i + L] - sum[i]; if (e > top * 1.02) { top = e; from = i; } } const loud = Math.sqrt(Math.max(1e-9, top / L));
  const near = (t) => { const k = Math.round(t); return Math.max(on[k] || 0, 0.7 * (on[k - 1] || 0), 0.7 * (on[k + 1] || 0)); }; let mean = 0; for (let i = from; i < from + L; i++) mean += near(i); mean /= Math.max(1, L);
  const fit = (step) => { let s = 0, at = 0; for (let p = 0; p < step; p += 1) { let v = 0, c = 0; for (let t = from + p; t < from + L; t += step) { v += near(t); c++; } v /= c; if (v > s) { s = v; at = p; } } return [s, at]; };
  let best = 0, bpm = 100, at = 0; for (let b = 80; b < 160; b += 0.5) { const step = 60 / b / dt, [s, p] = fit(step), v = s * (1 - 0.12 * Math.abs(Math.log2(b / 110))); if (v > best) { best = v; bpm = b; at = p; } }
  for (let b = bpm - 0.5; b <= bpm + 0.5; b += 0.05) { const [s, p] = fit(60 / b / dt), v = s * (1 - 0.12 * Math.abs(Math.log2(b / 110))); if (v > best) { best = v; bpm = b; at = p; } }
  const sure = loud > 1e-3 && best > mean * 1.7; if (!sure) { bpm = 100; at = 0; } bpm = Math.round(bpm * 20) / 20; const b = 60 / bpm; let film = (from + at) * dt; // of the four beats in a bar, the strongest starts it
  if (sure) { let m = -1, f = film; for (let q = 0; q < 4; q++) { let v = 0, c = 0; for (let t = film + q * b; t < (from + L) * dt; t += 4 * b) { v += near(t / dt); c++; } if (c && v / c > m) { m = v / c; f = film + q * b; } } film = f; } return { bpm: bpm > 130 ? bpm / 2 : bpm, beat: film % (4 * b), film, sure, loud };
}
