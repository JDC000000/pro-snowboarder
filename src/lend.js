// What the graphics card has been given, let go of here. three.js keeps its own copy of every net and every made picture for as long as it is drawn, twenty-five megabytes of them on a hill,
// and only ever reads it again when the card was taken away and comes back empty. On a phone, where a page that holds too much is closed without a word, the copy goes once it is sent, and is made again if that day comes.
import { isLean } from './files.js';
// one: several things made together are made once for all that ask in the same breath.
export const one = (make) => { let v = null; return () => { if (!v) { v = make(); queueMicrotask(() => { v = null; }); } return v; }; };
const lent = (o, k, make) => { let v = o[k]; Object.defineProperty(o, k, { configurable: true, enumerable: true, get: () => (v ||= make()), set: (q) => { v = q; } }); return () => { v = null; }; };
// net: a buffer attribute that never changes. make: gives the same numbers again.
export function lendNet(a, make) { if (a && isLean() && !a.lent) { a.lent = true; a.onUpload(lent(a, 'array', make)); } return a; }
// geo: a whole geometry, make: the same geometry again. held: attributes whose numbers somebody else needs as well.
export function lendGeo(geo, make, held = []) { if (!isLean()) return geo; const again = one(make); for (const k in geo.attributes) if (!held.includes(k)) lendNet(geo.attributes[k], () => again().attributes[k].array); if (geo.index) lendNet(geo.index, () => again().index.array); return geo; }
// tex: a picture made of numbers.
export function lendTex(tex, make) { if (isLean()) tex.onUpdate = lent(tex.image, 'data', make); return tex; }
